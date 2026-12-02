// 경기장 하나의 화면용 요약을 만든다 (메인 카드, 상세 상단에서 공용)

import { num, type CityData } from "./seoul";
import { airValue, conditionScore, feelsLike, parseForecast, rainRisk } from "./score";
import type { Stadium } from "./stadiums";

export const SPORT_EMOJI: Record<string, string> = { 야구: "⚾", 축구: "⚽", 농구: "🏀", 배구: "🏐" };
/** 종목 구분 색 (글자·밑줄) */
export const SPORT_COLOR: Record<string, string> = { 야구: "#2e7d32", 축구: "#1565c0", 농구: "#d35400", 배구: "#6a1b9a" };
export const SPORT_ORDER = ["야구", "축구", "농구", "배구"] as const;

/** 측정값이 있는 지역들의 미세먼지 평균 (측정 누락 지역의 대체값) */
export function seoulAirAverage(ws: (CityData | null | undefined)[]) {
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
  const p10 = ws.map((w) => airValue(w?.PM10)).filter((x): x is number => x !== null);
  const p25 = ws.map((w) => airValue(w?.PM25)).filter((x): x is number => x !== null);
  return { pm10: avg(p10), pm25: avg(p25) };
}

export function buildView(
  s: Stadium,
  p: CityData | null,
  w: CityData | null,
  fallbackAir?: { pm10: number | null; pm25: number | null },
) {
  const fc = parseForecast(w ?? undefined);
  const temp = num(w?.TEMP);
  const wind = num(w?.WIND_SPD);
  const humidity = num(w?.HUMIDITY);
  let pm10 = airValue(w?.PM10);
  let pm25 = airValue(w?.PM25);
  const airFallback = Boolean(w && pm10 === null && pm25 === null && fallbackAir && (fallbackAir.pm10 || fallbackAir.pm25));
  if (airFallback) {
    pm10 = fallbackAir!.pm10;
    pm25 = fallbackAir!.pm25;
  }
  // "지금 가면" 머무는 시간(경기 한 편 약 3시간) 동안의 비 가능성만 본다
  const next3 = fc.slice(0, 3);
  const rainChanceSoon = next3.length ? Math.max(...next3.map((f) => f.rainChance ?? 0)) : null;
  const rain = s.indoor ? null : rainRisk(fc);

  const cond = conditionScore({
    indoor: s.indoor,
    congest: p?.AREA_CONGEST_LVL ?? null,
    temp,
    wind,
    humidity,
    precipNow: w?.PRECPT_TYPE ?? null,
    rainChanceSoon,
    pm10,
    pm25,
  });
  if (airFallback) {
    const air = cond.parts.find((x) => x.label === "대기질");
    if (air) air.note += " (측정소 점검 중 → 서울 평균)";
  }

  return {
    airFallback,
    stadium: s,
    hasData: Boolean(p || w),
    cond,
    congest: (p?.AREA_CONGEST_LVL as string | undefined) ?? null,
    congestMsg: (p?.AREA_CONGEST_MSG as string | undefined) ?? null,
    ppltnMin: num(p?.AREA_PPLTN_MIN),
    ppltnMax: num(p?.AREA_PPLTN_MAX),
    ppltnTime: (p?.PPLTN_TIME as string | undefined) ?? null,
    temp,
    humidity,
    feel: feelsLike(temp, wind, humidity),
    wind,
    minTemp: num(w?.MIN_TEMP),
    maxTemp: num(w?.MAX_TEMP),
    pm10,
    pm25,
    uv: (w?.UV_INDEX_LVL as string | undefined) ?? null,
    sunset: (w?.SUNSET as string | undefined) ?? null,
    precipNow: (w?.PRECPT_TYPE as string | undefined) ?? null,
    weatherTime: (w?.WEATHER_TIME as string | undefined) ?? null,
    fc,
    rain,
    rainChanceSoon,
  };
}

export type StadiumView = ReturnType<typeof buildView>;
