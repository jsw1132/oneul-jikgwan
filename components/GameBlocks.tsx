// 경기 일정 · 빅매치 지수 표시 블록 (서버 컴포넌트)

import Link from "next/link";
import { dday, gameLabel, hm, type GamePlan } from "@/lib/games";
import { STADIUMS } from "@/lib/stadiums";
import { SPORT_EMOJI } from "@/lib/view";

export const LEVEL_STYLE: Record<string, string> = {
  빅매치: "bg-rose-600 text-white",
  주목: "bg-amber-400 text-gray-900",
  보통: "bg-gray-200 text-gray-700",
};

export function BigBadge({ p, size = "sm" }: { p: GamePlan; size?: "sm" | "lg" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-bold ${LEVEL_STYLE[p.big.level]} ${
        size === "lg" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs"
      }`}
    >
      {p.big.emoji} {p.big.level} {p.big.index}
    </span>
  );
}

/** 메인 화면: 다가오는 경기 목록 */
export function UpcomingList({ plans, now }: { plans: GamePlan[]; now: number }) {
  if (!plans.length) return <p className="text-sm text-gray-500">등록된 다가오는 경기가 없어요.</p>;
  return (
    <ul className="divide-y divide-gray-100">
      {plans.map((p) => {
        const s = STADIUMS.find((x) => x.id === p.game.stadiumId)!;
        const d = dday(p, now);
        return (
          <li key={p.game.id}>
            <Link href={`/stadium/${s.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 hover:bg-gray-50">
              <span
                className={`w-14 shrink-0 rounded-md px-1.5 py-0.5 text-center text-xs font-bold ${
                  d === "오늘" || d === "경기 중" ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-700"
                }`}
              >
                {d}
              </span>
              <span className="w-32 shrink-0 text-sm text-gray-500">{gameLabel(p.game)}</span>
              <span className="min-w-0 flex-1 text-sm font-semibold">
                {SPORT_EMOJI[s.sport]} {p.game.home} <span className="text-gray-400">vs</span> {p.game.away}
                <span className="ml-2 text-xs font-normal text-gray-500">{s.name}</span>
                {p.game.away.includes("승자") && <span className="ml-2 text-xs font-normal text-amber-700">· 조건부</span>}
              </span>
              <BigBadge p={p} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** 상세 화면: 다음 경기 카드 (빅매치 지수 + 예측) */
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
  weatherAt: { temp: number | null; rainChance: number | null; sky: string | null } | null;
  indoor: boolean;
}) {
  const d = dday(p, now);
  const arrive = new Date(p.start.getTime() - p.arriveBefore * 60_000);
  return (
    <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-indigo-700">
            {d} · {gameLabel(p.game)} · {p.game.league}
          </p>
          <p className="mt-1 text-2xl font-extrabold">
            {p.game.home} <span className="text-gray-400">vs</span> {p.game.away}
          </p>
          {p.game.tags?.length ? (
            <p className="mt-1 flex flex-wrap gap-1">
              {p.game.tags.map((t) => (
                <span key={t} className="rounded bg-rose-100 px-1.5 py-0.5 text-xs font-semibold text-rose-700">
                  #{t}
                </span>
              ))}
            </p>
          ) : null}
        </div>
        <div className="text-center">
          <p className="text-xs text-gray-500">빅매치 지수</p>
          <p className="text-4xl font-extrabold leading-tight">{p.big.index}</p>
          <BigBadge p={p} />
        </div>
      </div>

      {/* 지수 구성 */}
      <div className="mt-3">
        <div className="h-2 overflow-hidden rounded-full bg-gray-200">
          <div
            className={`h-full ${p.big.level === "빅매치" ? "bg-rose-500" : p.big.level === "주목" ? "bg-amber-400" : "bg-gray-400"}`}
            style={{ width: `${p.big.index}%` }}
          />
        </div>
        <p className="mt-2 flex flex-wrap gap-1.5 text-xs">
          {p.big.factors.map((f) => (
            <span key={f.label} className="rounded-full border border-gray-200 bg-white px-2 py-0.5">
              {f.label} <b>+{f.points}</b>
            </span>
          ))}
        </p>
      </div>

      {/* 예측 */}
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-white p-3 shadow-sm">
          <p className="text-xs text-gray-500">예상 관중</p>
          <p className="mt-1 text-lg font-bold">
            {p.crowd ? `${p.crowd.min.toLocaleString()}~${p.crowd.max.toLocaleString()}명` : "-"}
          </p>
          {p.crowd && <p className="text-xs text-gray-500">좌석 약 {p.crowd.fill}% 예상</p>}
        </div>
        <div className="rounded-xl bg-white p-3 shadow-sm">
          <p className="text-xs text-gray-500">추천 도착</p>
          <p className="mt-1 text-lg font-bold">{hm(arrive)}까지</p>
          <p className="text-xs text-gray-500">경기 {p.arriveBefore}분 전</p>
        </div>
        <div className="rounded-xl bg-white p-3 shadow-sm">
          <p className="text-xs text-gray-500">입장 러시</p>
          <p className="mt-1 text-lg font-bold">
            {hm(p.entryRush.from)}~{hm(p.entryRush.to)}
          </p>
          <p className="text-xs text-gray-500">이때 역·출입구가 가장 붐벼요</p>
        </div>
        <div className="rounded-xl bg-white p-3 shadow-sm">
          <p className="text-xs text-gray-500">퇴장 러시 (예상 종료 {hm(p.end)})</p>
          <p className="mt-1 text-lg font-bold">
            {hm(p.exitRush.from)}~{hm(p.exitRush.to)}
          </p>
          <p className="text-xs text-gray-500">조금 기다렸다 나가면 덜 붐벼요</p>
        </div>
      </div>

      {(crowdForecast || weatherAt) && (
        <p className="mt-3 text-sm text-gray-700">
          📡 경기 시간대 서울시 실시간 예측:
          {crowdForecast && (
            <>
              {" "}
              주변 인구 <b>{crowdForecast.lvl}</b> (약 {crowdForecast.mid.toLocaleString()}명, 관중 입장 전 기준)
            </>
          )}
          {weatherAt && (
            <>
              {crowdForecast ? " ·" : ""} {weatherAt.sky ?? ""} {weatherAt.temp ?? "-"}℃
              {!indoor && weatherAt.rainChance !== null && ` · 강수확률 ${weatherAt.rainChance}%`}
            </>
          )}
        </p>
      )}

      {p.tips.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-gray-700">
          {p.tips.map((t) => (
            <li key={t}>💡 {t}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
