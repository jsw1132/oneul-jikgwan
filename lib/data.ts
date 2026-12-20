import { db } from "./db";
import type { CityData } from "./seoul";

export type AreaLatest = {
  area: string;
  collected_at: Date;
  p: CityData | null;
  w: CityData | null;
};

export async function getLatestSummary(areas: string[]): Promise<Map<string, AreaLatest>> {
  const sql = db();
  const rows = await sql<AreaLatest[]>`
    SELECT area, collected_at,
           data->'LIVE_PPLTN_STTS'->0 AS p,
           (data->'WEATHER_STTS'->0) - 'NEWS_LIST' AS w
    FROM latest WHERE area IN ${sql(areas)}`;
  return new Map(rows.map((r) => [r.area, r]));
}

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
export async function getLastCollect() {
  const sql = db();
  const rows = await sql<{ ran_at: Date; ok: number; failed: number; source: string | null }[]>`
    SELECT ran_at, ok, failed, source FROM collect_log WHERE ok > 0 ORDER BY ran_at DESC LIMIT 1`;
  return rows[0] ?? null;
}
