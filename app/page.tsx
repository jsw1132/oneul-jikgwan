// 메인: 오늘의 직관 — 전광판(지금 컨디션) + 입장권(다가오는 경기) + 지도 + 경기장

import Link from "next/link";
import { Suspense } from "react";
import { after, connection } from "next/server";
import { collectIfStale } from "@/lib/collect";
import { BigBadge, GameTicket } from "@/components/GameBlocks";
import StadiumMap from "@/components/StadiumMap";
import TeamBadge from "@/components/TeamBadge";
import { cheerBg, stripe, team } from "@/lib/teams";
import { getCollectStats, getLatestSummary } from "@/lib/data";
import {
  currentTime,
  dday,
  gameLabel,
  upcomingGames,
  type GamePlan,
} from "@/lib/games";
import { CONGEST_STYLE, GRADE_STYLE, pm10Level } from "@/lib/score";
import { STADIUMS } from "@/lib/stadiums";
import {
  buildView,
  seoulAirAverage,
  SPORT_EMOJI,
  type StadiumView,
} from "@/lib/view";

function kstNow() {
  return new Date().toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    weekday: "short",
  });
}

/** 점수 카드: 흰 바탕에 등급 색 숫자 */
function ScoreCard({ v, size = "lg" }: { v: StadiumView; size?: "lg" | "sm" }) {
  const g = GRADE_STYLE[v.cond.grade];
  return size === "lg" ? (
    <div className="rounded-2xl bg-white px-6 py-4 text-center text-ink shadow-[0_8px_30px_rgb(0_0_0/0.18)]">
      <p className="text-xs font-semibold text-mute">직관 컨디션</p>
      <p className={`score-num mt-1 text-7xl sm:text-8xl ${g.text}`}>
        {v.cond.score}
      </p>
      <p className="mt-1 font-bold">
        {g.emoji} {v.cond.grade}
      </p>
    </div>
  ) : (
    <div
      className="shrink-0 rounded-lg border-2 bg-white px-2.5 py-1.5 text-center"
      style={{ borderColor: g.pin }}
    >
      <p className={`score-num text-2xl ${g.text}`}>{v.cond.score}</p>
      <p className="text-[10px] font-semibold text-mute">{v.cond.grade}</p>
    </div>
  );
}

