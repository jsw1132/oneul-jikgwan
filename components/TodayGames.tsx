// 메인 "오늘의 직관": 오늘(없으면 가장 가까운 경기일) 경기마다 경기 시간 직관 컨디션

import Link from "next/link";
import TeamBadge from "@/components/TeamBadge";
import { BIG_LABEL, LEVEL_STYLE } from "@/components/GameBlocks";
import type { GameCondition } from "@/lib/gamecond";
import { dday, gameLabel, type GamePlan } from "@/lib/games";
import { GRADE_STYLE } from "@/lib/score";
import { STADIUMS } from "@/lib/stadiums";
import { team } from "@/lib/teams";
import { SPORT_COLOR, SPORT_EMOJI } from "@/lib/view";

export function GameConditionCard({ p, gc, now }: { p: GamePlan; gc: GameCondition; now: number }) {
  const s = STADIUMS.find((x) => x.id === p.game.stadiumId)!;
  const g = GRADE_STYLE[gc.cond.grade];
  const h = team(p.game.home);
  const a = team(p.game.away);
  return (
    <Link
      href={`/stadium/${s.id}?tab=game`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-ink"
    >
      <div className="grid grid-cols-2 text-white">
        <div className="flex min-w-0 items-center gap-2.5 px-4 py-3.5" style={{ background: h.color }}>
          <TeamBadge name={p.game.home} size="md" />
          <span className="truncate font-display text-xl leading-tight">{h.name}</span>
        </div>
        <div className="flex min-w-0 items-center justify-end gap-2.5 px-4 py-3.5 text-right" style={{ background: a.color }}>
          <span className="truncate font-display text-xl leading-tight">{a.name}</span>
          <TeamBadge name={p.game.away} size="md" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-mute">
          <b style={{ color: SPORT_COLOR[s.sport] }}>
            {SPORT_EMOJI[s.sport]} {s.sport}
          </b>
          <b className="rounded bg-ink px-1.5 py-0.5 text-xs text-white">{dday(p, now)}</b>
          <span className="whitespace-nowrap font-semibold text-ink">{gameLabel(p.game)}</span>
          <span className="whitespace-nowrap">{s.name}</span>
        </p>

        <div className="flex items-end gap-4">
          <div>
            <p className="text-xs font-semibold text-mute">경기 시간 직관 컨디션</p>
            <p className={`score-num mt-1 text-7xl ${g.text}`}>{gc.cond.score}</p>
          </div>
          <p className="pb-2 text-lg font-bold">
            {g.emoji} {gc.cond.grade}
          </p>
        </div>

        <ul className="grid gap-1.5 text-sm">
          {gc.basis.map((b) => (
            <li key={b.label} className="flex items-center justify-between gap-2 rounded-lg bg-paper px-3 py-1.5">
              <span className="text-mute">{b.label}</span>
              <span className="text-right">
                <b>{b.value}</b>{" "}
                <span className={`text-[10px] font-semibold ${b.source === "예보" ? "text-seat" : "text-mute"}`}>
                  {b.source === "예보" ? "서울시 예보" : "지금 값"}
                </span>
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-dashed border-line pt-3 text-xs">
          <span className="text-mute">{gc.forecasted ? "경기 시각 예보로 계산" : "예보 범위 밖이라 지금 값으로 계산"}</span>
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${LEVEL_STYLE[p.big.level]}`}>
            {p.big.emoji} {BIG_LABEL[p.big.level]} {p.big.index}
          </span>
        </div>
      </div>
    </Link>
  );
}
