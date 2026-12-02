// 팀 색 · 줄임 이름
// 로고·엠블럼은 상표라 쓰지 않고, 팀을 떠올리게 하는 대표 색(유니폼·응원 색, 근삿값)과 짧은 이름만 쓴다.

export type Team = {
  /** 화면에 보일 짧은 이름 (배지 안 글자) */
  short: string;
  /** 대표 색 */
  color: string;
  /** 보조 색 (줄무늬·테두리) */
  accent: string;
  /** 배지 글자 색 */
  ink?: string;
};

const T: Record<string, Team> = {
  // ⚾ KBO
  "LG 트윈스": { short: "LG", color: "#c30452", accent: "#111111" },
  "두산 베어스": { short: "두산", color: "#131230", accent: "#ed1c24" },
  "키움 히어로즈": { short: "키움", color: "#820024", accent: "#b59a5b" },
  // ⚽ K리그 · AFC
  FC서울: { short: "서울", color: "#b8001f", accent: "#111111" },
  "서울 이랜드": { short: "E", color: "#13284c", accent: "#c8a24a" },
  "부산 아이파크": { short: "부산", color: "#d71920", accent: "#1d1d1b" },
  대구FC: { short: "대구", color: "#2a9fd6", accent: "#0d2240" },
  "멜버른 빅토리": { short: "MV", color: "#0b1f4b", accent: "#b9b9b9" },
  "대구·화성 승자": { short: "?", color: "#9aa5a0", accent: "#9aa5a0" },
  // 🏀 KBL
  "서울 SK": { short: "SK", color: "#e1002a", accent: "#111111" },
  "서울 삼성": { short: "삼성", color: "#0047a0", accent: "#0b1f4b" },
  "부산 KCC": { short: "KCC", color: "#1b3a8a", accent: "#e0b100" },
  "원주 DB": { short: "DB", color: "#00843d", accent: "#0b3d1f" },
  "안양 정관장": { short: "정관장", color: "#c8102e", accent: "#1a1a1a" },
  "수원 KT": { short: "KT", color: "#e2001a", accent: "#111111" },
  "고양 소노": { short: "소노", color: "#1d3f8f", accent: "#7fc2ea" },
  "울산 현대모비스": { short: "모비스", color: "#0a3a7a", accent: "#e30613" },
  "창원 LG": { short: "LG", color: "#8a1538", accent: "#f2a900" },
  "대구 한국가스공사": { short: "가스", color: "#0067b1", accent: "#e6007e" },
  // 🏐 V-리그
  우리카드: { short: "우리", color: "#1d8bd6", accent: "#0b3d6b" },
  GS칼텍스: { short: "GS", color: "#f08200", accent: "#00787a" },
  IBK기업은행: { short: "IBK", color: "#0055a4", accent: "#e30613" },
  OK저축은행: { short: "OK", color: "#e2231a", accent: "#111111" },
  현대건설: { short: "현대", color: "#00843d", accent: "#0a3a7a" },
  한국도로공사: { short: "도공", color: "#0d4ea3", accent: "#e30613" },
  한국전력: { short: "한전", color: "#e4002b", accent: "#f39800" },
  흥국생명: { short: "흥국", color: "#e60073", accent: "#111111" },
  현대캐피탈: { short: "현캐", color: "#003f87", accent: "#e30613" },
  SOOP: { short: "SOOP", color: "#1e3cff", accent: "#00d3a7" },
  KB손해보험: { short: "KB", color: "#f5b700", accent: "#5a4a3f", ink: "#1a1a1a" },
  대한항공: { short: "대한", color: "#00256c", accent: "#5ec4e8" },
  정관장: { short: "정관장", color: "#c8102e", accent: "#1a1a1a" },
  삼성화재: { short: "삼성", color: "#0047a0", accent: "#111111" },
};

/** 경기장 목록에 쓰인 긴 팀 이름 → 짧은 키 */
const ALIAS: Record<string, string> = {
  "서울 SK 나이츠": "서울 SK",
  "서울 삼성 썬더스": "서울 삼성",
  "서울 이랜드 FC": "서울 이랜드",
  "우리카드 우리WON": "우리카드",
  "GS칼텍스 KIXX": "GS칼텍스",
};

const FALLBACK: Team = { short: "?", color: "#5c6f64", accent: "#5c6f64" };

export function team(name: string): Team & { name: string } {
  const key = ALIAS[name] ?? name;
  const t = T[key];
  if (t) return { ...t, name: key };
  return { ...FALLBACK, short: key.slice(0, 2), name: key };
}