/** 응원석 배너(지금 가장 좋은 곳, 홈팀 색) + 경기장 순위표 */
function Hero({ sorted, total }: { sorted: StadiumView[]; total: number }) {
  const best = sorted.find((v) => v.hasData);
  return (
    <section
      className="grid gap-4 lg:grid-cols-[1.35fr_1fr]"
      aria-label="지금 직관 컨디션"
    >
      {best ? (
        <Link
          href={`/stadium/${best.stadium.id}`}
          className="cheer group relative flex flex-col justify-between gap-6 overflow-hidden rounded-2xl p-6 sm:flex-row sm:items-end sm:p-8"
          style={{ background: cheerBg(best.stadium.teams) }}
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold opacity-90">
              지금 가장 직관하기 좋은 곳
            </p>
            <p className="mt-2 font-display text-4xl leading-tight group-hover:underline sm:text-5xl">
              {best.stadium.name}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {best.stadium.teams.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 py-1 pl-1 pr-3 text-sm backdrop-blur"
                >
                  <TeamBadge name={t} size="sm" />
                  {t}
                </span>
              ))}
            </div>
            <p className="mt-4 text-sm opacity-95">
              혼잡 {best.congest ?? "-"}, 체감 {best.feel ?? "-"}℃, 미세먼지{" "}
              {pm10Level(best.pm10) ?? "측정 중"}
            </p>
          </div>
          <ScoreCard v={best} />
        </Link>
      ) : (
        <div className="rounded-2xl border border-line bg-white p-8 text-mute">
          데이터를 모으는 중이에요. 잠시 뒤 다시 확인하세요.
        </div>
      )}

      <div className="rounded-2xl border border-line bg-white p-2">
        <p className="px-3 pb-1 pt-2 text-sm font-semibold text-mute">
          경기장 순위
        </p>
        <ol>
          {sorted.map((v, i) => {
            const g = GRADE_STYLE[v.cond.grade];
            return (
              <li key={v.stadium.id}>
                <Link
                  href={`/stadium/${v.stadium.id}`}
                  className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-paper"
                >
                  <span className="w-4 text-right font-display text-mute">
                    {i + 1}
                  </span>
                  <span
                    className="h-6 w-1.5 shrink-0 rounded-full"
                    style={{ background: stripe(v.stadium.teams) }}
                    aria-hidden
                  />
                  <span className="flex-1 truncate font-semibold">
                    {v.stadium.name}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-xs font-bold ${CONGEST_STYLE[v.congest ?? ""] ?? ""}`}
                  >
                    {v.congest ?? ""}
                  </span>
                  <span
                    className={`score-num w-10 text-right text-2xl ${v.hasData ? g.text : "text-mute"}`}
                  >
                    {v.hasData ? v.cond.score : "--"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        <p className="px-3 pb-2 pt-1 text-[11px] text-mute">
          혼잡·날씨·대기질로 매긴 점수예요. 15분마다 갱신, 누적{" "}
          {total.toLocaleString()}건
        </p>
      </div>
    </section>
  );
}

function StadiumCard({
  v,
  next,
  now,
}: {
  v: StadiumView;
  next?: GamePlan;
  now: number;
}) {
  const s = v.stadium;
  return (
    <Link
      href={`/stadium/${s.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white transition-colors hover:border-ink"
    >
      <div
        className="h-2"
        style={{ background: stripe(s.teams) }}
        aria-hidden
      />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-mute">
              {SPORT_EMOJI[s.sport]} {s.sport}, {s.indoor ? "실내" : "야외"}
            </p>
            <h3 className="mt-1 font-display text-2xl leading-tight group-hover:underline">
              {s.name}
            </h3>
            <div className="mt-2 flex -space-x-1.5">
              {s.teams.map((t) => (
                <TeamBadge key={t} name={t} size="sm" />
              ))}
            </div>
          </div>
          {v.hasData && <ScoreCard v={v} size="sm" />}
        </div>

        {v.hasData ? (
          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span
              className={`rounded px-1.5 py-0.5 text-xs font-bold ${CONGEST_STYLE[v.congest ?? ""] ?? ""}`}
            >
              {v.congest ?? "-"}
            </span>
            <span>체감 {v.feel ?? "-"}℃</span>
            <span className="text-mute">
              미세먼지{" "}
              {v.pm10 === null && v.pm25 === null
                ? "측정 중"
                : `${pm10Level(v.pm10) ?? "-"}${v.airFallback ? "*" : ""}`}
            </span>
          </p>
        ) : (
          <p className="mt-4 text-sm text-mute">데이터 수집 대기 중</p>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 border-t border-dashed border-line pt-3 text-xs">
            {next ? (
              <>
                <span className="min-w-0 truncate">
                  <b className="mr-1">{dday(next, now)}</b>
                  vs{" "}
                  {next.game.home === team(s.teams[0]).name ||
                  next.game.home === team(s.teams[1] ?? "").name
                    ? next.game.away
                    : next.game.home}
                </span>
                <BigBadge p={next} />
              </>
            ) : (
              <span className="text-mute">비시즌, 예정된 홈 경기 없음</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

async function Overview() {
  await connection();
  // 예약 수집이 밀렸으면 방문을 계기로 뒤에서 한 번 수집 (화면은 기다리지 않음)
  after(() => collectIfStale("visit").catch(() => null));
  let views: StadiumView[];
  let total = 0;
  try {
    const latest = await getLatestSummary(
      Array.from(new Set(STADIUMS.map((s) => s.area))),
    );
    const air = seoulAirAverage([...latest.values()].map((l) => l.w));
    views = STADIUMS.map((s) => {
      const l = latest.get(s.area);
      return buildView(s, l?.p ?? null, l?.w ?? null, air);
    });
    total = (await getCollectStats()).reduce((a, r) => a + r.cnt, 0);
  } catch {
    views = STADIUMS.map((s) => buildView(s, null, null));
  }
  const sorted = [...views].sort((a, b) => b.cond.score - a.cond.score);
  const now = currentTime();
  const upcoming = upcomingGames({ limit: 6, now });
  const shown = upcoming.slice(0, 4);
  const nextOf = (id: string) =>
    upcoming.find((p) => p.game.stadiumId === id) ??
    upcomingGames({ stadiumId: id, limit: 1, now })[0];
  const todays = upcoming.filter((p) =>
    ["오늘", "경기 중"].includes(dday(p, now)),
  );

  const pins = views.map((v) => ({
    id: v.stadium.id,
    name: v.stadium.name.replace("종합운동장", "").replace("스카이돔", "돔"),
    lat: v.stadium.lat,
    lng: v.stadium.lng,
    color: v.hasData ? GRADE_STYLE[v.cond.grade].pin : "#9ca3af",
    label: v.hasData ? `${v.cond.score}` : "-",
    // 잠실야구장과 잠실학생체육관이 붙어 있어 라벨 방향을 나눈다
    tooltip: (v.stadium.id === "jamsil-baseball" ? "bottom" : "top") as
      "bottom" | "top",
  }));

  return (
    <div className="space-y-10">
      <Hero sorted={sorted} total={total} />

      {todays.length > 0 && (
        <section className="rounded-xl border-2 border-flag/30 bg-white p-4">
          <p className="font-display text-xl text-flag">🎟️ 오늘 서울 경기</p>
          {todays.map((p) => (
            <p key={p.game.id} className="mt-1 text-sm">
              {gameLabel(p.game)} {p.game.home} vs {p.game.away}{" "}
              <BigBadge p={p} />
            </p>
          ))}
        </section>
      )}

      <section>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-display text-2xl">다가오는 서울 경기</h2>
          <p className="text-xs text-mute">
            빅매치 지수: 요일, 라이벌전, 순위, 특별 매치로 계산
          </p>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {shown.map((p) => (
            <GameTicket key={p.game.id} p={p} now={now} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl">경기장별 지금 상태</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((v) => (
            <StadiumCard
              key={v.stadium.id}
              v={v}
              next={nextOf(v.stadium.id)}
              now={now}
            />
          ))}
        </div>
      </section>
      <section>
        <h2 className="font-display text-2xl">경기장 지도</h2>
        <div className="mt-4 h-80 overflow-hidden rounded-xl border border-line sm:h-96">
          <StadiumMap pins={pins} />
        </div>
        <p className="mt-2 text-xs text-mute">
          핀 숫자는 직관 컨디션 점수예요. 핀을 누르면 경기장 상세로 이동해요.
        </p>
      </section>
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">
            오늘의 직관
          </h1>
          <p className="mt-1 text-mute">
            서울 야구·축구·농구·배구 경기장, 지금 가도 좋을까?
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Suspense fallback={null}>
            <Today />
          </Suspense>
          <Link
            href="/insights"
            className="rounded-full border border-seat px-3.5 py-1.5 text-sm font-semibold text-seat hover:bg-seat hover:text-white"
          >
            📊 인사이트
          </Link>
        </div>
      </header>
      <Suspense
        fallback={<div className="h-80 animate-pulse rounded-2xl bg-white" />}
      >
        <Overview />
      </Suspense>
    </main>
  );
}

async function Today() {
  await connection();
  return <p className="text-sm font-semibold text-mute">{kstNow()}</p>;
}
