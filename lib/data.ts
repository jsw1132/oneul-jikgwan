// 화면에서 쓰는 DB 조회 함수 모음

import { db } from "./db";
import type { CityData } from "./seoul";

export type AreaLatest = {
  area: string;
  collected_at: Date;
  p: CityData | null; // LIVE_PPLTN_STTS[0]
  w: CityData | null; // WEATHER_STTS[0]
};

/** 여러 지역의 최신 인구·날씨 (메인 화면용, 가벼운 조회) */
export async function getLatestSummary(areas: string[]): Promise<Map<string, AreaLatest>> {
  const sql = db();
  const rows = await sql<AreaLatest[]>`
    SELECT area, collected_at,
           data->'LIVE_PPLTN_STTS'->0 AS p,
           (data->'WEATHER_STTS'->0) - 'NEWS_LIST' AS w
    FROM latest WHERE area IN ${sql(areas)}`;
  return new Map(rows.map((r) => [r.area, r]));
}

/** 한 지역의 최신 원본 전체 (상세 화면용) */
export async function getLatestFull(area: string) {
  const sql = db();
  const rows = await sql<{ collected_at: Date; data: CityData }[]>`
    SELECT collected_at, data FROM latest WHERE area = ${area}`;
  return rows[0] ?? null;
}

export type HistoryPoint = {
  t: Date;
  mid: number;
  min: number;
  max: number;
  lvl: string | null;
};

/** 최근 N시간 인구 기록 */
export async function getHistory(area: string, hours = 24): Promise<HistoryPoint[]> {
  const sql = db();
  const rows = await sql<{ t: Date; min: number; max: number; lvl: string | null }[]>`
    SELECT ppltn_time AS t, ppltn_min AS min, ppltn_max AS max, congest_lvl AS lvl
    FROM snapshots
    WHERE area = ${area} AND ppltn_time > now() - make_interval(hours => ${hours})
      AND ppltn_min IS NOT NULL
    ORDER BY ppltn_time`;
  return rows.map((r) => ({ ...r, mid: Math.round((r.min + r.max) / 2) }));
}

/** 약 1시간 전 대비 인구 변화율(%) - 관중 유입/퇴장 트래커 */
export function changeOverHour(h: HistoryPoint[]) {
  if (h.length < 2) return null;
  const last = h[h.length - 1];
  const target = last.t.getTime() - 60 * 60 * 1000;
  let base: HistoryPoint | null = null;
  for (const p of h) {
    if (p.t.getTime() <= target + 10 * 60 * 1000) base = p;
  }
  if (!base || base === last || base.mid === 0) return null;
  const minutes = Math.round((last.t.getTime() - base.t.getTime()) / 60000);
  if (minutes < 30) return null;
  return { pct: Math.round(((last.mid - base.mid) / base.mid) * 1000) / 10, minutes };
}

/** 평소(지난 날들) 같은 시간대 평균 인구 */
export async function getUsualAtHour(area: string, at: Date) {
  const sql = db();
  const rows = await sql<{ avg: number | null; days: number }[]>`
    SELECT avg((ppltn_min + ppltn_max) / 2.0)::float AS avg,
           count(DISTINCT date(ppltn_time AT TIME ZONE 'Asia/Seoul'))::int AS days
    FROM snapshots
    WHERE area = ${area}
      AND extract(hour FROM ppltn_time AT TIME ZONE 'Asia/Seoul')
          = extract(hour FROM ${at}::timestamptz AT TIME ZONE 'Asia/Seoul')
      AND date(ppltn_time AT TIME ZONE 'Asia/Seoul')
          < date(${at}::timestamptz AT TIME ZONE 'Asia/Seoul')`;
  const r = rows[0];
  if (!r || r.avg === null || r.days < 1) return null;
  return { avg: Math.round(r.avg), days: r.days };
}

/** 지역별 누적 수집 건수와 첫 수집 시각 */
export async function getCollectStats() {
  const sql = db();
  return sql<{ area: string; cnt: number; first: Date }[]>`
    SELECT area, count(*)::int AS cnt, min(ppltn_time) AS first
    FROM snapshots GROUP BY area`;
}

/** 평소(오늘 이전) 시간대별 평균 인구 프로필: hour(0~23) -> 평균 */
export async function getUsualProfile(area: string) {
  const sql = db();
  const rows = await sql<{ h: number; avg: number; days: number }[]>`
    SELECT extract(hour FROM ppltn_time AT TIME ZONE 'Asia/Seoul')::int AS h,
           avg((ppltn_min + ppltn_max) / 2.0)::float AS avg,
           count(DISTINCT date(ppltn_time AT TIME ZONE 'Asia/Seoul'))::int AS days
    FROM snapshots
    WHERE area = ${area}
      AND date(ppltn_time AT TIME ZONE 'Asia/Seoul') < date(now() AT TIME ZONE 'Asia/Seoul')
    GROUP BY 1`;
  return new Map(rows.map((r) => [r.h, { avg: Math.round(r.avg), days: r.days }]));
}

export type GameDayStat = {
  id: string;
  starts_at: Date;
  home: string;
  away: string;
  big_index: number;
  peak: number | null;
  usual: number | null;
};

/**
 * 지난 경기들의 "경기날 효과": 경기 전후(시작 1시간 전 ~ 종료 30분 후) 최대 인구 vs
 * 경기가 없던 날 같은 시간대 평균 인구
 */
export async function getGameDayStats(stadiumId: string, limit = 8): Promise<GameDayStat[]> {
  const sql = db();
  const rows = await sql<(Omit<GameDayStat, "peak" | "usual"> & { peak: number | null; usual: number | null })[]>`
    SELECT g.id, g.starts_at, g.home, g.away, g.big_index,
      (SELECT max((s.ppltn_min + s.ppltn_max) / 2.0)::float FROM snapshots s
        WHERE s.area = g.area
          AND s.ppltn_time BETWEEN g.starts_at - interval '60 minutes' AND g.ends_at + interval '30 minutes') AS peak,
      (SELECT avg((s.ppltn_min + s.ppltn_max) / 2.0)::float FROM snapshots s
        WHERE s.area = g.area
          AND extract(hour FROM s.ppltn_time AT TIME ZONE 'Asia/Seoul')
              = extract(hour FROM g.starts_at AT TIME ZONE 'Asia/Seoul')
          AND NOT EXISTS (
            SELECT 1 FROM games g2 WHERE g2.area = g.area
              AND date(g2.starts_at AT TIME ZONE 'Asia/Seoul') = date(s.ppltn_time AT TIME ZONE 'Asia/Seoul'))) AS usual
    FROM games g
    WHERE g.stadium_id = ${stadiumId} AND g.ends_at < now()
    ORDER BY g.starts_at DESC
    LIMIT ${limit}`;
  return rows.map((r) => ({
    ...r,
    peak: r.peak === null ? null : Math.round(r.peak),
    usual: r.usual === null ? null : Math.round(r.usual),
  }));
}

/** 마지막 수집 기록 (실시간 신선도 표시·상태 점검용) */
export async function getLastCollect() {
  const sql = db();
  const rows = await sql<{ ran_at: Date; ok: number; failed: number; source: string | null }[]>`
    SELECT ran_at, ok, failed, source FROM collect_log WHERE ok > 0 ORDER BY ran_at DESC LIMIT 1`;
  return rows[0] ?? null;
}
