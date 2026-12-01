// 경기장 정보: 먹거리(업종별 결제), 주변 상권 혼잡, 직관 꿀팁, 따릉이 반납
// 데이터: 서울 실시간 도시데이터 LIVE_CMRCL_STTS(실시간 상권, 카드 결제 기반), SBIKE_STTS

import { num, type CityData } from "./seoul";
import type { Bike } from "./transport";

export const CMRCL_STYLE: Record<string, string> = {
  한산한: "bg-emerald-100 text-emerald-800",
  보통: "bg-yellow-100 text-yellow-800",
  분주한: "bg-orange-100 text-orange-800",
  바쁜: "bg-red-100 text-red-800",
  붐비는: "bg-red-100 text-red-800",
};
// 서울시 실시간 상권 단계: 한산한 < 보통 < 분주한 < 바쁜
const LVL_RANK: Record<string, number> = { 한산한: 0, 보통: 1, 분주한: 2, 바쁜: 3, 붐비는: 3 };

export type Category = {
  big: string;
  name: string;
  lvl: string;
  cnt: number | null;
  stores: number | null;
  food: boolean;
};

export type Commerce = {
  lvl: string;
  cnt: number | null;
  amtMin: number | null;
  amtMax: number | null;
  time: string | null;
  male: number | null;
  female: number | null;
  topAge: { label: string; rate: number } | null;
  categories: Category[];
};

const FOOD_EMOJI: Record<string, string> = {
  한식: "🍚",
  "일식/중식/양식": "🍣",
  "제과/커피/패스트푸드": "☕",
  기타요식: "🍗",
  편의점: "🏪",
};

export function categoryEmoji(name: string) {
  return FOOD_EMOJI[name] ?? "🛍️";
}

function fmtTime(s: unknown) {
  const m = String(s ?? "").match(/^(\d{4})(\d{2})(\d{2}) ?(\d{2})(\d{2})$/);
  return m ? `${Number(m[2])}/${Number(m[3])} ${m[4]}:${m[5]}` : null;
}

export function commerce(c: CityData | null): Commerce | null {
  const m = c?.LIVE_CMRCL_STTS;
  if (!m || !m.AREA_CMRCL_LVL) return null;
  const ages = [
    ["10대", m.CMRCL_10_RATE],
    ["20대", m.CMRCL_20_RATE],
    ["30대", m.CMRCL_30_RATE],
    ["40대", m.CMRCL_40_RATE],
    ["50대", m.CMRCL_50_RATE],
    ["60대 이상", m.CMRCL_60_RATE],
  ]
    .map(([label, v]) => ({ label: String(label), rate: num(v) ?? -1 }))
    .sort((a, b) => b.rate - a.rate);
  const list: CityData[] = Array.isArray(m.CMRCL_RSB) ? m.CMRCL_RSB : [];
  return {
    lvl: String(m.AREA_CMRCL_LVL),
    cnt: num(m.AREA_SH_PAYMENT_CNT),
    amtMin: num(m.AREA_SH_PAYMENT_AMT_MIN),
    amtMax: num(m.AREA_SH_PAYMENT_AMT_MAX),
    time: fmtTime(m.CMRCL_TIME),
    male: num(m.CMRCL_MALE_RATE),
    female: num(m.CMRCL_FEMALE_RATE),
    topAge: ages[0] && ages[0].rate >= 0 ? ages[0] : null,
    categories: list.map((r) => ({
      big: String(r.RSB_LRG_CTGR ?? ""),
      name: String(r.RSB_MID_CTGR ?? ""),
      lvl: String(r.RSB_PAYMENT_LVL ?? ""),
      cnt: num(r.RSB_SH_PAYMENT_CNT),
      stores: num(r.RSB_MCT_CNT),
      food: r.RSB_LRG_CTGR === "음식·음료" || r.RSB_MID_CTGR === "편의점",
    })),
  };
}

