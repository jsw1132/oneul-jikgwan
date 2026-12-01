// 경기장 하나의 화면용 요약을 만든다 (메인 카드, 상세 상단에서 공용)

import { num, type CityData } from "./seoul";
import { airValue, conditionScore, feelsLike, parseForecast, rainRisk } from "./score";
import type { Stadium } from "./stadiums";

export const SPORT_EMOJI: Record<string, string> = { 야구: "⚾", 축구: "⚽", 농구: "🏀", 배구: "🏐" };

export function buildView(s: Stadium, p: CityData | null, w: CityData | null) {
  const fc = parseForecast(w ?? undefined);
  const temp = num(w?.TEMP);
  const wind = num(w?.WIND_SPD);
  const pm10 = airValue(w?.PM10);
  const pm25 = airValue(w?.PM25);
  const next6 = fc.slice(0, 6);
  const rainChanceSoon = next6.length ? Math.max(...next6.map((f) => f.rainChance ?? 0)) : null;
  const rain = s.indoor ? null : rainRisk(fc);

  const cond = conditionScore({
    indoor: s.indoor,
    congest: p?.AREA_CONGEST_LVL ?? null,
    temp,
    wind,
    precipNow: w?.PRECPT_TYPE ?? null,
    rainChanceSoon,
    pm10,
    pm25,
  });

  return {
    stadium: s,
    hasData: Boolean(p || w),
    cond,
    congest: (p?.AREA_CONGEST_LVL as string | undefined) ?? null,
    congestMsg: (p?.AREA_CONGEST_MSG as string | undefined) ?? null,
    ppltnMin: num(p?.AREA_PPLTN_MIN),
    ppltnMax: num(p?.AREA_PPLTN_MAX),
    ppltnTime: (p?.PPLTN_TIME as string | undefined) ?? null,
    temp,
    feel: feelsLike(temp, wind),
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