/** 여러 팀 색을 이어 붙인 띠 (경기장 상단 장식) */
export function stripe(names: string[]) {
  const cs = names.flatMap((n) => {
    const t = team(n);
    return [t.color, t.accent];
  });
  const step = 100 / cs.length;
  return `linear-gradient(90deg, ${cs.map((c, i) => `${c} ${i * step}% ${(i + 1) * step}%`).join(", ")})`;
}

/**
 * 응원석 배경: 홈팀 색을 대각선으로 이어 붙이고, 응원 수건 같은 굵은 사선 무늬를 얹는다
 * 팀이 하나면 대표 색에서 보조 색 쪽으로 살짝 넘어간다
 */
export function cheerBg(names: string[]) {
  const ts = names.map((n) => team(n));
  const cols = ts.length >= 2 ? ts.map((t) => t.color) : [ts[0].color, `color-mix(in srgb, ${ts[0].color} 70%, ${ts[0].accent})`];
  return [
    "repeating-linear-gradient(135deg, rgb(255 255 255 / 0.07) 0 18px, transparent 18px 36px)",
    `linear-gradient(120deg, ${cols.join(", ")})`,
  ].join(", ");
}

/**
 * 팀 색 띠 (상단 배너): 홈팀 색 바탕에 보조 색 사선 한 줄
 * 두 팀이 같이 쓰는 경기장은 왼쪽 팀 색 → 사선 → 오른쪽 팀 색
 */
export function bandBg(names: string[]) {
  const ts = names.map((n) => team(n));
  if (ts.length >= 2) {
    return `linear-gradient(105deg, ${ts[0].color} 0 62%, ${ts[0].accent} 62% 64%, ${ts[1].color} 64%)`;
  }
  const t = ts[0];
  return `linear-gradient(105deg, ${t.color} 0 70%, ${t.accent} 70% 72%, color-mix(in srgb, ${t.color} 70%, #000) 72%)`;
}

/** 내 팀 고르기 목록 (서울 연고 팀을 먼저) */
export const TEAM_GROUPS: { sport: string; emoji: string; seoul: string[]; others: string[] }[] = [
  { sport: "야구", emoji: "⚾", seoul: ["LG 트윈스", "두산 베어스", "키움 히어로즈"], others: [] },
  { sport: "축구", emoji: "⚽", seoul: ["FC서울", "서울 이랜드"], others: ["대구FC", "부산 아이파크"] },
  {
    sport: "농구",
    emoji: "🏀",
    seoul: ["서울 SK", "서울 삼성"],
    others: ["안양 정관장", "원주 DB", "부산 KCC", "수원 KT", "고양 소노", "울산 현대모비스", "창원 LG", "대구 한국가스공사"],
  },
  {
    sport: "배구",
    emoji: "🏐",
    seoul: ["우리카드", "GS칼텍스"],
    others: [
      "삼성화재", "현대캐피탈", "한국전력", "대한항공", "OK저축은행", "KB손해보험",
      "한국도로공사", "IBK기업은행", "현대건설", "정관장", "흥국생명", "SOOP",
    ],
  },
];

export const ALL_TEAMS = TEAM_GROUPS.flatMap((g) => [...g.seoul, ...g.others]);

/** 팀 이름이 목록에 있는지 (쿠키 값 검증) */
export function isTeam(name: string | null | undefined): name is string {
  return !!name && ALL_TEAMS.includes(name);
}

/**
 * 서울 팀 공식 채널 (2026.12 직접 확인한 주소만)
 * 확인하지 못한 채널은 넣지 않고, 대신 네이버 검색 링크를 보여준다.
 */
export const TEAM_LINKS: Record<string, { home?: string; instagram?: string; youtube?: string }> = {
  "LG 트윈스": {
    home: "https://www.lgtwins.com",
    instagram: "https://www.instagram.com/lgtwinsbaseballclub/",
    youtube: "https://www.youtube.com/LGTwinsTV",
  },
  "두산 베어스": { home: "https://www.doosanbears.com", instagram: "https://www.instagram.com/doosanbears.1982/" },
  "키움 히어로즈": { home: "https://www.heroesbaseball.co.kr", instagram: "https://www.instagram.com/heroesbaseballclub/" },
  FC서울: { home: "https://www.fcseoul.com", instagram: "https://www.instagram.com/fcseoul/" },
  "서울 이랜드": {
    home: "https://www.seoulelandfc.com",
    instagram: "https://www.instagram.com/seouleland/",
    youtube: "https://www.youtube.com/@seouleland",
  },
  "서울 SK": { home: "https://www.sksports.net/Knights" },
  "서울 삼성": { home: "https://thunders.kbl.or.kr" },
  우리카드: {},
  GS칼텍스: { instagram: "https://www.instagram.com/gscaltexkixx/" },
};

export function teamSearchUrl(name: string) {
  return `https://search.naver.com/search.naver?query=${encodeURIComponent(`${name} 공식 인스타그램`)}`;
}
