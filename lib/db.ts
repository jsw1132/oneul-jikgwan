import postgres from "postgres";
import { GAMES, bigMatchIndex, planGame } from "./games";
import { STADIUMS } from "./stadiums";

declare global {
  // 개발 서버에서 핫리로드 때마다 연결이 늘어나지 않도록 재사용
  var __sql: ReturnType<typeof postgres> | undefined;
}

function create() {
  const url = process.env.POSTGRES_URL;
  if (!url) throw new Error("POSTGRES_URL 환경변수가 없습니다.");
  const local = /localhost|127\.0\.0\.1/.test(url);
  return postgres(url, {
    ssl: local ? false : "require",
    max: 5,
    idle_timeout: 20,
    onnotice: () => {}, // "이미 있음" 같은 안내 메시지는 무시
  });
}

export function db() {
  if (!globalThis.__sql) globalThis.__sql = create();
  return globalThis.__sql;
}

let ready: Promise<void> | null = null;

/** 테이블이 없으면 만든다 (처음 수집할 때 한 번 실행) */
export function ensureSchema() {
  if (!ready) {
    const sql = db();
    ready = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS snapshots (
          id BIGSERIAL PRIMARY KEY,
          area TEXT NOT NULL,
          collected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          ppltn_time TIMESTAMPTZ,
          congest_lvl TEXT,
          ppltn_min INT,
          ppltn_max INT,
          male REAL, female REAL,
          r0 REAL, r10 REAL, r20 REAL, r30 REAL, r40 REAL, r50 REAL, r60 REAL, r70 REAL,
          resnt REAL, non_resnt REAL,
          weather_time TIMESTAMPTZ,
          temp REAL, humidity REAL, wind REAL,
          precpt_type TEXT,
          pm10 INT, pm25 INT, air_idx TEXT, uv_lvl TEXT,
          road_idx TEXT, road_spd REAL,
          bike_avail INT,
          park_capacity INT, park_current INT,
          cmrcl_lvl TEXT, cmrcl_cnt INT,
          fcst JSONB
        )`;
      await sql`
        CREATE UNIQUE INDEX IF NOT EXISTS snapshots_area_time
        ON snapshots (area, ppltn_time)`;
      await sql`
        CREATE INDEX IF NOT EXISTS snapshots_area_collected
        ON snapshots (area, collected_at DESC)`;
      await sql`
        CREATE TABLE IF NOT EXISTS latest (
          area TEXT PRIMARY KEY,
          collected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          data JSONB NOT NULL
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS collect_log (
          id BIGSERIAL PRIMARY KEY,
          ran_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          ok INT NOT NULL,
          failed INT NOT NULL,
          detail JSONB
        )`;
      await sql`ALTER TABLE collect_log ADD COLUMN IF NOT EXISTS source TEXT`;
      await sql`
        CREATE TABLE IF NOT EXISTS games (
          id TEXT PRIMARY KEY,
          stadium_id TEXT NOT NULL,
          area TEXT NOT NULL,
          league TEXT NOT NULL,
          starts_at TIMESTAMPTZ NOT NULL,
          ends_at TIMESTAMPTZ NOT NULL,
          home TEXT NOT NULL,
          away TEXT NOT NULL,
          tags TEXT[] NOT NULL DEFAULT '{}',
          big_index INT NOT NULL
        )`;
      await syncGames();
    })().catch((e) => {
      ready = null;
      throw e;
    });
  }
  return ready;
}

/** 코드에 등록한 경기 일정을 DB games 테이블에 반영 (있으면 갱신) */
export async function syncGames() {
  const sql = db();
  const rows = GAMES.map((gm) => {
    const p = planGame(gm);
    return {
      id: gm.id,
      stadium_id: gm.stadiumId,
      area: STADIUMS.find((s) => s.id === gm.stadiumId)!.area,
      league: gm.league,
      starts_at: p.start,
      ends_at: p.end,
      home: gm.home,
      away: gm.away,
      tags: gm.tags ?? [],
      big_index: bigMatchIndex(gm).index,
    };
  });
  if (!rows.length) return;
  await sql`
    INSERT INTO games ${sql(rows)}
    ON CONFLICT (id) DO UPDATE SET
      stadium_id = EXCLUDED.stadium_id, area = EXCLUDED.area, league = EXCLUDED.league,
      starts_at = EXCLUDED.starts_at, ends_at = EXCLUDED.ends_at, home = EXCLUDED.home,
      away = EXCLUDED.away, tags = EXCLUDED.tags, big_index = EXCLUDED.big_index`;
}
