// 경기 일정 · 빅매치 지수 표시 블록 (서버 컴포넌트) — 입장권 모양

import Link from "next/link";
import { dday, gameLabel, hm, type GamePlan } from "@/lib/games";
import { STADIUMS } from "@/lib/stadiums";
import { team } from "@/lib/teams";
import TeamBadge, { Matchup } from "./TeamBadge";
import { SPORT_COLOR, SPORT_EMOJI } from "@/lib/view";

export const LEVEL_STYLE: Record<string, string> = {
  빅매치: "bg-flag text-white",
  주목: "bg-led text-ink",
  보통: "bg-paper text-mute border border-line",
};

export function BigBadge({
  p,
  size = "sm",
}: {
  p: GamePlan;
  size?: "sm" | "lg";
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full font-bold ${LEVEL_STYLE[p.big.level]} ${
        size === "lg" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs"
      }`}
    >
      {p.big.emoji} {p.big.level} {p.big.index}
    </span>
  );
}

/** 빅매치 지수 단계별 한마디 (직관 추천) */
export const BIG_LABEL: Record<string, string> = {
  빅매치: "놓치면 아쉬운 빅매치",
  주목: "주목할 경기",
  보통: "편하게 보기 좋은 경기",
};
export const BIG_PICK: Record<string, string> = {
  빅매치: "관심이 아주 높은 경기예요. 예매를 서두르고 일찍 도착하세요",
  주목: "평소보다 사람이 많을 거예요. 미리 예매하면 좋아요",
  보통: "여유롭게 보기 좋아요. 현장 구매도 무난해요",
};

const STUB_NUM: Record<string, string> = {
  빅매치: "text-flag",
  주목: "text-[#a87400]",
  보통: "text-mute",
};

/** 경기 카드: 홈·원정 팀 색 반반 + 아래 종목·일시·빅매치 지수 */
export function GameTicket({
  p,
  now,
  href = true,
}: {
  p: GamePlan;
  now: number;
  href?: boolean;
}) {
  const s = STADIUMS.find((x) => x.id === p.game.stadiumId)!;
  const d = dday(p, now);
  const soon = d === "오늘" || d === "경기 중" || d === "내일";
  const h = team(p.game.home);
  const a = team(p.game.away);
  const body = (
    <div className="h-full overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-ink">
      <div className="grid grid-cols-2 text-white">
        <div
          className="flex min-w-0 items-center gap-2.5 px-4 py-3"
          style={{ background: h.color }}
        >
          <TeamBadge name={p.game.home} size="sm" />
          <span className="truncate font-display text-lg leading-tight">
            {h.name}
          </span>
        </div>
        <div
          className="flex min-w-0 items-center justify-end gap-2.5 px-4 py-3 text-right"
          style={{ background: a.color }}
        >
          <span className="truncate font-display text-lg leading-tight">
            {a.name}
          </span>
          <TeamBadge name={p.game.away} size="sm" />
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-mute">
          <b style={{ color: SPORT_COLOR[s.sport] }}>
            {SPORT_EMOJI[s.sport]} {s.sport}
          </b>
          <b
            className={`rounded px-1.5 py-0.5 ${soon ? "bg-ink text-white" : "bg-paper text-ink"}`}
          >
            {d}
          </b>
          <span className="whitespace-nowrap">{gameLabel(p.game)}</span>
          <span className="whitespace-nowrap">{s.name}</span>
          {p.game.away.includes("승자") && (
            <span className="text-[#a87400]">상대 미정</span>
          )}
        </span>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 font-semibold ${LEVEL_STYLE[p.big.level]}`}
          title={`빅매치 지수 ${p.big.index}: ${BIG_PICK[p.big.level]}`}
        >
          {p.big.emoji} {BIG_LABEL[p.big.level]}
          <b className="font-display text-sm">{p.big.index}</b>
        </span>
      </div>
    </div>
  );
  return href ? (
    <Link href={`/stadium/${s.id}`} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}

/** 경기장 상세: 이후 홈 경기 목록 (입장권 묶음) */
export function UpcomingList({
  plans,
  now,
}: {
  plans: GamePlan[];
  now: number;
}) {
  if (!plans.length)
    return <p className="text-sm text-mute">등록된 다가오는 경기가 없어요.</p>;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {plans.map((p) => (
        <GameTicket key={p.game.id} p={p} now={now} href={false} />
      ))}
    </div>
  );
}

