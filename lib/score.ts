// 직관 컨디션 점수, 우천 위험도, 준비물 계산

import { num, type CityData } from "./seoul";

export type Grade = "최고" | "좋음" | "보통" | "비추";

export const GRADE_STYLE: Record<Grade, { bg: string; text: string; pin: string; emoji: string }> = {
  최고: { bg: "bg-turf", text: "text-turf", pin: "#1e7b4c", emoji: "🔥" },
  좋음: { bg: "bg-seat", text: "text-seat", pin: "#2453d6", emoji: "👍" },
  보통: { bg: "bg-[#c27c0e]", text: "text-[#c27c0e]", pin: "#e09a1a", emoji: "🙂" },
  비추: { bg: "bg-flag", text: "text-flag", pin: "#c8443a", emoji: "🥶" },
};

export const CONGEST_STYLE: Record<string, string> = {
  여유: "bg-emerald-100 text-emerald-800",
  보통: "bg-yellow-100 text-yellow-800",
  "약간 붐빔": "bg-orange-100 text-orange-800",
  붐빔: "bg-red-100 text-red-800",
};

// 깐깐한 기준: 사람이 적어도 만점은 아니다 (경기장 분위기·먹거리 줄은 따로 본다)
const CONGEST_SCORE: Record<string, number> = { 여유: 90, 보통: 70, "약간 붐빔": 40, 붐빔: 15 };

/** 측정값 0은 측정 누락으로 본다 */
export function airValue(v: unknown): number | null {
  const n = num(v);
  return n === null || n <= 0 ? null : n;
}

export function pm10Level(v: number | null) {
  if (v === null) return null;
  if (v <= 30) return "좋음";
  if (v <= 80) return "보통";
  if (v <= 150) return "나쁨";
  return "매우나쁨";
}
export function pm25Level(v: number | null) {
  if (v === null) return null;
  if (v <= 15) return "좋음";
  if (v <= 35) return "보통";
  if (v <= 75) return "나쁨";
  return "매우나쁨";
}
/**
 * 대기질 점수는 표시 등급(환경부 4단계)보다 잘게 나눠서 깐깐하게 매긴다 (WHO 권고 기준 참고)
 * 미세먼지 PM10: 20 이하 100 / 35 80 / 50 60 / 80 40 / 그 이상 15
 * 초미세먼지 PM2.5: 10 이하 100 / 15 85 / 25 65 / 35 45 / 그 이상 15
 */
function pm10Score(v: number | null) {
  if (v === null) return null;
  return v <= 20 ? 100 : v <= 35 ? 80 : v <= 50 ? 60 : v <= 80 ? 40 : 15;
}
function pm25Score(v: number | null) {
  if (v === null) return null;
  return v <= 10 ? 100 : v <= 15 ? 85 : v <= 25 ? 65 : v <= 35 ? 45 : 15;
}

/**
 * 체감온도 (기상청 공식)
 * - 겨울: 기온 10℃ 이하 & 풍속 1.3m/s 이상 → 바람 체감온도
 * - 여름: 기온 26℃ 이상 & 습도 있음 → 습구온도(Stull 근사)로 계산한 여름철 체감온도
 */
export function feelsLike(temp: number | null, windMs: number | null, humidity: number | null = null) {
  if (temp === null) return null;
  if (temp >= 26 && humidity !== null && humidity > 0) {
    const rh = Math.min(100, humidity);
    const tw =
      temp * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) +
      Math.atan(temp + rh) -
      Math.atan(rh - 1.67633) +
      0.00391838 * Math.pow(rh, 1.5) * Math.atan(0.023101 * rh) -
      4.686035;
    const f = -0.2442 + 0.55399 * tw + 0.45535 * temp - 0.0022 * tw * tw + 0.00278 * tw * temp + 3.0;
    return Math.round(f * 10) / 10;
  }
  if (windMs === null || temp > 10 || windMs < 1.3) return temp;
  const v = Math.pow(windMs * 3.6, 0.16);
  return Math.round((13.12 + 0.6215 * temp - 11.37 * v + 0.3965 * temp * v) * 10) / 10;
}

