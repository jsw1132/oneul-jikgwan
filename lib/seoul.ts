// 서울 실시간 도시데이터 API 호출 및 파싱

const BASE = "http://openapi.seoul.go.kr:8088";

// API 응답은 필드가 매우 많아서 필요한 부분만 느슨하게 타입을 둔다.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type CityData = Record<string, any>;

export async function fetchCityData(area: string): Promise<CityData> {
  const key = process.env.SEOUL_API_KEY;
  if (!key) throw new Error("SEOUL_API_KEY 환경변수가 없습니다.");
  const url = `${BASE}/${key}/json/citydata/1/5/${encodeURIComponent(area)}`;
  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} (${area})`);
  const json = await res.json();
  const code = json?.RESULT?.["RESULT.CODE"] ?? json?.["RESULT.CODE"];
  if (!json?.CITYDATA) {
    const msg = json?.RESULT?.["RESULT.MESSAGE"] ?? json?.["RESULT.MESSAGE"];
    throw new Error(`API 오류 ${code ?? ""} ${msg ?? ""} (${area})`.trim());
  }
  return json.CITYDATA as CityData;
}

/** "12.5" -> 12.5, "" / "-" / null -> null */
export function num(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const s = String(v).trim();
  if (s === "" || s === "-") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** "2026-12-01 01:25" (KST) -> Date */
export function kst(v: unknown): Date | null {
  if (!v) return null;
  const s = String(v).trim();
  // "202612010200" 형식 (예보)
  const compact = s.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/);
  const iso = compact
    ? `${compact[1]}-${compact[2]}-${compact[3]}T${compact[4]}:${compact[5]}:00+09:00`
    : s.replace(" ", "T") + (s.length <= 16 ? ":00+09:00" : "+09:00");
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** DB에 저장할 요약 행 */
export function toSnapshot(area: string, c: CityData) {
  const p = c.LIVE_PPLTN_STTS?.[0] ?? {};
  const w = c.WEATHER_STTS?.[0] ?? {};
  const road = c.ROAD_TRAFFIC_STTS?.AVG_ROAD_DATA ?? {};
  const cm = c.LIVE_CMRCL_STTS ?? {};
  const bikes: CityData[] = Array.isArray(c.SBIKE_STTS) ? c.SBIKE_STTS : [];
  const parks: CityData[] = Array.isArray(c.PRK_STTS) ? c.PRK_STTS : [];

  const fcst = Array.isArray(p.FCST_PPLTN)
    ? p.FCST_PPLTN.map((f: CityData) => ({
        t: f.FCST_TIME,
        lvl: f.FCST_CONGEST_LVL,
        min: num(f.FCST_PPLTN_MIN),
        max: num(f.FCST_PPLTN_MAX),
      }))
    : null;

  const bikeAvail = bikes.reduce((a, b) => a + (num(b.SBIKE_PARKING_CNT) ?? 0), 0);
  const parkCap = parks.reduce((a, b) => a + (num(b.CPCTY) ?? 0), 0);
  const parkCur = parks.some((b) => b.CUR_PRK_YN === "Y")
    ? parks.reduce((a, b) => a + (b.CUR_PRK_YN === "Y" ? (num(b.CUR_PRK_CNT) ?? 0) : 0), 0)
    : null;

  return {
    area,
    ppltn_time: kst(p.PPLTN_TIME),
    congest_lvl: p.AREA_CONGEST_LVL ?? null,
    ppltn_min: num(p.AREA_PPLTN_MIN),
    ppltn_max: num(p.AREA_PPLTN_MAX),
    male: num(p.MALE_PPLTN_RATE),
    female: num(p.FEMALE_PPLTN_RATE),
    r0: num(p.PPLTN_RATE_0),
    r10: num(p.PPLTN_RATE_10),
    r20: num(p.PPLTN_RATE_20),
    r30: num(p.PPLTN_RATE_30),
    r40: num(p.PPLTN_RATE_40),
    r50: num(p.PPLTN_RATE_50),
    r60: num(p.PPLTN_RATE_60),
    r70: num(p.PPLTN_RATE_70),
    resnt: num(p.RESNT_PPLTN_RATE),
    non_resnt: num(p.NON_RESNT_PPLTN_RATE),
    weather_time: kst(w.WEATHER_TIME),
    temp: num(w.TEMP),
    humidity: num(w.HUMIDITY),
    wind: num(w.WIND_SPD),
    precpt_type: w.PRECPT_TYPE ?? null,
    pm10: num(w.PM10),
    pm25: num(w.PM25),
    air_idx: w.AIR_IDX ?? null,
    uv_lvl: w.UV_INDEX_LVL ?? null,
    road_idx: road.ROAD_TRAFFIC_IDX ?? null,
    road_spd: num(road.ROAD_TRAFFIC_SPD),
    bike_avail: bikes.length ? bikeAvail : null,
    park_capacity: parks.length ? parkCap : null,
    park_current: parkCur,
    cmrcl_lvl: cm.AREA_CMRCL_LVL ?? null,
    cmrcl_cnt: num(cm.AREA_SH_PAYMENT_CNT),
    fcst: fcst as { t: string; lvl: string; min: number | null; max: number | null }[] | null,
  };
}

export type Snapshot = ReturnType<typeof toSnapshot>;