/** 먹거리 조언: 업종별 결제 혼잡으로 지금 어디가 덜 붐비는지 */
export function foodAdvice(cm: Commerce, gameStart: Date | null, now: number) {
  const food = cm.categories.filter((x) => x.food);
  const quiet = food.filter((x) => LVL_RANK[x.lvl] === 0).map((x) => x.name);
  const busy = food.filter((x) => (LVL_RANK[x.lvl] ?? 0) >= 2).map((x) => x.name);
  const tips: string[] = [];
  if (quiet.length) tips.push(`지금 한산한 곳: ${quiet.join(", ")} — 바로 들어가 먹기 좋아요`);
  if (busy.length) tips.push(`지금 붐비는 곳: ${busy.join(", ")} — 포장이나 미리 주문을 추천해요`);
  if (gameStart) {
    const mins = Math.round((gameStart.getTime() - now) / 60000);
    if (mins > 120) tips.push("경기 2시간 전까지는 식당이 비교적 여유로워요. 여유 있게 먹고 들어가세요");
    else if (mins > 0) tips.push(`경기 시작 ${mins}분 전 — 식당 대신 편의점·포장으로 빠르게 해결하는 게 좋아요`);
  }
  if ((LVL_RANK[cm.lvl] ?? 0) >= 2) tips.push("주변 상권 전체가 바빠요. 경기장 안 매점도 줄이 길 수 있어요");
  return tips;
}

/** 경기장별 꿀팁 (공개된 시설·교통 정보 기준) */
export const STADIUM_TIPS: Record<string, { title: string; body: string }[]> = {
  "jamsil-baseball": [
    { title: "두 개의 역", body: "2호선·9호선 종합운동장역이 가장 가까워요. 경기 끝나고 종합운동장역이 붐비면 2호선 잠실새내역까지 걸어가는 것도 방법이에요." },
    { title: "먹자골목", body: "잠실새내역 먹자골목은 경기 전후로 붐벼요. 경기 끝나고 바로 가면 자리 잡기가 어려워요." },
    { title: "옆 경기장 일정", body: "잠실학생체육관 농구 경기와 시간이 겹치면 같은 역을 써서 훨씬 붐벼요. 위 '다음 경기'에서 같은 구역 경기를 확인하세요." },
  ],
  "jamsil-arena": [
    { title: "가장 가까운 역", body: "2호선·9호선 종합운동장역에서 걸어서 갈 수 있어요." },
    { title: "먹자골목", body: "잠실새내역 먹자골목이 가까워요. 경기 끝나고 뒤풀이 장소로 많이 가요." },
    { title: "실내 옷차림", body: "실내라 따뜻하지만 오가는 길은 추워요. 겉옷은 접어서 무릎 위에 둘 수 있게 가볍게." },
  ],
  jangchung: [
    { title: "역과 바로 연결", body: "3호선 동대입구역과 체육관 사이에 전용 연결통로가 있어요. 추운 날엔 연결통로를 이용하세요." },
    { title: "족발골목", body: "길 건너 장충동 족발골목이 유명해요. 경기 전에 포장해 가는 팬들이 많아요." },
    { title: "좌석이 적어요", body: "관람석이 4,507석으로 작은 편이라 빅매치는 금방 매진돼요." },
  ],
  sangam: [
    { title: "가장 가까운 역", body: "6호선 월드컵경기장역에서 바로 연결돼요. 경기 끝나면 역 입구가 크게 붐벼요." },
    { title: "경기장 안 대형마트", body: "경기장 건물 안에 대형마트가 있어서 간식·물을 미리 사기 좋아요." },
    { title: "넓은 공원", body: "옆 월드컵공원(평화의공원)은 경기 전 산책이나 퇴장 러시를 피해 쉬어 가기 좋아요." },
  ],
  mokdong: [
    { title: "가장 가까운 역", body: "5호선 오목교역에서 걸어서 갈 수 있어요." },
    { title: "주변 상권", body: "오목교역 주변 백화점·식당가가 가까워 경기 전 식사하기 편해요." },
    { title: "야외 경기", body: "겨울 야간 경기는 매우 추워요. 담요와 핫팩을 꼭 챙기세요." },
  ],
  gocheok: [
    { title: "가장 가까운 역", body: "1호선 구일역에서 걸어서 갈 수 있어요." },
    { title: "돔구장", body: "지붕이 있어 비가 와도 경기가 취소되지 않아요." },
  ],
};

export type BikeReturn = Bike & { free: number | null; status: "여유" | "보통" | "가득" | "정보 없음" };

/** 따릉이 반납: 거치대 빈 자리 (거치대 수 - 주차된 자전거) */
export function bikeReturns(list: Bike[]): BikeReturn[] {
  return list
    .map((b) => {
      const free = b.racks !== null && b.bikes !== null ? Math.max(0, b.racks - b.bikes) : null;
      const status: BikeReturn["status"] =
        free === null ? "정보 없음" : free >= 5 ? "여유" : free >= 1 ? "보통" : "가득";
      return { ...b, free, status };
    })
    .sort((a, b) => a.dist - b.dist);
}
