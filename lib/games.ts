import { STADIUMS, type Sport } from "./stadiums";

export type Game = {
  id: string;
  stadiumId: string;
  league: string;
  date: string;
  time: string;
  home: string;
  away: string;
  tags?: string[];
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
  g("sangam", "AFC 챔피언스리그 투", "2026-12-02", "19:00", "FC서울", "멜버른 빅토리", ["아시아 클럽대항전", "조별리그 최종전", "16강 진출 결정전"],
    "이 경기 결과로 16강 진출이 결정돼요"),
  g("mokdong", "K리그2 승격 준PO", "2026-12-02", "19:00", "서울 이랜드", "부산 아이파크", ["승격 PO", "단판 승부"],
    "3위 이랜드는 비겨도 다음 라운드 진출"),
  g("mokdong", "K리그2 승격 PO", "2026-12-05", "16:30", "서울 이랜드", "대구FC", ["승격 PO", "단판 승부", "승격 결정전"],
    "준PO에서 부산과 1-1로 비겨 정규리그 3위 이랜드가 올라왔어요. 비기면 이랜드가 승강 PO로 가요"),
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

const STANDINGS: Record<string, { rank: number; of: number; note: string; league?: string }> = {
  GS칼텍스: { rank: 1, of: 7, note: "6승1패", league: "V-리그 여자부" },
  한국도로공사: { rank: 2, of: 7, note: "6승2패", league: "V-리그 여자부" },
  IBK기업은행: { rank: 3, of: 7, note: "5승3패", league: "V-리그 여자부" },
  현대건설: { rank: 4, of: 7, note: "3승4패", league: "V-리그 여자부" },
  정관장: { rank: 5, of: 7, note: "3승4패", league: "V-리그 여자부" },
  흥국생명: { rank: 6, of: 7, note: "2승5패", league: "V-리그 여자부" },
  SOOP: { rank: 7, of: 7, note: "1승7패", league: "V-리그 여자부" },
  삼성화재: { rank: 1, of: 7, note: "6승2패", league: "V-리그 남자부" },
  현대캐피탈: { rank: 2, of: 7, note: "5승3패", league: "V-리그 남자부" },
  한국전력: { rank: 3, of: 7, note: "5승3패", league: "V-리그 남자부" },
  대한항공: { rank: 4, of: 7, note: "4승3패", league: "V-리그 남자부" },
  우리카드: { rank: 5, of: 7, note: "3승4패", league: "V-리그 남자부" },
  OK저축은행: { rank: 6, of: 7, note: "2승5패", league: "V-리그 남자부" },
  KB손해보험: { rank: 7, of: 7, note: "1승6패", league: "V-리그 남자부" },
  "서울 삼성": { rank: 1, of: 10, note: "선두 질주", league: "KBL" },
  "안양 정관장": { rank: 2, of: 10, note: "2위", league: "KBL" },
  "서울 SK": { rank: 3, of: 10, note: "3위", league: "KBL" },
  "원주 DB": { rank: 4, of: 10, note: "4위", league: "KBL" },
};

const CAPACITY: Record<string, number> = {
  "jamsil-baseball": 23750,
  "jamsil-arena": 7500,
  gocheok: 16000,
  sangam: 66704,
  mokdong: 15000,
  jangchung: 4507,
};

const TEAM_AVG: Record<string, number> = {
  "서울 SK": 3950,
  "서울 삼성": 3300,
  GS칼텍스: 3300,
  우리카드: 3150,
  FC서울: 24000,
  "서울 이랜드": 4500,
  "LG 트윈스": 22000,
  "두산 베어스": 18000,
  "키움 히어로즈": 12000,
};

function dayFactor(gm: Game, outdoor: boolean) {
  const wd = weekday(gm.date);
  if (HOLIDAYS.has(gm.date)) return outdoor ? 1.15 : 1.3;
  if (wd === 0 || wd === 6) return outdoor ? 1.05 : 1.15;
  if (wd === 5) return outdoor ? 0.75 : 0.9;
  return outdoor ? 0.6 : 0.8;
}

function matchFactor(gm: Game) {
  const tags = gm.tags ?? [];
  let f = 1;
  const asia = tags.some((t) => t.includes("아시아"));
  if (asia) f *= 0.25;
  if (tags.some((t) => /PO|플레이오프/.test(t))) f *= 1.25;
  if (!asia && tags.some((t) => /결정전/.test(t))) f *= 1.3;
  if (tags.includes("S-더비")) f *= 1.35;
  else if (tags.some((t) => t.includes("더비"))) f *= 1.15;
  if (tags.some((t) => /리턴매치|챔피언/.test(t))) f *= 1.1;
  if (tags.some((t) => /크리스마스|송년|신년/.test(t))) f *= 1.1;
  return f;
}

const DURATION: Record<Sport, number> = { 야구: 185, 축구: 115, 농구: 120, 배구: 140 };

const HOLIDAYS = new Set(["2026-12-25", "2027-01-01"]);

type Factor = { label: string; points: number };

export type BigMatch = {
  index: number;
  level: "빅매치" | "주목" | "보통";
  emoji: string;
  factors: Factor[];
};

function gameStart(gm: Game) {
  return new Date(`${gm.date}T${gm.time}:00+09:00`);
}

function weekday(date: string) {
  return new Date(`${date}T12:00:00+09:00`).getUTCDay();
}

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

export function gameLabel(gm: Game) {
  const [, m, d] = gm.date.split("-");
  return `${Number(m)}/${Number(d)}(${WEEK[weekday(gm.date)]}) ${gm.time}`;
}

export function bigMatchIndex(gm: Game, fav?: string | null): BigMatch {
  const f: Factor[] = [{ label: "기본", points: 20 }];
  const wd = weekday(gm.date);
  const hour = Number(gm.time.slice(0, 2));
  const holiday = HOLIDAYS.has(gm.date);

  if (holiday) f.push({ label: "공휴일", points: 20 });
  else if (wd === 0 || wd === 6) f.push({ label: "주말 경기", points: 15 });
  else if (wd === 5) f.push({ label: "금요일 저녁", points: 6 });
  if ((wd === 0 || wd === 6 || holiday) && hour >= 14 && hour <= 17) f.push({ label: "주말 낮 황금시간", points: 5 });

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
    else if (/크리스마스|송년|신년/.test(t)) f.push({ label: t, points: 6 });
  }

  const h = STANDINGS[gm.home];
  const a = STANDINGS[gm.away];
  if (h && a && h.rank <= 2 && a.rank <= 2) f.push({ label: "1·2위 맞대결", points: 15 });
  else if (h && a && h.rank <= 3 && a.rank <= 3) f.push({ label: "상위권 맞대결", points: 10 });
  else {
    if (h && h.rank === 1) f.push({ label: `홈팀 1위(${h.note})`, points: 6 });
    if (a && a.rank === 1) f.push({ label: `원정팀 1위(${a.note})`, points: 6 });
  }
  if (a && a.rank === a.of) f.push({ label: "최하위 팀 상대", points: -5 });

  if (fav) f.push(...favFactors(gm, fav));

  const index = Math.max(0, Math.min(100, f.reduce((s, x) => s + x.points, 0)));
  const level = index >= 70 ? "빅매치" : index >= 45 ? "주목" : "보통";
  const emoji = level === "빅매치" ? "🔥" : level === "주목" ? "⭐" : "🙂";
  return { index, level, emoji, factors: f };
}

