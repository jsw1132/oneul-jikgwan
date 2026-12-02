// 팀 배지: 구단 로고 대신 팀 대표 색으로 만든 방패 + 짧은 이름 (직접 그린 일반 도형)

import { team } from "@/lib/teams";

const SIZE = { xs: 22, sm: 28, md: 40, lg: 64, xl: 92 } as const;

export default function TeamBadge({ name, size = "md" }: { name: string; size?: keyof typeof SIZE }) {
  const t = team(name);
  const w = SIZE[size];
  const fs = t.short.length >= 3 ? 24 : t.short.length === 2 ? 30 : 36;
  return (
    <svg
      width={w}
      height={Math.round(w * 1.15)}
      viewBox="0 0 100 115"
      role="img"
      aria-label={t.name}
      className="shrink-0"
    >
      <title>{t.name}</title>
      <path d="M50 3 L95 18 V55 C95 85 72 104 50 112 C28 104 5 85 5 55 V18 Z" fill={t.color} stroke={t.accent} strokeWidth="6" />
      <path d="M50 3 L95 18 V30 H5 V18 Z" fill={t.accent} opacity="0.9" />
      <text
        x="50"
        y="76"
        textAnchor="middle"
        fontFamily="'Black Han Sans', sans-serif"
        fontSize={fs}
        fill={t.ink ?? "#fff"}
      >
        {t.short}
      </text>
    </svg>
  );
}

/** 홈 vs 원정 한 줄 */
export function Matchup({ home, away, size = "md" }: { home: string; away: string; size?: "sm" | "md" | "lg" }) {
  const text = size === "lg" ? "text-2xl sm:text-3xl" : size === "sm" ? "text-base" : "text-lg sm:text-xl";
  const b = size === "lg" ? "md" : "sm";
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="inline-flex items-center gap-2">
        <TeamBadge name={home} size={b} />
        <span className={`font-display leading-tight ${text}`}>{team(home).name}</span>
      </span>
      <span className="text-sm font-semibold text-mute">vs</span>
      <span className="inline-flex items-center gap-2">
        <TeamBadge name={away} size={b} />
        <span className={`font-display leading-tight ${text}`}>{team(away).name}</span>
      </span>
    </span>
  );
}