/** 상세 화면: 다음 경기 (큰 입장권 + 빅매치 지수 + 예측) */
export function NextGameCard({
  p,
  now,
  crowdForecast,
  weatherAt,
  indoor,
}: {
  p: GamePlan;
  now: number;
  crowdForecast: { lvl: string; mid: number } | null;
  weatherAt: {
    temp: number | null;
    rainChance: number | null;
    sky: string | null;
  } | null;
  indoor: boolean;
}) {
  const d = dday(p, now);
  const arrive = new Date(p.start.getTime() - p.arriveBefore * 60_000);
  const barColor =
    p.big.level === "빅매치"
      ? "bg-flag"
      : p.big.level === "주목"
        ? "bg-led"
        : "bg-mute";
  return (
    <div className="on-white space-y-4">
      <div className="ticket">
        <div className="min-w-0 p-5">
          <p className="text-sm text-mute">
            <b className="mr-2 rounded bg-turf px-1.5 py-0.5 text-white">{d}</b>
            <span className="whitespace-nowrap">{gameLabel(p.game)}</span>{" "}
            <span className="whitespace-nowrap">{p.game.league}</span>
          </p>
          <div className="mt-3">
            <Matchup home={p.game.home} away={p.game.away} size="lg" />
          </div>
          {p.game.tags?.length ? (
            <p className="mt-2 flex flex-wrap gap-1">
              {p.game.tags.map((t) => (
                <span
                  key={t}
                  className="rounded bg-flag/10 px-1.5 py-0.5 text-xs font-semibold text-flag"
                >
                  #{t}
                </span>
              ))}
            </p>
          ) : null}
        </div>
        <div className="ticket-stub px-5">
          <span className="text-[11px] text-mute">빅매치 지수</span>
          <span
            className={`font-display text-5xl leading-none ${STUB_NUM[p.big.level]}`}
          >
            {p.big.index}
          </span>
          <span className="mt-1 text-xs font-semibold">
            {p.big.emoji} {p.big.level}
          </span>
        </div>
      </div>

      {/* 지수 구성 */}
      <div>
        <p className="mb-2 text-sm">
          <b>
            {p.big.emoji} {BIG_LABEL[p.big.level]}
          </b>{" "}
          <span className="text-mute">{BIG_PICK[p.big.level]}</span>
        </p>
        <div className="h-2 overflow-hidden rounded-full bg-paper">
          <div
            className={`h-full ${barColor}`}
            style={{ width: `${p.big.index}%` }}
          />
        </div>
        <p className="mt-2 flex flex-wrap gap-1.5 text-xs">
          {p.big.factors.map((f) => (
            <span
              key={f.label}
              className="rounded-full border border-line bg-white px-2 py-0.5"
            >
              {f.label} <b>+{f.points}</b>
            </span>
          ))}
        </p>
      </div>

      {/* 예측 */}
      <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            k: "예상 관중",
            v: p.crowd
              ? `${p.crowd.min.toLocaleString()}~${p.crowd.max.toLocaleString()}명`
              : "-",
            n: p.crowd ? `좌석의 약 ${p.crowd.fill}%` : "",
          },
          {
            k: "추천 도착",
            v: `${hm(arrive)}까지`,
            n: `경기 ${p.arriveBefore}분 전`,
          },
          {
            k: "입장 러시",
            v: `${hm(p.entryRush.from)}~${hm(p.entryRush.to)}`,
            n: "역과 출입구가 가장 붐벼요",
          },
          {
            k: `퇴장 러시 (종료 ${hm(p.end)} 예상)`,
            v: `${hm(p.exitRush.from)}~${hm(p.exitRush.to)}`,
            n: "조금 기다렸다 나가면 덜 붐벼요",
          },
        ].map((x) => (
          <div key={x.k} className="rounded-lg bg-paper p-3">
            <dt className="text-xs text-mute">{x.k}</dt>
            <dd className="mt-1 font-display text-xl">{x.v}</dd>
            <dd className="text-xs text-mute">{x.n}</dd>
          </div>
        ))}
      </dl>

      {(crowdForecast || weatherAt) && (
        <p className="text-sm">
          📡 경기 시간대 서울시 실시간 예측:
          {crowdForecast && (
            <>
              {" "}
              주변 인구 <b>{crowdForecast.lvl}</b> (약{" "}
              {crowdForecast.mid.toLocaleString()}명, 관중 입장 전 기준)
            </>
          )}
          {weatherAt && (
            <>
              {crowdForecast ? "," : ""} {weatherAt.sky ?? ""}{" "}
              {weatherAt.temp ?? "-"}℃
              {!indoor &&
                weatherAt.rainChance !== null &&
                `, 강수확률 ${weatherAt.rainChance}%`}
            </>
          )}
        </p>
      )}

      {p.tips.length > 0 && (
        <ul className="space-y-1 text-sm">
          {p.tips.map((t) => (
            <li key={t}>💡 {t}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
