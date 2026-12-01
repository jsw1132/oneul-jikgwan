// 직관 컨디션 점수, 우천 위험도, 준비물 계산

import { num, type CityData } from "./seoul";

export type Grade = "최고" | "좋음" | "보통" | "비추";

export const GRADE_STYLE: Record<Grade, { bg: string; text: string; pin: string; emoji: string }> = {
  최고: { bg: "bg-emerald-500", text: "text-emerald-700", pin: "#10b981", emoji: "🔥" },
  좋음: { bg: "bg-sky-500", text: "text-sky-700", pin: "#0ea5e9", emoji: "👍" },
  보통: { bg: "bg-amber-500", text: "text-amber-700", pin: "#f59e0b", emoji: "🙂" },
  비추: { bg: "bg-rose-500", text: "text-rose-700", pin: "#f43f5e", emoji: "🥶" },
};

export const CONGEST_STYLE: Record<string, string> = {
  여유: "bg-emerald-100 text-emerald-800",
  보통: "bg-yellow-100 text-yellow-800",
  "약간 붐빔": "bg-orange-100 text-orange-800",
  붐빔: "bg-red-100 text-red-800",
};

const CONGEST_SCORE: Record<string, number> = { 여유: 100, 보통: 75, "약간 붐빔": 45, 붐빔: 20 };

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
const AIR_SCORE: Record<string, number> = { 좋음: 100, 보통: 75, 나쁨: 40, 매우나쁨: 15 };

/** 체감온도 (기상청 겨울철 공식, 10℃ 이하 & 풍속 1.3m/s 이상일 때) */
export function feelsLike(temp: number | null, windMs: number | null) {
  if (temp === null) return null;
  if (windMs === null || temp > 10 || windMs < 1.3) return temp;
  const v = Math.pow(windMs * 3.6, 0.16);
  return Math.round((13.12 + 0.6215 * temp - 11.37 * v + 0.3965 * temp * v) * 10) / 10;
}

function tempScore(t: number | null) {
  if (t === null) return null;
  if (t >= 15 && t <= 25) return 100;
  const gap = t < 15 ? 15 - t : t - 25;
  return Math.max(10, 100 - gap * 5);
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
  precipNow: string | null;
  rainChanceSoon: number | null;
  pm10: number | null;
  pm25: number | null;
}): Condition {
  const w = input.indoor
    ? { crowd: 0.5, weather: 0.2, air: 0.3 }
    : { crowd: 0.3, weather: 0.4, air: 0.3 };

  const crowd = input.congest ? (CONGEST_SCORE[input.congest] ?? null) : null;

  const feel = feelsLike(input.temp, input.wind);
  let weather = tempScore(feel);
  const raining = input.precipNow && input.precipNow !== "없음";
  if (weather !== null) {
    if (raining) weather = Math.max(0, weather - 50);
    else if ((input.rainChanceSoon ?? 0) >= 60) weather = Math.max(0, weather - 30);
    else if ((input.rainChanceSoon ?? 0) >= 30) weather = Math.max(0, weather - 10);
    // 실내는 날씨 영향이 작다: 이동할 때만 신경 쓰면 된다
    if (input.indoor) weather = Math.round(50 + weather / 2);
  }

  const a10 = pm10Level(input.pm10);
  const a25 = pm25Level(input.pm25);
  const airScores = [a10, a25].filter(Boolean).map((l) => AIR_SCORE[l!]);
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
              input.rainChanceSoon !== null ? ` · 강수확률 ${input.rainChanceSoon}%` : ""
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
  const score = Math.round(usable.reduce((s, p) => s + (p.score as number) * p.weight, 0) / totalW);
  const grade: Grade = score >= 80 ? "최고" : score >= 65 ? "좋음" : score >= 50 ? "보통" : "비추";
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
  minTemp: number | null;
  rainChance: number | null;
  uv: string | null;
  pm10: number | null;
  pm25: number | null;
  sunset: string | null;
}): CheckItem[] {
  const items: CheckItem[] = [];
  const feel = feelsLike(input.temp, input.wind);
  const cold = Math.min(feel ?? 99, input.minTemp ?? 99);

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