function favFactors(gm: Game, fav: string): Factor[] {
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
  crowd: { min: number; max: number; fill: number } | null;
  arriveBefore: number;
  entryRush: { from: Date; to: Date };
  exitRush: { from: Date; to: Date };
  tips: string[];
};

export function planGame(gm: Game, fav?: string | null): GamePlan {
  const s = STADIUMS.find((x) => x.id === gm.stadiumId)!;
  const big = bigMatchIndex(gm, fav);
  const start = gameStart(gm);
  const end = new Date(start.getTime() + DURATION[s.sport] * 60_000);
  const cap = CAPACITY[gm.stadiumId];
  const base = TEAM_AVG[gm.home];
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

export function upcomingGames(opts: { stadiumId?: string; limit?: number; now?: number; fav?: string | null } = {}) {
  const now = opts.now ?? Date.now();
  return GAMES.filter((gm) => !opts.stadiumId || gm.stadiumId === opts.stadiumId)
    .map((gm) => planGame(gm, opts.fav))
    .filter((p) => p.end.getTime() > now)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .slice(0, opts.limit ?? 50);
}

export function dday(p: GamePlan, now: number) {
  if (p.start.getTime() <= now && p.end.getTime() > now) return "경기 중";
  const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
  const diff = Math.round(
    (new Date(`${day(p.start)}T00:00:00Z`).getTime() - new Date(`${day(new Date(now))}T00:00:00Z`).getTime()) / 86_400_000,
  );
  return diff === 0 ? "오늘" : diff === 1 ? "내일" : `D-${diff}`;
}

export function currentTime() {
  return Date.now();
}
