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
  /** 끝난 경기 결과 (예: "2-2 무 · 16강 진출") */
  result?: string;
  /** 실제 관중 (전광판·공식 발표) — 예측 검증용 */
  actual?: number;
  /** 실제 관중을 알기 전 이 사이트가 내놓았던 예상 관중 (보정 전 모델) */
  predictedBefore?: number;
  /** 실제 관중 출처 */
  actualSource?: string;
  /** 실제와 비교해서 계산식을 어떻게 고쳤는지 */
  calibration?: string;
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
  {
    ...g("sangam", "AFC 챔피언스리그 투", "2026-12-02", "19:00", "FC서울", "멜버른 빅토리", ["아시아 클럽대항전", "조별리그 최종전", "16강 진출 결정전"],
      "이 경기 결과로 16강 진출이 결정돼요"),
    result: "2-2 무승부 · 조 2위로 16강 진출",
    actual: 3223,
    predictedBefore: 8400,
    actualSource: "경기장 전광판 (직접 촬영, 20:35)",
    calibration:
      "아시아 대회 평일 경기는 리그보다 관중이 훨씬 적어서 배수를 0.45 → 0.25로 낮추고, 아시아 조별리그엔 '결정전' 가산을 뺐어요.",
  },

  // ⚽ 목동종합운동장 (서울 이랜드) — K리그2 승격 플레이오프 (90분 단판)
  {
    ...g("mokdong", "K리그2 승격 준PO", "2026-12-02", "19:00", "서울 이랜드", "부산 아이파크", ["승격 PO", "단판 승부"],
      "3위 이랜드는 비겨도 다음 라운드 진출"),
    result: "1-1 무승부 · 이랜드 PO 진출",
    actual: 5126,
    predictedBefore: 3400,
    actualSource: "현장 관중 발표",
    calibration:
      "승격 플레이오프는 평일 저녁이어도 관중이 거의 줄지 않아서, 플레이오프 경기는 평일 배수를 0.6 → 0.9로 올렸어요. (주말 12/5 PO 예측은 그대로)",
  },
  {
    ...g("mokdong", "K리그2 승격 PO", "2026-12-05", "16:30", "서울 이랜드", "대구FC", ["승격 PO", "단판 승부", "승격 결정전"],
      "준PO에서 부산과 1-1로 비겨 정규리그 3위 이랜드가 올라왔어요. 비기면 이랜드가 승강 PO로 가요"),
    actual: 7360,
    predictedBefore: 7700,
    actualSource: "경기장 전광판 (직접 촬영)",
    calibration: "예상 범위 6,800~8,600명 안에 들어왔어요. 하루 42.5mm 폭우였는데도 플레이오프라 관중이 많이 왔어요.",
  },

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
  {
    ...g("jangchung", VW, "2026-12-03", "19:00", "GS칼텍스", "IBK기업은행"),
    result: "3-2 GS칼텍스 승",
    actual: 2817,
    predictedBefore: 2250,
    actualSource: "KOVO 공식 기록",
    calibration: "GS칼텍스 평균 관중을 올 시즌 장충 실제 평균(약 3,300명)으로 올렸어요.",
  },
  {
    ...g("jangchung", VM, "2026-12-05", "14:00", "우리카드", "OK저축은행"),
    result: "3-2 우리카드 승",
    actual: 3313,
    predictedBefore: 2650,
    actualSource: "KOVO 공식 기록",
    calibration: "우리카드 평균 관중을 올 시즌 장충 실제 평균(약 3,150명)으로 올렸어요. 비 와도 실내라 관중이 거의 안 줄었어요.",
  },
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
 * - KBL: 언론·중계 순위표 기준 (11월 중순: 삼성 1위, 정관장 2위, SK 3위, DB 4위)
 */
