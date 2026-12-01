// 가는 길: 지하철역, 열차 도착, 도로, 주차, 따릉이, 교통수단 추천

import { num, type CityData } from "./seoul";

/** 두 좌표 사이 거리(m) */
export function distanceM(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

/** 도보 시간(분): 분당 70m, 경기장 출입구까지 여유 포함 */
export const walkMin = (m: number) => Math.max(1, Math.round(m / 70));

export const LINE_COLOR: Record<string, string> = {
  "1": "#0052A4", "2": "#00A84D", "3": "#EF7C1C", "4": "#00A5DE", "5": "#996CAC",
  "6": "#CD7C2F", "7": "#747F00", "8": "#E6186C", "9": "#BDB092",
};

export type Arrival = { dir: string; route: string; terminal: string; sec: number | null; info: string };
export type Station = {
  name: string;
  line: string;
  lat: number;
  lng: number;
  dist: number;
  arrivals: Arrival[];
};

export function stations(c: CityData | null, lat: number, lng: number): Station[] {
  const list: CityData[] = Array.isArray(c?.SUB_STTS) ? c!.SUB_STTS : [];
  return list
    .map((s) => {
      const sLat = num(s.SUB_STN_Y);
      const sLng = num(s.SUB_STN_X);
      if (sLat === null || sLng === null) return null;
      const arrivals: Arrival[] = (Array.isArray(s.SUB_DETAIL) ? s.SUB_DETAIL : []).map((d: CityData) => ({
        dir: d.SUB_DIR ?? "",
        route: d.SUB_ROUTE_NM ?? "",
        terminal: d.SUB_TERMINAL ?? "",
        sec: num(d.SUB_ARVTIME),
        info: d.SUB_ARVINFO ?? d.SUB_ARMG1 ?? "",
      }));
      return {
        name: String(s.SUB_STN_NM),
        line: String(s.SUB_STN_LINE).replace("호선", ""),
        lat: sLat,
        lng: sLng,
        dist: distanceM(lat, lng, sLat, sLng),
        arrivals,
      } satisfies Station;
    })
    .filter((x): x is Station => x !== null)
    .sort((a, b) => a.dist - b.dist);
}

/** 역 주변 지하철 승하차 인원 (구역 전체, 최근 30분) */
export function subwayFlow(c: CityData | null) {
  const s = c?.LIVE_SUB_PPLTN;
  const mid = (a: unknown, b: unknown) => {
    const x = num(a);
    const y = num(b);
    return x === null || y === null ? null : Math.round((x + y) / 2);
  };
  if (!s) return null;
  const on30 = mid(s.SUB_30WTHN_GTON_PPLTN_MIN, s.SUB_30WTHN_GTON_PPLTN_MAX);
  const off30 = mid(s.SUB_30WTHN_GTOFF_PPLTN_MIN, s.SUB_30WTHN_GTOFF_PPLTN_MAX);
  if (on30 === null && off30 === null) return null;
  return { on30, off30, stations: num(s.SUB_STN_CNT) };
}

export type Road = {
  name: string;
  from: string;
  to: string;
  spd: number | null;
  idx: string;
  path: [number, number][];
  dist: number;
};

const ROAD_RANK: Record<string, number> = { 정체: 0, 서행: 1, 원활: 2 };

function parsePath(xy: string | undefined): [number, number][] {
  if (!xy) return [];
  return xy
    .split("|")
    .map((p) => p.split("_").map(Number))
    .filter((p) => p.length === 2 && p.every(Number.isFinite))
    .map(([x, y]) => [y, x] as [number, number]);
}

export function roads(cs: (CityData | null)[], lat: number, lng: number, maxDist = 1800): Road[] {
  const seen = new Set<string>();
  const out: Road[] = [];
  for (const c of cs) {
    const list: CityData[] = Array.isArray(c?.ROAD_TRAFFIC_STTS?.ROAD_TRAFFIC_STTS)
      ? c!.ROAD_TRAFFIC_STTS.ROAD_TRAFFIC_STTS
      : [];
    for (const r of list) {
      const id = String(r.LINK_ID);
      if (seen.has(id)) continue;
      seen.add(id);
      const path = parsePath(r.XYLIST);
      if (!path.length) continue;
      const mid = path[Math.floor(path.length / 2)];
      const dist = distanceM(lat, lng, mid[0], mid[1]);
      if (dist > maxDist) continue;
      out.push({
        name: String(r.ROAD_NM ?? ""),
        from: String(r.START_ND_NM ?? ""),
        to: String(r.END_ND_NM ?? ""),
        spd: num(r.SPD),
        idx: String(r.IDX ?? ""),
        path,
        dist,
      });
    }
  }
  return out;
}

/** 도로 이름별로 묶어서 평균 속도와 가장 나쁜 상태 */
export function roadSummary(rs: Road[]) {
  const by = new Map<string, Road[]>();
  for (const r of rs) by.set(r.name, [...(by.get(r.name) ?? []), r]);
  return [...by.entries()]
    .map(([name, list]) => {
      const spds = list.map((r) => r.spd).filter((x): x is number => x !== null);
      // 구간들 중 가장 많은 상태 (같으면 더 나쁜 쪽)
      const counts = new Map<string, number>();
      for (const r of list) counts.set(r.idx, (counts.get(r.idx) ?? 0) + 1);
      const major = [...counts.entries()].sort(
        (a, b) => b[1] - a[1] || (ROAD_RANK[a[0]] ?? 3) - (ROAD_RANK[b[0]] ?? 3),
      )[0][0];
      return {
        name,
        spd: spds.length ? Math.round(spds.reduce((a, b) => a + b, 0) / spds.length) : null,
        idx: major,
        segments: list.length,
        dist: Math.min(...list.map((r) => r.dist)),
      };
    })
    .sort((a, b) => (ROAD_RANK[a.idx] ?? 3) - (ROAD_RANK[b.idx] ?? 3) || a.dist - b.dist);
}

export type Parking = {
  name: string;
  lat: number;
  lng: number;
  dist: number;
  capacity: number | null;
  available: number | null;
  live: boolean;
  pay: boolean;
  fee: string | null;
  address: string;
};

export function parkings(cs: (CityData | null)[], lat: number, lng: number, maxDist = 1500): Parking[] {
  const seen = new Set<string>();
  const out: Parking[] = [];
  for (const c of cs) {
    const list: CityData[] = Array.isArray(c?.PRK_STTS) ? c!.PRK_STTS : [];
    for (const p of list) {
      const id = String(p.PRK_CD ?? p.PRK_NM);
      if (seen.has(id)) continue;
      seen.add(id);
      const pLat = num(p.LAT);
      const pLng = num(p.LNG);
      if (pLat === null || pLng === null) continue;
      const dist = distanceM(lat, lng, pLat, pLng);
      if (dist > maxDist) continue;
      const capacity = num(p.CPCTY);
      const live = p.CUR_PRK_YN === "Y";
      const cur = num(p.CUR_PRK_CNT);
      const rate = num(p.RATES);
      const per = num(p.TIME_RATES);
      out.push({
        name: String(p.PRK_NM),
        lat: pLat,
        lng: pLng,
        dist,
        capacity,
        available: live && capacity !== null && cur !== null ? Math.max(0, capacity - cur) : null,
        live,
        pay: p.PAY_YN !== "N",
        fee: p.PAY_YN === "N" ? "무료" : rate !== null ? `${per ? `${per}분` : "기본"} ${rate.toLocaleString()}원` : null,
        address: String(p.ROAD_ADDR || p.ADDRESS || ""),
      });
    }
  }
  return out.sort((a, b) => a.dist - b.dist);
}

export type Bike = { name: string; lat: number; lng: number; dist: number; bikes: number | null; racks: number | null };

export function bikes(cs: (CityData | null)[], lat: number, lng: number, maxDist = 1000): Bike[] {
  const seen = new Set<string>();
  const out: Bike[] = [];
  for (const c of cs) {
    const list: CityData[] = Array.isArray(c?.SBIKE_STTS) ? c!.SBIKE_STTS : [];
    for (const b of list) {
      const id = String(b.SBIKE_SPOT_ID ?? b.SBIKE_SPOT_NM);
      if (seen.has(id)) continue;
      seen.add(id);
      const bLat = num(b.SBIKE_Y);
      const bLng = num(b.SBIKE_X);
      if (bLat === null || bLng === null) continue;
      const dist = distanceM(lat, lng, bLat, bLng);
      if (dist > maxDist) continue;
      out.push({
        name: String(b.SBIKE_SPOT_NM).replace(/^\d+\.\s*/, ""),
        lat: bLat,
        lng: bLng,
        dist,
        bikes: num(b.SBIKE_PARKING_CNT),
        racks: num(b.SBIKE_RACK_CNT),
      });
    }
  }
  return out.sort((a, b) => a.dist - b.dist);
}

export type ModeAdvice = { mode: "지하철" | "자가용" | "따릉이" | "버스"; emoji: string; score: number; reasons: string[] };

/** 교통수단 추천 (점수가 높을수록 추천) */
export function recommendModes(input: {
  roadIdx: string | null;
  roadSpd: number | null;
  stations: Station[];
  parkings: Parking[];
  bikes: Bike[];
  raining: boolean;
  feel: number | null;
  congest: string | null;
}): ModeAdvice[] {
  const out: ModeAdvice[] = [];

  // 지하철
  const st = input.stations[0];
  const subway: ModeAdvice = { mode: "지하철", emoji: "🚇", score: 70, reasons: [] };
  if (st) {
    subway.reasons.push(`${st.name}역(${st.line}호선)에서 도보 약 ${walkMin(st.dist)}분`);
    if (st.dist <= 600) subway.score += 15;
  } else {
    subway.score -= 30;
    subway.reasons.push("가까운 역 정보가 없어요");
  }
  if (input.roadIdx === "정체") {
    subway.score += 15;
    subway.reasons.push("주변 도로가 막혀서 지하철이 더 빨라요");
  }
  if (input.congest === "붐빔" || input.congest === "약간 붐빔") {
    subway.score += 5;
    subway.reasons.push("사람이 많을 때는 주차보다 지하철이 편해요");
  }
  out.push(subway);

  // 자가용
  const car: ModeAdvice = { mode: "자가용", emoji: "🚗", score: 55, reasons: [] };
  if (input.roadIdx) {
    car.reasons.push(`주변 도로 ${input.roadIdx}${input.roadSpd ? ` (평균 ${input.roadSpd}km/h)` : ""}`);
    if (input.roadIdx === "원활") car.score += 15;
    if (input.roadIdx === "정체") car.score -= 25;
  }
  const livePark = input.parkings.filter((p) => p.live && p.available !== null);
  if (livePark.length) {
    const avail = livePark.reduce((a, p) => a + (p.available ?? 0), 0);
    car.reasons.push(`실시간 주차 가능 ${avail.toLocaleString()}면 (${livePark.length}곳)`);
    if (avail < 30) car.score -= 25;
    else car.score += 5;
  } else if (input.parkings.length) {
    car.reasons.push(`주변 주차장 ${input.parkings.length}곳 (실시간 잔여 정보 없음)`);
    car.score -= 5;
  } else {
    car.reasons.push("주변 주차장 정보가 없어요");
    car.score -= 20;
  }
  if (input.congest === "붐빔") {
    car.score -= 10;
    car.reasons.push("붐빌 때는 주차장 진입이 오래 걸려요");
  }
  out.push(car);

  // 따릉이
  const bikeTotal = input.bikes.reduce((a, b) => a + (b.bikes ?? 0), 0);
  const bike: ModeAdvice = { mode: "따릉이", emoji: "🚲", score: 40, reasons: [] };
  if (input.bikes.length) {
    bike.reasons.push(`1km 안 대여소 ${input.bikes.length}곳 · 자전거 ${bikeTotal}대`);
    if (bikeTotal >= 10) bike.score += 15;
  } else {
    bike.score -= 30;
    bike.reasons.push("근처 대여소 정보가 없어요");
  }
  if (input.raining) {
    bike.score -= 40;
    bike.reasons.push("비/눈이 와서 비추천");
  } else if (input.feel !== null && input.feel <= 0) {
    bike.score -= 20;
    bike.reasons.push(`체감 ${input.feel}℃로 추워요`);
  } else if (input.feel !== null && input.feel >= 10 && input.feel <= 25) {
    bike.score += 10;
    bike.reasons.push("타기 좋은 날씨예요");
  }
  out.push(bike);

  return out.sort((a, b) => b.score - a.score);
}
