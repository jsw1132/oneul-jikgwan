// 누적 기록 인사이트: 요일×시간 히트맵, 경기장 비교, 날씨와 인구, 빅매치 지수 적중률

import { db } from "./db";
import { conditionScore } from "./score";
import { STADIUMS } from "./stadiums";

/** 26. 요일 × 시간대 평균 인구 (0=일요일) */
export async function getHeatmap(area: string, days = 28) {
  const sql = db();
  const rows = await sql<{ dow: number; h: number; avg: number; n: number }[]>`
    SELECT extract(dow FROM ppltn_time AT TIME ZONE 'Asia/Seoul')::int AS dow,
           extract(hour FROM ppltn_time AT TIME ZONE 'Asia/Seoul')::int AS h,
           avg((ppltn_min + ppltn_max) / 2.0)::float AS avg,
           count(*)::int AS n
    FROM snapshots
    WHERE area = ${area} AND ppltn_min IS NOT NULL
      AND ppltn_time > now() - make_interval(days => ${days})
    GROUP BY 1, 2`;
  return rows.map((r) => ({ ...r, avg: Math.round(r.avg) }));
}

export type StadiumStat = {
  id: string;
  name: string;
  sport: string;
  n: number;
  avgPop: number | null;
  calmShare: number | null;
  avgTemp: number | null;
  avgPm10: number | null;
  avgScore: number | null;
};

/** 27. 경기장 비교: 최근 N일 평균 인구, '여유' 비율, 평균 기온·미세먼지, 평균 직관 컨디션 */
export async function getStadiumStats(days = 14): Promise<StadiumStat[]> {
  const sql = db();
  const areas = [...new Set(STADIUMS.map((s) => s.area))];
  const rows = await sql<
    { area: string; congest_lvl: string | null; mid: number | null; temp: number | null; wind: number | null; humidity: number | null; precpt_type: string | null; pm10: number | null; pm25: number | null }[]
  >`
    SELECT area, congest_lvl, (ppltn_min + ppltn_max) / 2.0 AS mid, temp, wind, humidity, precpt_type,
           NULLIF(pm10, 0) AS pm10, NULLIF(pm25, 0) AS pm25
    FROM snapshots
    WHERE area IN ${sql(areas)} AND ppltn_time > now() - make_interval(days => ${days})`;
  return STADIUMS.map((s) => {
    const rs = rows.filter((r) => r.area === s.area);
    const avg = (xs: (number | null)[]) => {
      const v = xs.filter((x): x is number => x !== null && !Number.isNaN(Number(x))).map(Number);
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    };
    const scores = rs.map(
      (r) =>
        conditionScore({
          indoor: s.indoor,
          congest: r.congest_lvl,
          temp: r.temp,
          wind: r.wind,
          humidity: r.humidity,
          precipNow: r.precpt_type,
          rainChanceSoon: null,
          pm10: r.pm10,
          pm25: r.pm25,
        }).score,
    );
    const avgPop = avg(rs.map((r) => r.mid));
    const avgTemp = avg(rs.map((r) => r.temp));
    const avgPm = avg(rs.map((r) => r.pm10));
    const avgScore = avg(scores);
    return {
      id: s.id,
      name: s.name,
      sport: s.sport,
      n: rs.length,
      avgPop: avgPop === null ? null : Math.round(avgPop),
      calmShare: rs.length ? Math.round((rs.filter((r) => r.congest_lvl === "여유").length / rs.length) * 100) : null,
      avgTemp: avgTemp === null ? null : Math.round(avgTemp * 10) / 10,
      avgPm10: avgPm === null ? null : Math.round(avgPm),
      avgScore: avgScore === null ? null : Math.round(avgScore),
    };
  });
}

export type WeatherPoint = { area: string; temp: number; ratio: number; rain: boolean; pm10: number | null };

/**
 * 30. 날씨와 인구: 같은 구역·같은 시간대 평균 대비 비율(ratio)로 시간대 효과를 빼고 비교
 * ratio 1.2 = 그 시간대 평소보다 20% 많음
 */
export async function getWeatherEffect(days = 28): Promise<WeatherPoint[]> {
  const sql = db();
  const rows = await sql<{ area: string; temp: number; ratio: number; rain: boolean; pm10: number | null }[]>`
    WITH s AS (
      SELECT area, temp, precpt_type, NULLIF(pm10, 0) AS pm10,
             (ppltn_min + ppltn_max) / 2.0 AS mid,
             extract(hour FROM ppltn_time AT TIME ZONE 'Asia/Seoul') AS h
      FROM snapshots
      WHERE ppltn_min IS NOT NULL AND temp IS NOT NULL
        AND ppltn_time > now() - make_interval(days => ${days})
    ), base AS (
      SELECT area, h, avg(mid) AS avg_mid FROM s GROUP BY 1, 2
    )
    SELECT s.area, s.temp::float AS temp, (s.mid / NULLIF(base.avg_mid, 0))::float AS ratio,
           (s.precpt_type IS NOT NULL AND s.precpt_type <> '없음') AS rain, s.pm10::int AS pm10
    FROM s JOIN base USING (area, h)
    WHERE base.avg_mid > 0`;
  return rows.map((r) => ({ ...r, ratio: Math.round(r.ratio * 100) / 100 }));
}

export function correlation(xs: number[], ys: number[]) {
  const n = Math.min(xs.length, ys.length);
  if (n < 5) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  if (!sxx || !syy) return null;
  return Math.round((sxy / Math.sqrt(sxx * syy)) * 100) / 100;
}

export function meanOf(xs: number[]) {
  return xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100 : null;
}

export type GameCheck = {
  id: string;
  stadium_id: string;
  starts_at: Date;
  home: string;
  away: string;
  big_index: number;
  peak: number | null;
  usual: number | null;
  ratio: number | null;
};

/** 31. 끝난 모든 경기의 빅매치 지수 vs 실제 몰림(경기 시간 최대 인구 / 경기 없는 날 같은 시간 평균) */
export async function getGameChecks(): Promise<GameCheck[]> {
  const sql = db();
  const rows = await sql<Omit<GameCheck, "ratio">[]>`
    SELECT g.id, g.stadium_id, g.starts_at, g.home, g.away, g.big_index,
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
    WHERE g.ends_at < now()
    ORDER BY g.starts_at DESC`;
  return rows.map((r) => ({
    ...r,
    peak: r.peak === null ? null : Math.round(r.peak),
    usual: r.usual === null ? null : Math.round(r.usual),
    ratio: r.peak !== null && r.usual ? Math.round((r.peak / r.usual) * 100) / 100 : null,
  }));
}
