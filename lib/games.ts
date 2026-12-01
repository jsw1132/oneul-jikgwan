// 경기 일정 + 빅매치 지수 + 경기날 예측
// 일정 출처: KBL 공식 홈페이지(kbl.or.kr), 한국배구연맹(kovo.co.kr) — 2026.12.01 확인
// (서울 실시간 도시데이터에는 경기 일정이 없어서 공식 일정을 직접 등록해 DB에 넣는다)

import { STADIUMS, type Sport } from "./stadiums";

export type Game = {
  id: string;
  stadiumId: string;
  league: string;
  /** KST 날짜 YYYY-MM-DD */
  date: string;
  /** KST 시작 시각 HH:mm */
  time: string;
  home: string;
  away: string;
  /** 직접 붙이는 특별 태그 (더비, 리턴매치 등) */
  tags?: string[];
  /** 조건부 경기 등 안내 문구 */
  note?: string;
};

const KBL = "KBL 정규리그";
const VW = "V-리그 여자부";
const VM = "V-리그 남자부";

function g(
  stadiumId: string,
  league: string,
  date: string,
  time: string,
  home: string,
  away: string,
  tags?: string[],
  note?: string,
): Game {
  return { id: `${date}-${stadiumId}-${home}`, stadiumId, league, date, time, home, away, tags, note };
}

export const GAMES: Game[] = [
  // ⚽ 서울월드컵경기장 (FC서울) — 2026-27 AFC 챔피언스리그 투 E조 6차전
  g("sangam", "AFC 챔피언스리그 투", "2026-12-02", "19:00", "FC서울", "멜버른 빅토리", ["아시아 클럽대항전", "조별리그 최종전"]),

  // ⚽ 목동종합운동장 (서울 이랜드) — K리그2 승격 플레이오프 (90분 단판)
  g("mokdong", "K리그2 승격 준PO", "2026-12-02", "19:00", "서울 이랜드", "부산 아이파크", ["승격 PO", "단판 승부"],
    "3위 이랜드는 비겨도 다음 라운드 진출"),
  g("mokdong", "K리그2 승격 PO", "2026-12-05", "16:30", "서울 이랜드", "대구·화성 승자", ["승격 PO", "단판 승부", "승격 결정전"],
    "12/2 준PO에서 이랜드가 올라가면 목동에서 열려요 (정규리그 상위 팀 홈)"),

  // 🏀 잠실학생체육관 (SK · 삼성 홈)
  g("jamsil-arena", KBL, "2026-12-09", "19:00", "서울 삼성", "부산 KCC", ["디펜딩 챔피언 방문"]),
  g("jamsil-arena", KBL, "2026-12-11", "19:00", "서울 SK", "부산 KCC", ["디펜딩 챔피언 방문"]),
  g("jamsil-arena", KBL, "2026-12-12", "16:30", "서울 삼성", "원주 DB"),
  g("jamsil-arena", KBL, "2026-12-13", "14:00", "서울 SK", "안양 정관장"),
  g("jamsil-arena", KBL, "2026-12-15", "19:00", "서울 SK", "수원 KT", ["통신사 더비"]),
  g("jamsil-arena", KBL, "2026-12-18", "19:00", "서울 삼성", "고양 소노"),
  g("jamsil-arena", KBL, "2026-12-19", "14:00", "서울 SK", "원주 DB"),
  g("jamsil-arena", KBL, "2026-12-20", "16:30", "서울 삼성", "수원 KT"),
  g("jamsil-arena", KBL, "2026-12-22", "19:00", "서울 삼성", "울산 현대모비스"),
  g("jamsil-arena", KBL, "2026-12-25", "16:30", "서울 SK", "서울 삼성", ["S-더비", "크리스마스 매치"]),
  g("jamsil-arena", KBL, "2026-12-27", "14:00", "서울 SK", "울산 현대모비스"),

  // 🏐 장충체육관 (우리카드 · GS칼텍스 홈)
  g("jangchung", VW, "2026-12-03", "19:00", "GS칼텍스", "IBK기업은행"),
  g("jangchung", VM, "2026-12-05", "14:00", "우리카드", "OK저축은행"),
  g("jangchung", VW, "2026-12-10", "19:00", "GS칼텍스", "현대건설"),
  g("jangchung", VW, "2026-12-22", "19:00", "GS칼텍스", "한국도로공사", ["챔프전 리턴매치"]),
  g("jangchung", VM, "2026-12-23", "19:00", "우리카드", "한국전력"),
  g("jangchung", VW, "2026-12-29", "19:00", "GS칼텍스", "흥국생명"),
  g("jangchung", VM, "2026-12-31", "19:00", "우리카드", "현대캐피탈", ["송년 매치"]),
  g("jangchung", VW, "2027-01-01", "16:00", "GS칼텍스", "SOOP", ["신년 매치"]),
  g("jangchung", VW, "2027-01-06", "19:00", "GS칼텍스", "IBK기업은행"),
  g("jangchung", VM, "2027-01-07", "19:00", "우리카드", "KB손해보험"),
  g("jangchung", VM, "2027-01-10", "14:00", "우리카드", "대한항공"),
  g("jangchung", VW, "2027-01-23", "16:00", "GS칼텍스", "현대건설"),
  g("jangchung", VM, "2027-01-26", "19:00", "우리카드", "한국전력"),
  g("jangchung", VW, "2027-01-28", "19:00", "GS칼텍스", "정관장"),
];

