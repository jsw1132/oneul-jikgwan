// 오늘의 직관 - 경기장 및 수집 지역 설정

export type Sport = "야구" | "축구" | "농구" | "배구";

export type Stadium = {
  id: string;
  name: string;
  sport: Sport;
  teams: string[];
  indoor: boolean;
  /** 서울 실시간 도시데이터 장소명 (경기장이 속한 구역) */
  area: string;
  /** 주변 보조 구역 (역, 상권 등 비교용) */
  nearbyAreas: string[];
  lat: number;
  lng: number;
};

export const STADIUMS: Stadium[] = [
  {
    id: "jamsil-baseball",
    name: "잠실야구장",
    sport: "야구",
    teams: ["LG 트윈스", "두산 베어스"],
    indoor: false,
    area: "잠실종합운동장",
    nearbyAreas: ["잠실새내역", "잠실 관광특구"],
    lat: 37.5121,
    lng: 127.0719,
  },
  {
    id: "jamsil-arena",
    name: "잠실학생체육관",
    sport: "농구",
    teams: ["서울 SK 나이츠", "서울 삼성 썬더스"],
    indoor: true,
    area: "잠실종합운동장",
    nearbyAreas: ["잠실새내역", "잠실 관광특구"],
    lat: 37.5131,
    lng: 127.0704,
  },
  {
    id: "gocheok",
    name: "고척스카이돔",
    sport: "야구",
    teams: ["키움 히어로즈"],
    indoor: true,
    area: "고척돔",
    nearbyAreas: [],
    lat: 37.4982,
    lng: 126.867,
  },
  {
    id: "sangam",
    name: "서울월드컵경기장",
    sport: "축구",
    teams: ["FC서울"],
    indoor: false,
    area: "월드컵공원",
    nearbyAreas: ["DMC(디지털미디어시티)"],
    lat: 37.5683,
    lng: 126.8972,
  },
  {
    id: "mokdong",
    name: "목동종합운동장",
    sport: "축구",
    teams: ["서울 이랜드 FC"],
    indoor: false,
    area: "오목교역·목동운동장",
    nearbyAreas: [],
    lat: 37.5297,
    lng: 126.8816,
  },
  {
    id: "jangchung",
    name: "장충체육관",
    sport: "배구",
    teams: ["우리카드 우리WON", "GS칼텍스 KIXX"],
    indoor: true,
    area: "남산공원",
    nearbyAreas: [],
    lat: 37.5583,
    lng: 127.0066,
  },
];

/** 수집 대상 지역 (중복 제거) */
export const COLLECT_AREAS: string[] = Array.from(
  new Set(STADIUMS.flatMap((s) => [s.area, ...s.nearbyAreas])),
);