/** 체감온도 점수: 18~24℃만 만점, 1℃ 벗어날 때마다 6점씩 깎는다 (12℃ 64점, 5℃ 22점) */
function tempScore(t: number | null) {
  if (t === null) return null;
  if (t >= 18 && t <= 24) return 100;
  const gap = t < 18 ? 18 - t : t - 24;
  return Math.max(0, Math.round(100 - gap * 6));
}

export function gradeOf(score: number): Grade {
  return score >= 85 ? "최고" : score >= 70 ? "좋음" : score >= 50 ? "보통" : "비추";
}

export type Forecast = {
  time: Date;
  hour: number;
  temp: number | null;
  rainChance: number | null;
  precip: string | null;
  sky: string | null;
};

export function parseForecast(w: CityData | undefined): Forecast[] {
  const list: CityData[] = Array.isArray(w?.FCST24HOURS) ? w!.FCST24HOURS : [];
  return list
    .map((f) => {
      const s = String(f.FCST_DT ?? "");
      const m = s.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/);
      if (!m) return null;
      const time = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00+09:00`);
      return {
        time,
        hour: Number(m[4]),
        temp: num(f.TEMP),
        rainChance: num(f.RAIN_CHANCE),
        precip: f.PRECPT_TYPE ?? null,
        sky: f.SKY_STTS ?? null,
      } satisfies Forecast;
    })
    .filter((x): x is Forecast => x !== null);
}

export type Condition = {
  score: number;
  grade: Grade;
  parts: { label: string; score: number | null; weight: number; note: string }[];
};

/** 직관 컨디션 점수 (0~100) */
export function conditionScore(input: {
  indoor: boolean;
  congest: string | null;
  temp: number | null;
  wind: number | null;
  humidity?: number | null;
  precipNow: string | null;
  rainChanceSoon: number | null;
  pm10: number | null;
  pm25: number | null;
}): Condition {
  const w = input.indoor
    ? { crowd: 0.5, weather: 0.2, air: 0.3 }
    : { crowd: 0.3, weather: 0.4, air: 0.3 };

  const crowd = input.congest ? (CONGEST_SCORE[input.congest] ?? null) : null;

  const feel = feelsLike(input.temp, input.wind, input.humidity ?? null);
  let weather = tempScore(feel);
  const raining = input.precipNow && input.precipNow !== "없음";
  if (weather !== null) {
    // 야외에서 지금 비·눈이 오면 날씨 점수는 최대 10점 (우천 취소·관람 불편)
    if (raining) weather = input.indoor ? Math.max(0, weather - 60) : Math.min(10, Math.max(0, weather - 60));
    else if ((input.rainChanceSoon ?? 0) >= 60) weather = Math.max(0, weather - 35);
    else if ((input.rainChanceSoon ?? 0) >= 30) weather = Math.max(0, weather - 15);
    // 야외는 바람도 본다 (초속 5m 이상이면 체감보다 더 춥고 불편)
    if (!input.indoor && (input.wind ?? 0) >= 8) weather = Math.max(0, weather - 20);
    else if (!input.indoor && (input.wind ?? 0) >= 5) weather = Math.max(0, weather - 10);
    // 실내는 오가는 길만 영향: 60점 바탕 + 날씨의 40%
    if (input.indoor) weather = Math.round(60 + weather * 0.4);
  }

  const a10 = pm10Level(input.pm10);
  const a25 = pm25Level(input.pm25);
  const airScores = [pm10Score(input.pm10), pm25Score(input.pm25)].filter((x): x is number => x !== null);
  const air = airScores.length ? Math.min(...airScores) : null;

  const parts = [
    { label: "혼잡도", score: crowd, weight: w.crowd, note: input.congest ?? "정보 없음" },
    {
      label: input.indoor ? "날씨 (실내)" : "날씨",
      score: weather,
      weight: w.weather,
      note:
        feel === null
          ? "정보 없음"
          : `체감 ${feel}℃${raining ? ` · ${input.precipNow}` : ""}${
              input.rainChanceSoon !== null ? ` · 3시간 내 강수 ${input.rainChanceSoon}%` : ""
            }`,
    },
    {
      label: "대기질",
      score: air,
      weight: w.air,
      note: a10 || a25 ? `미세 ${a10 ?? "-"} · 초미세 ${a25 ?? "-"}` : "측정 중",
    },
  ];

  const usable = parts.filter((p) => p.score !== null);
  const totalW = usable.reduce((s, p) => s + p.weight, 0) || 1;
  let score = Math.round(usable.reduce((s, p) => s + (p.score as number) * p.weight, 0) / totalW);
  // 하나라도 나쁘면 다른 게 좋아도 높은 등급을 못 받는다
  // 날씨·대기질 20점 미만(혹한·폭우·매우 나쁜 공기 등) → 최대 49점(비추), 어느 항목이든 40점 미만 → 최대 69점(보통)
  // 단, 혼잡도는 경기가 있으면 당연히 붐비므로 '비추'까지 끌어내리지는 않는다 (최대 69점)
  const hard = usable.filter((p) => p.label !== "혼잡도");
  if (hard.some((p) => (p.score as number) < 20)) score = Math.min(score, 49);
  else if (usable.some((p) => (p.score as number) < 40)) score = Math.min(score, 69);
  const grade = gradeOf(score);
  return { score, grade, parts };
}

/** 우천 취소 위험도 (야외 경기장) */
export function rainRisk(fc: Forecast[], fromHour = 17, toHour = 22) {
  const window = fc.filter((f) => f.hour >= fromHour && f.hour <= toHour).slice(0, 6);
  if (!window.length) return null;
  const max = Math.max(...window.map((f) => f.rainChance ?? 0));
  const precip = window.find((f) => f.precip && f.precip !== "없음")?.precip ?? null;
  const level = max >= 70 || precip ? "높음" : max >= 40 ? "보통" : "낮음";
  return { level, max, precip, from: fromHour, to: toHour } as const;
}

export type CheckItem = { emoji: string; label: string; reason: string };

/** 직관 준비물 체크리스트 */
export function checklist(input: {
  indoor: boolean;
  temp: number | null;
  wind: number | null;
  humidity?: number | null;
  minTemp: number | null;
  rainChance: number | null;
  uv: string | null;
  pm10: number | null;
  pm25: number | null;
  sunset: string | null;
}): CheckItem[] {
  const items: CheckItem[] = [];
  const feel = feelsLike(input.temp, input.wind, input.humidity ?? null);
  const cold = Math.min(feel ?? 99, input.minTemp ?? 99);
  if (!input.indoor && feel !== null && feel >= 31)
    items.push({ emoji: "🥤", label: "물 · 양산 · 쿨토시", reason: `체감 ${feel}℃ 폭염` });
  else if (!input.indoor && feel !== null && feel >= 28)
    items.push({ emoji: "💧", label: "물 넉넉히", reason: `체감 ${feel}℃` });

  if (!input.indoor) {
    if (cold <= 0) items.push({ emoji: "🧤", label: "핫팩 · 장갑 · 담요", reason: `최저 체감 ${cold}℃` });
    else if (cold <= 8) items.push({ emoji: "🧣", label: "핫팩 · 두꺼운 겉옷", reason: `체감 ${cold}℃` });
    else if (cold <= 15) items.push({ emoji: "🧥", label: "가벼운 겉옷", reason: `저녁 ${cold}℃ 안팎` });
    if ((input.rainChance ?? 0) >= 40)
      items.push({ emoji: "☂️", label: "우비 (우산은 관람 방해)", reason: `강수확률 ${input.rainChance}%` });
    if (input.uv && ["높음", "매우높음", "위험"].includes(input.uv))
      items.push({ emoji: "🧴", label: "선크림 · 모자", reason: `자외선 ${input.uv}` });
  } else {
    if (cold <= 5) items.push({ emoji: "🧥", label: "겉옷 (이동 중 추위)", reason: `바깥 체감 ${cold}℃` });
  }

  const l10 = pm10Level(input.pm10);
  const l25 = pm25Level(input.pm25);
  if ([l10, l25].some((l) => l === "나쁨" || l === "매우나쁨"))
    items.push({ emoji: "😷", label: "KF94 마스크", reason: `미세먼지 ${l10 ?? "-"} · 초미세 ${l25 ?? "-"}` });

  items.push({ emoji: "🔋", label: "보조배터리", reason: "모바일 티켓 · 응원 영상" });
  if (!input.indoor && input.sunset)
    items.push({ emoji: "🌇", label: `일몰 ${input.sunset}`, reason: "해 지면 기온이 빠르게 떨어져요" });
  return items;
}
