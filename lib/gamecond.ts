import type { GamePlan } from "./games";
import { conditionScore, parseForecast, type Condition } from "./score";
import { kst, num, type CityData } from "./seoul";
import type { Stadium } from "./stadiums";
import { hm } from "./time";

type Basis = { label: string; value: string; source: "예보" | "지금" };

export type GameCondition = {
  cond: Condition;
  basis: Basis[];
  forecasted: boolean;
};

const HOUR = 3600_000;

export function gameCondition(
  plan: GamePlan,
  s: Stadium,
  p: CityData | null,
  w: CityData | null,
  air: { pm10: number | null; pm25: number | null },
): GameCondition {
  const start = plan.start.getTime();
  const end = plan.end.getTime();

  const raw: CityData[] = Array.isArray(p?.FCST_PPLTN) ? p!.FCST_PPLTN : [];
  const fp = raw
    .map((f) => ({ t: kst(f.FCST_TIME), lvl: String(f.FCST_CONGEST_LVL ?? "") }))
    .filter((f): f is { t: Date; lvl: string } => f.t !== null && f.lvl !== "");
  const near = fp
    .map((f) => ({ ...f, gap: Math.abs(f.t.getTime() - start) }))
    .filter((f) => f.gap <= HOUR)
    .sort((a, b) => a.gap - b.gap)[0];
  const congest = near?.lvl ?? (p?.AREA_CONGEST_LVL as string | undefined) ?? null;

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

  const at = hm(plan.start);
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
