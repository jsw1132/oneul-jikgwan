// 경기 시간 직관 컨디션: 서울 실시간 도시데이터의 "예보"를 경기 시작 시각에 맞춰 읽어서 점수를 매긴다
// - 혼잡: 서울시 AI 인구 예측(FCST_PPLTN, 12시간) 중 경기 시작에 가장 가까운 값
// - 날씨: 24시간 예보(FCST24HOURS) 중 경기 시작~종료 구간의 기온·강수확률·강수형태
// - 대기질·바람·습도: 예보가 없어서 지금 값
// 예보 범위를 벗어난 경기는 지금 값으로 계산하고 "예보 전"으로 표시한다

import type { GamePlan } from "./games";
import { conditionScore, parseForecast, type Condition } from "./score";
import { kst, num, type CityData } from "./seoul";
import type { Stadium } from "./stadiums";

export type Basis = { label: string; value: string; source: "예보" | "지금" };

export type GameCondition = {
  cond: Condition;
  basis: Basis[];
  /** 혼잡·날씨 모두 예보로 계산했는지 */
  forecasted: boolean;
};

const HOUR = 3600_000;

function hhmm(d: Date) {
  return d.toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false });
}

export function gameCondition(
  plan: GamePlan,
  s: Stadium,
  p: CityData | null,
  w: CityData | null,
  air: { pm10: number | null; pm25: number | null },
): GameCondition {
  const start = plan.start.getTime();
  const end = plan.end.getTime();

  // 혼잡: AI 인구 예측
  const raw: CityData[] = Array.isArray(p?.FCST_PPLTN) ? p!.FCST_PPLTN : [];
  const fp = raw
    .map((f) => ({ t: kst(f.FCST_TIME), lvl: String(f.FCST_CONGEST_LVL ?? "") }))
    .filter((f): f is { t: Date; lvl: string } => f.t !== null && f.lvl !== "");
  const near = fp
    .map((f) => ({ ...f, gap: Math.abs(f.t.getTime() - start) }))
    .filter((f) => f.gap <= HOUR)
    .sort((a, b) => a.gap - b.gap)[0];
  const congest = near?.lvl ?? (p?.AREA_CONGEST_LVL as string | undefined) ?? null;

  // 날씨: 경기 시간대 예보
  const fc = parseForecast(w ?? undefined).filter((f) => f.time.getTime() >= start - HOUR && f.time.getTime() <= end + HOUR / 2);
  const atStart = [...fc].sort((a, b) => Math.abs(a.time.getTime() - start) - Math.abs(b.time.getTime() - start))[0];
  const temp = atStart?.temp ?? num(w?.TEMP);
  const rainChance = fc.length ? Math.max(...fc.map((f) => f.rainChance ?? 0)) : null;
  const precip = fc.find((f) => f.precip && f.precip !== "없음")?.precip ?? (atStart ? "없음" : ((w?.PRECPT_TYPE as string) ?? null));

  const pm10 = num(w?.PM10) || air.pm10;
  const pm25 = num(w?.PM25) || air.pm25;

  const cond = conditionScore({
    indoor: s.indoor,
    congest,
    temp,
    wind: num(w?.WIND_SPD),
    humidity: num(w?.HUMIDITY),
    precipNow: precip,
    rainChanceSoon: rainChance,
    pm10,
    pm25,
  });

  const at = hhmm(plan.start);
  const basis: Basis[] = [
    { label: "혼잡", value: congest ? `${near ? `${at} ` : ""}${congest}` : "정보 없음", source: near ? "예보" : "지금" },
    {
      label: s.indoor ? "날씨 (오가는 길)" : "날씨",
      value:
        temp === null
          ? "정보 없음"
          : `${atStart ? `${at} ` : ""}${Math.round(temp)}℃${rainChance !== null ? `, 강수 ${rainChance}%` : ""}${
              precip && precip !== "없음" ? `, ${precip}` : ""
            }`,
      source: atStart ? "예보" : "지금",
    },
    { label: "대기질", value: cond.parts.find((x) => x.label === "대기질")?.note ?? "-", source: "지금" },
  ];
  return { cond, basis, forecasted: Boolean(near && atStart) };
}