/**
 * 팀 순위 (2026.12.01 기준)
 * - V-리그: 공식 일정의 경기 결과로 승점을 계산
 * - KBL: 언론 보도 기준 상위권 팀만 표시 (삼성 개막 9연승·선두, SK 상위권)
 */
export const STANDINGS: Record<string, { rank: number; of: number; note: string }> = {
  // 여자부
  GS칼텍스: { rank: 1, of: 7, note: "6승1패" },
  한국도로공사: { rank: 2, of: 7, note: "6승2패" },
  IBK기업은행: { rank: 3, of: 7, note: "5승3패" },
  현대건설: { rank: 4, of: 7, note: "3승4패" },
  정관장: { rank: 5, of: 7, note: "3승4패" },
  흥국생명: { rank: 6, of: 7, note: "2승5패" },
  SOOP: { rank: 7, of: 7, note: "1승7패" },
  // 남자부
  삼성화재: { rank: 1, of: 7, note: "6승2패" },
  현대캐피탈: { rank: 2, of: 7, note: "5승3패" },
  한국전력: { rank: 3, of: 7, note: "5승3패" },
  대한항공: { rank: 4, of: 7, note: "4승3패" },
  우리카드: { rank: 5, of: 7, note: "3승4패" },
  OK저축은행: { rank: 6, of: 7, note: "2승5패" },
  KB손해보험: { rank: 7, of: 7, note: "1승6패" },
  // KBL (확인된 상위권만)
  "서울 삼성": { rank: 1, of: 10, note: "선두 질주" },
  "서울 SK": { rank: 3, of: 10, note: "상위권" },
};

/** 관중석 수 (공식/공개 자료 기준, 약수) */
export const CAPACITY: Record<string, number> = {
  "jamsil-baseball": 23750,
  "jamsil-arena": 7500,
  gocheok: 16000,
  sangam: 66704,
  mokdong: 15000,
  jangchung: 4507,
};

/** 평일 보통 경기의 대략적인 관중 수 (예측 기준값) */
const TYPICAL: Record<string, number> = {
  "jamsil-baseball": 15000,
  "jamsil-arena": 3000,
  gocheok: 9000,
  sangam: 8000,
  mokdong: 3500,
  jangchung: 2200,
};

/** 종목별 대략적인 경기 시간 (분) */
const DURATION: Record<Sport, number> = { 야구: 200, 축구: 115, 농구: 120, 배구: 140 };

const HOLIDAYS = new Set(["2026-12-25", "2027-01-01"]);

export type Factor = { label: string; points: number };

export type BigMatch = {
  index: number;
  level: "빅매치" | "주목" | "보통";
  emoji: string;
  factors: Factor[];
};

export function gameStart(gm: Game) {
  return new Date(`${gm.date}T${gm.time}:00+09:00`);
}

function weekday(date: string) {
  return new Date(`${date}T12:00:00+09:00`).getUTCDay(); // 0=일
}

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

export function gameLabel(gm: Game) {
  const [, m, d] = gm.date.split("-");
  return `${Number(m)}/${Number(d)}(${WEEK[weekday(gm.date)]}) ${gm.time}`;
}

/**
 * 빅매치 지수 (0~100)
 * 요일·공휴일 / 시작 시간 / 라이벌·특별 매치 / 순위 / 연말연시를 점수로 더한다.
 */
export function bigMatchIndex(gm: Game): BigMatch {
  const f: Factor[] = [{ label: "기본", points: 20 }];
  const wd = weekday(gm.date);
  const hour = Number(gm.time.slice(0, 2));

  if (HOLIDAYS.has(gm.date)) f.push({ label: "공휴일", points: 25 });
  else if (wd === 0 || wd === 6) f.push({ label: "주말 경기", points: 18 });
  else if (wd === 5) f.push({ label: "금요일 저녁", points: 8 });

  if ((wd === 0 || wd === 6 || HOLIDAYS.has(gm.date)) && hour >= 14 && hour <= 17)
    f.push({ label: "주말 낮 황금시간", points: 5 });

  for (const t of gm.tags ?? []) {
    if (/더비/.test(t)) f.push({ label: t, points: t === "S-더비" ? 25 : 12 });
    else if (/리턴매치/.test(t)) f.push({ label: t, points: 15 });
    else if (/크리스마스|송년|신년/.test(t)) f.push({ label: t, points: 10 });
    else if (/챔피언/.test(t)) f.push({ label: t, points: 8 });
    else if (t === "승격 결정전") f.push({ label: t, points: 20 });
    else if (/PO|플레이오프/.test(t)) f.push({ label: t, points: 25 });
    else if (/아시아/.test(t)) f.push({ label: t, points: 15 });
    else if (/단판|최종전/.test(t)) f.push({ label: t, points: 8 });
  }

  const h = STANDINGS[gm.home];
  const a = STANDINGS[gm.away];
  if (h && a && h.rank <= 2 && a.rank <= 2) f.push({ label: `1·2위 맞대결`, points: 15 });
  else if (h && a && h.rank <= 3 && a.rank <= 3) f.push({ label: "상위권 맞대결", points: 10 });
  else {
    if (h && h.rank === 1) f.push({ label: `홈팀 ${h.rank}위(${h.note})`, points: 8 });
    if (a && a.rank === 1) f.push({ label: `원정팀 ${a.rank}위(${a.note})`, points: 6 });
  }

  const index = Math.min(100, f.reduce((s, x) => s + x.points, 0));
  const level = index >= 70 ? "빅매치" : index >= 45 ? "주목" : "보통";
  const emoji = level === "빅매치" ? "🔥" : level === "주목" ? "⭐" : "🙂";
  return { index, level, emoji, factors: f };
}

