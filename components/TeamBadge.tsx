// 팀 배지: 로고 대신 팀 대표 색 + 짧은 이름

import { team } from "@/lib/teams";

export default function TeamBadge({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const t = team(name);
  const dim = size === "lg" ? "h-14 w-14 text-base" : size === "sm" ? "h-7 w-7 text-[10px]" : "h-10 w-10 text-xs";
  return (
    <span
      title={t.name}
      aria-label={t.name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display leading-none ${dim}`}
      style={{
        background: t.color,
        color: t.ink ?? "#fff",
        boxShadow: `inset 0 0 0 3px ${t.accent}`,
      }}
    >
      {t.short}
    </span>
  );
}

/** 홈 vs 원정 한 줄 */
export function Matchup({ home, away, size = "md" }: { home: string; away: string; size?: "sm" | "md" | "lg" }) {
  const text = size === "lg" ? "text-2xl sm:text-3xl" : size === "sm" ? "text-base" : "text-lg sm:text-xl";
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="inline-flex items-center gap-2">
        <TeamBadge name={home} size={size === "lg" ? "md" : "sm"} />
        <span className={`font-display leading-tight ${text}`}>{team(home).name}</span>
      </span>
      <span className="text-sm font-semibold text-mute">vs</span>
      <span className="inline-flex items-center gap-2">
        <TeamBadge name={away} size={size === "lg" ? "md" : "sm"} />
        <span className={`font-display leading-tight ${text}`}>{team(away).name}</span>
      </span>
    </span>
  );
}
