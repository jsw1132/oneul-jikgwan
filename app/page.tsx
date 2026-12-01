// 메인: 오늘의 직관 — 전광판(지금 컨디션) + 입장권(다가오는 경기) + 지도 + 경기장

import Link from "next/link";
import { Suspense } from "react";
import { after, connection } from "next/server";
import { collectIfStale } from "@/lib/collect";
import { BigBadge, GameTicket } from "@/components/GameBlocks";
import StadiumMap from "@/components/StadiumMap";
import TeamBadge from "@/components/TeamBadge";
import { stripe, team } from "@/lib/teams";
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

const GRADE_LED: Record<string, string> = {
  최고: "led-green",
  좋음: "",
  보통: "",
  비추: "led-red",
};

/** 전광판: 지금 가장 좋은 곳 + 6개 경기장 순위표 */
function Scoreboard({
  sorted,
  total,
}: {
  sorted: StadiumView[];
  total: number;
}) {
  const best = sorted.find((v) => v.hasData);
  return (
    <section
      className="scoreboard overflow-hidden rounded-xl"
      aria-label="지금 직관 컨디션 전광판"
    >
      <div className="grid md:grid-cols-[1.1fr_1fr]">
        <div className="border-b border-white/10 p-6 md:border-b-0 md:border-r">
          <p className="text-sm text-white/60">지금 가장 직관하기 좋은 곳</p>
          {best ? (
            <Link
              href={`/stadium/${best.stadium.id}`}
              className="group mt-2 block"
            >
              <p className="font-display text-3xl text-white group-hover:underline sm:text-4xl">
                {SPORT_EMOJI[best.stadium.sport]} {best.stadium.name}
              </p>
              <div className="mt-3 flex items-end gap-4">
                <span
                  className={`led text-7xl leading-none sm:text-8xl ${GRADE_LED[best.cond.grade]}`}
                >
                  {best.cond.score}
                </span>
                <span className="pb-2 text-lg font-bold text-white">
                  {GRADE_STYLE[best.cond.grade].emoji} {best.cond.grade}
                </span>
              </div>
              <p className="mt-3 text-sm text-white/70">
                혼잡 {best.congest ?? "-"}, 체감 {best.feel ?? "-"}℃, 미세먼지{" "}
                {pm10Level(best.pm10) ?? "측정 중"}
              </p>
            </Link>
          ) : (
            <p className="mt-2 text-white/70">
              데이터를 모으는 중이에요. 잠시 뒤 다시 확인하세요.
            </p>
          )}
        </div>
        <ol className="divide-y divide-white/10 px-2 py-2">
          {sorted.map((v, i) => (
            <li key={v.stadium.id}>
              <Link
                href={`/stadium/${v.stadium.id}`}
                className="flex items-center gap-3 rounded px-3 py-2.5 hover:bg-white/5"
              >
                <span className="w-5 text-right font-display text-white/40">
                  {i + 1}
                </span>
                <span className="flex-1 truncate text-white">
                  {SPORT_EMOJI[v.stadium.sport]} {v.stadium.name}
                </span>
                <span className="text-xs text-white/50">{v.congest ?? ""}</span>
                <span
                  className={`led w-12 text-right text-2xl ${v.hasData ? GRADE_LED[v.cond.grade] : ""}`}
                >
                  {v.hasData ? v.cond.score : "--"}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
      <p className="border-t border-white/10 px-6 py-2 text-xs text-white/45">
        직관 컨디션 = 혼잡·날씨·대기질 점수 · 서울 실시간 도시데이터 15분마다
        수집 · 누적 {total.toLocaleString()}건
      </p>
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
          {v.hasData && (
            <div className="scoreboard shrink-0 rounded-lg px-3 py-2 text-center">
              <p
                className={`led text-3xl leading-none ${GRADE_LED[v.cond.grade]}`}
              >
                {v.cond.score}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-white/80">
                {v.cond.grade}
              </p>
            </div>
          )}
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
      <Scoreboard sorted={sorted} total={total} />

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
        fallback={<div className="scoreboard h-80 animate-pulse rounded-xl" />}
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