export type GamePlan = {
  game: Game;
  big: BigMatch;
  start: Date;
  end: Date;
  /** 예상 관중 범위 */
  crowd: { min: number; max: number; fill: number } | null;
  /** 추천 도착 (경기 시작 몇 분 전) */
  arriveBefore: number;
  /** 입장 혼잡이 가장 심한 시간대 */
  entryRush: { from: Date; to: Date };
  /** 퇴장 혼잡 시간대 */
  exitRush: { from: Date; to: Date };
  tips: string[];
};

export function planGame(gm: Game): GamePlan {
  const s = STADIUMS.find((x) => x.id === gm.stadiumId)!;
  const big = bigMatchIndex(gm);
  const start = gameStart(gm);
  const end = new Date(start.getTime() + DURATION[s.sport] * 60_000);
  const cap = CAPACITY[gm.stadiumId];
  // 평일 보통 경기 관중(기준값) × 빅매치 배수. 지수가 높을수록 가파르게 늘고, 좌석 수를 넘지 않는다.
  const base = TYPICAL[gm.stadiumId];
  const expected = base ? Math.min(cap, base * (0.6 + (big.index / 60) ** 2)) : null;
  const round = (n: number) => Math.round(n / 100) * 100;
  const crowd =
    expected && cap
      ? {
          min: round(expected * 0.88),
          max: round(Math.min(cap, expected * 1.12)),
          fill: Math.round((expected / cap) * 100),
        }
      : null;
  const arriveBefore = big.level === "빅매치" ? 90 : big.level === "주목" ? 60 : 30;
  const entryRush = { from: new Date(start.getTime() - 40 * 60_000), to: start };
  const exitRush = { from: end, to: new Date(end.getTime() + (big.level === "빅매치" ? 40 : 25) * 60_000) };

  const tips: string[] = [];
  if (big.level === "빅매치") tips.push("예매 필수 — 현장 판매분이 거의 없을 수 있어요");
  if (big.factors.some((x) => x.label.includes("더비"))) tips.push("원정 응원석도 붐벼요. 응원 도구 챙기기");
  if (s.sport === "농구" || s.sport === "배구") tips.push("실내라 겉옷은 맡길 곳이 없어요. 얇게 겹쳐 입기");
  const STATION: Record<string, string> = {
    "jamsil-arena": "종합운동장역",
    "jamsil-baseball": "종합운동장역",
    jangchung: "동대입구역",
    sangam: "월드컵경기장역",
    mokdong: "오목교역",
    gocheok: "구일역",
  };
  if (big.level !== "보통") tips.push(`경기 끝나고 바로 나가면 ${STATION[s.id]}이 가장 붐벼요`);
  const month = Number(gm.date.slice(5, 7));
  if (!s.indoor && (month >= 11 || month <= 3)) tips.push("야외 겨울 경기 — 담요·핫팩 필수");
  if (gm.note) tips.unshift(gm.note);
  return { game: gm, big, start, end, crowd, arriveBefore, entryRush, exitRush, tips };
}

/** 앞으로의 경기 (진행 중인 경기 포함) */
export function upcomingGames(opts: { stadiumId?: string; limit?: number; now?: number } = {}) {
  const now = opts.now ?? Date.now();
  return GAMES.filter((gm) => !opts.stadiumId || gm.stadiumId === opts.stadiumId)
    .map(planGame)
    .filter((p) => p.end.getTime() > now)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .slice(0, opts.limit ?? 50);
}

/** D-day 표시 */
export function dday(p: GamePlan, now: number) {
  if (p.start.getTime() <= now && p.end.getTime() > now) return "경기 중";
  const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
  const diff = Math.round(
    (new Date(`${day(p.start)}T00:00:00Z`).getTime() - new Date(`${day(new Date(now))}T00:00:00Z`).getTime()) / 86_400_000,
  );
  return diff === 0 ? "오늘" : diff === 1 ? "내일" : `D-${diff}`;
}

export function hm(d: Date) {
  return d.toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false });
}

/** 렌더 함수 밖에서 현재 시각을 얻기 위한 도우미 */
export function currentTime() {
  return Date.now();
}