export const STANDINGS: Record<string, { rank: number; of: number; note: string; league?: string }> = {
  // 여자부
  GS칼텍스: { rank: 1, of: 7, note: "6승1패", league: "V-리그 여자부" },
  한국도로공사: { rank: 2, of: 7, note: "6승2패", league: "V-리그 여자부" },
  IBK기업은행: { rank: 3, of: 7, note: "5승3패", league: "V-리그 여자부" },
  현대건설: { rank: 4, of: 7, note: "3승4패", league: "V-리그 여자부" },
  정관장: { rank: 5, of: 7, note: "3승4패", league: "V-리그 여자부" },
  흥국생명: { rank: 6, of: 7, note: "2승5패", league: "V-리그 여자부" },
  SOOP: { rank: 7, of: 7, note: "1승7패", league: "V-리그 여자부" },
  // 남자부
  삼성화재: { rank: 1, of: 7, note: "6승2패", league: "V-리그 남자부" },
  현대캐피탈: { rank: 2, of: 7, note: "5승3패", league: "V-리그 남자부" },
  한국전력: { rank: 3, of: 7, note: "5승3패", league: "V-리그 남자부" },
  대한항공: { rank: 4, of: 7, note: "4승3패", league: "V-리그 남자부" },
  우리카드: { rank: 5, of: 7, note: "3승4패", league: "V-리그 남자부" },
  OK저축은행: { rank: 6, of: 7, note: "2승5패", league: "V-리그 남자부" },
  KB손해보험: { rank: 7, of: 7, note: "1승6패", league: "V-리그 남자부" },
  // KBL (확인된 상위권만)
  "서울 삼성": { rank: 1, of: 10, note: "선두 질주", league: "KBL" },
  "안양 정관장": { rank: 2, of: 10, note: "2위", league: "KBL" },
  "서울 SK": { rank: 3, of: 10, note: "3위", league: "KBL" },
  "원주 DB": { rank: 4, of: 10, note: "4위", league: "KBL" },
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

/**
 * 홈팀 시즌 평균 관중 (예상 관중의 기준값, 공개 집계·보도 기준 근삿값)
 * - SK: 2025-26 잠실학생체육관 평균 약 3,950명 / 삼성: 지난 시즌 리그 평균(약 3,000명) 아래, 올 시즌 선두 돌풍으로 상향
 * - V-리그: 2026-27 장충 실제 관중(KOVO 공식 기록) 평균으로 보정 (GS칼텍스 약 3,300 · 우리카드 약 3,150)
 * - FC서울: K리그1 관중 1위 (주말 2만~3만5천), 이랜드: K리그2 목동 약 4,500명
 * - KBO: LG 대부분 매진, 두산 1만8천, 키움 1만2천 (비시즌이라 현재는 쓰이지 않음)
 */
const TEAM_AVG: Record<string, number> = {
  "서울 SK": 3950,
  "서울 삼성": 3300, // 5시즌 연속 최하위였지만 올 시즌 선두 돌풍 + 잠실학생체육관 이전
  GS칼텍스: 3300, // 2026-27 장충 실제 평균 (KOVO 공식, 3경기)
  우리카드: 3150, // 2026-27 장충 실제 평균 (KOVO 공식, 5경기)
  FC서울: 24000,
  "서울 이랜드": 4500,
  "LG 트윈스": 22000,
  "두산 베어스": 18000,
  "키움 히어로즈": 12000,
};

/** 요일 배수: 야외 대형 경기는 평일 낙폭이 크고, 실내 경기는 작다 */
function dayFactor(gm: Game, outdoor: boolean) {
  const wd = weekday(gm.date);
  if (HOLIDAYS.has(gm.date)) return outdoor ? 1.15 : 1.3;
  if (wd === 0 || wd === 6) return outdoor ? 1.05 : 1.15;
  if (wd === 5) return outdoor ? 0.75 : 0.9;
  return outdoor ? 0.6 : 0.8;
}

/** 대회·매치업 배수 */
function matchFactor(gm: Game) {
  const tags = gm.tags ?? [];
  let f = 1;
  const asia = tags.some((t) => t.includes("아시아"));
  // ACL2는 리그보다 관중이 훨씬 적다. 처음엔 ×0.45로 잡았는데(예상 8,400명),
  // 12/2 FC서울-멜버른 실제 관중이 3,223명(전광판)이어서 ×0.25로 보정했다 (보정 후 약 3,600명).
  // 아시아 대회 조별리그는 '결정전'이어도 관중이 크게 늘지 않아 결정전 배수를 적용하지 않는다.
  if (asia) f *= 0.25;
  if (tags.some((t) => /PO|플레이오프/.test(t))) f *= 1.25;
  if (!asia && tags.some((t) => /결정전/.test(t))) f *= 1.3;
  if (tags.includes("S-더비")) f *= 1.35;
  else if (tags.some((t) => t.includes("더비"))) f *= 1.15;
  if (tags.some((t) => /리턴매치|챔피언/.test(t))) f *= 1.1;
  if (tags.some((t) => /크리스마스|송년|신년/.test(t))) f *= 1.1;
  return f;
}

/** 종목별 대략적인 경기 시간 (분) */
// 2026 KBO는 피치클락 이후 평균 3시간 안팎
const DURATION: Record<Sport, number> = { 야구: 185, 축구: 115, 농구: 120, 배구: 140 };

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
export function bigMatchIndex(gm: Game, fav?: string | null): BigMatch {
  const f: Factor[] = [{ label: "기본", points: 20 }];
  const wd = weekday(gm.date);
  const hour = Number(gm.time.slice(0, 2));
  const holiday = HOLIDAYS.has(gm.date);

  // 1) 언제: 쉬는 날일수록 관심·관중이 늘어난다
  if (holiday) f.push({ label: "공휴일", points: 20 });
  else if (wd === 0 || wd === 6) f.push({ label: "주말 경기", points: 15 });
  else if (wd === 5) f.push({ label: "금요일 저녁", points: 6 });
  if ((wd === 0 || wd === 6 || holiday) && hour >= 14 && hour <= 17) f.push({ label: "주말 낮 황금시간", points: 5 });

  // 2) 무엇이 걸렸나: 탈락·진출이 걸린 경기가 가장 크다
  for (const t of gm.tags ?? []) {
    if (/진출 결정전|승격 결정전/.test(t)) f.push({ label: t, points: 30 });
    else if (/PO|플레이오프/.test(t)) f.push({ label: t, points: 25 });
    else if (t === "S-더비") f.push({ label: t, points: 25 });
    else if (/더비/.test(t)) f.push({ label: t, points: 12 });
    else if (/아시아/.test(t)) f.push({ label: t, points: 15 });
    else if (/리턴매치/.test(t)) f.push({ label: t, points: 12 });
    else if (/단판/.test(t)) f.push({ label: t, points: 10 });
    else if (/최종전/.test(t)) f.push({ label: t, points: 8 });
    else if (/챔피언/.test(t)) f.push({ label: t, points: 6 });
    // 크리스마스·연말연시는 공휴일 점수와 겹치지 않게 작게
    else if (/크리스마스|송년|신년/.test(t)) f.push({ label: t, points: 6 });
  }

  // 3) 누가 붙나: 순위
  const h = STANDINGS[gm.home];
  const a = STANDINGS[gm.away];
  if (h && a && h.rank <= 2 && a.rank <= 2) f.push({ label: "1·2위 맞대결", points: 15 });
  else if (h && a && h.rank <= 3 && a.rank <= 3) f.push({ label: "상위권 맞대결", points: 10 });
  else {
    if (h && h.rank === 1) f.push({ label: `홈팀 1위(${h.note})`, points: 6 });
    if (a && a.rank === 1) f.push({ label: `원정팀 1위(${a.note})`, points: 6 });
  }
  if (a && a.rank === a.of) f.push({ label: "최하위 팀 상대", points: -5 });

  // 4) 내 팀: 고른 팀의 경기, 그리고 내 팀 순위에 영향을 주는 경쟁 팀들의 경기
  if (fav) f.push(...favFactors(gm, fav));

  const index = Math.max(0, Math.min(100, f.reduce((s, x) => s + x.points, 0)));
  const level = index >= 70 ? "빅매치" : index >= 45 ? "주목" : "보통";
  const emoji = level === "빅매치" ? "🔥" : level === "주목" ? "⭐" : "🙂";
  return { index, level, emoji, factors: f };
}

/** 내 팀 가점: 내 팀 경기 +25, 순위 맞대결 +10 / 내 팀 바로 위·아래(2계단 안) 팀 경기 +8, 둘 다면 +12 */
export function favFactors(gm: Game, fav: string): Factor[] {
  const out: Factor[] = [];
  const mine = gm.home === fav || gm.away === fav;
  const me = STANDINGS[fav];
  const near = (t: string) => {
    const x = STANDINGS[t];
    return !!(me && x && x.league === me.league && t !== fav && Math.abs(x.rank - me.rank) <= 2);
  };
  if (mine) {
    out.push({ label: "❤️ 내 팀 경기", points: 25 });
    const opp = gm.home === fav ? gm.away : gm.home;
    if (near(opp)) out.push({ label: `❤️ 순위 맞대결 (${me!.rank}위 vs ${STANDINGS[opp].rank}위)`, points: 10 });
  } else {
    const h = near(gm.home);
    const a = near(gm.away);
    if (h && a) out.push({ label: `❤️ 내 팀(${me!.rank}위) 순위 경쟁팀끼리`, points: 12 });
    else if (h || a) {
      const t = h ? gm.home : gm.away;
      out.push({ label: `❤️ 내 팀(${me!.rank}위) 순위 경쟁팀 ${STANDINGS[t].rank}위 경기`, points: 8 });
    }
  }
  return out;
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

export function planGame(gm: Game, fav?: string | null): GamePlan {
  const s = STADIUMS.find((x) => x.id === gm.stadiumId)!;
  const big = bigMatchIndex(gm, fav);
  const start = gameStart(gm);
  const end = new Date(start.getTime() + DURATION[s.sport] * 60_000);
  const cap = CAPACITY[gm.stadiumId];
  // 홈팀 시즌 평균 × 요일 배수 × 대회·매치업 배수 (좌석의 98%를 넘지 않음)
  const base = TEAM_AVG[gm.home];
  // 플레이오프는 평일이어도 관중이 거의 줄지 않는다 (12/2 이랜드 준PO 평일 5,126명으로 확인)
  const isPO = (gm.tags ?? []).some((t) => /PO|플레이오프/.test(t));
  const day = isPO ? Math.max(dayFactor(gm, !s.indoor), 0.9) : dayFactor(gm, !s.indoor);
  const expected = base ? Math.min(cap * 0.98, base * day * matchFactor(gm)) : null;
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
export function upcomingGames(opts: { stadiumId?: string; limit?: number; now?: number; fav?: string | null } = {}) {
  const now = opts.now ?? Date.now();
  return GAMES.filter((gm) => !opts.stadiumId || gm.stadiumId === opts.stadiumId)
    .map((gm) => planGame(gm, opts.fav))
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
