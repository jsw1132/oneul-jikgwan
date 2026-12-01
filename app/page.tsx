// 메인: 오늘의 직관 - 지도 + 경기장 카드

import Link from "next/link";
import { Suspense } from "react";
import { after, connection } from "next/server";
import { collectIfStale } from "@/lib/collect";
import { BigBadge, UpcomingList } from "@/components/GameBlocks";
import StadiumMap from "@/components/StadiumMap";
import { currentTime, dday, gameLabel, upcomingGames, type GamePlan } from "@/lib/games";
import { getCollectStats, getLatestSummary } from "@/lib/data";
import { CONGEST_STYLE, GRADE_STYLE, pm10Level, pm25Level } from "@/lib/score";
import { STADIUMS } from "@/lib/stadiums";
import { buildView, seoulAirAverage, SPORT_EMOJI, type StadiumView } from "@/lib/view";

function kstNow() {
  return new Date().toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    weekday: "short",
  });
}

function StadiumCard({ v, next, now }: { v: StadiumView; next?: GamePlan; now: number }) {
  const s = v.stadium;
  const g = GRADE_STYLE[v.cond.grade];
  return (
    <Link
      href={`/stadium/${s.id}`}
      className="group block rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500">
            {SPORT_EMOJI[s.sport]} {s.sport} · {s.indoor ? "실내" : "야외"}
          </p>
          <h3 className="mt-0.5 text-lg font-bold group-hover:underline">{s.name}</h3>
          <p className="text-xs text-gray-500">{s.teams.join(" · ")}</p>
        </div>
        {v.hasData && (
          <div className={`shrink-0 rounded-xl px-3 py-2 text-center text-white ${g.bg}`}>
            <p className="text-2xl font-extrabold leading-none">{v.cond.score}</p>
            <p className="mt-1 text-xs font-semibold">
              {g.emoji} {v.cond.grade}
            </p>
          </div>
        )}
      </div>

      {v.hasData ? (
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
          <div className="rounded-lg bg-gray-50 p-2">
            <dt className="text-xs text-gray-500">혼잡도</dt>
            <dd className="mt-1">
              <span className={`rounded px-1.5 py-0.5 text-xs font-bold ${CONGEST_STYLE[v.congest ?? ""] ?? ""}`}>
                {v.congest ?? "-"}
              </span>
            </dd>
          </div>
          <div className="rounded-lg bg-gray-50 p-2">
            <dt className="text-xs text-gray-500">체감온도</dt>
            <dd className="mt-1 font-semibold">{v.feel ?? "-"}℃</dd>
          </div>
          <div className="rounded-lg bg-gray-50 p-2">
            <dt className="text-xs text-gray-500">미세 / 초미세</dt>
            <dd className="mt-1 text-xs font-semibold">
              {v.pm10 === null && v.pm25 === null ? "측정 중" : `${pm10Level(v.pm10) ?? "-"} / ${pm25Level(v.pm25) ?? "-"}${v.airFallback ? "*" : ""}`}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="mt-4 text-sm text-gray-400">데이터 수집 대기 중</p>
      )}

      <p className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs text-gray-600">
        {next ? (
          <>
            <span>
              📅 {dday(next, now)} · {gameLabel(next.game)} {next.game.home} vs {next.game.away}
            </span>
            <BigBadge p={next} />
          </>
        ) : (
          <span className="text-gray-400">📅 예정된 홈 경기 없음 (비시즌)</span>
        )}
      </p>

      {v.rain && (
        <p className="mt-3 text-xs text-gray-600">
          ☂️ 저녁({v.rain.from}~{v.rain.to}시) 우천 위험 <b>{v.rain.level}</b> · 최대 강수확률 {v.rain.max}%
        </p>
      )}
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
    const latest = await getLatestSummary(Array.from(new Set(STADIUMS.map((s) => s.area))));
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
  const nextOf = (id: string) => upcoming.find((p) => p.game.stadiumId === id) ?? upcomingGames({ stadiumId: id, limit: 1, now })[0];
  const todays = upcoming.filter((p) => ["오늘", "경기 중"].includes(dday(p, now)));
  const best = sorted.find((v) => v.hasData);

  const pins = views.map((v) => ({
    id: v.stadium.id,
    name: v.stadium.name.replace("종합운동장", "").replace("스카이돔", "돔"),
    lat: v.stadium.lat,
    lng: v.stadium.lng,
    color: v.hasData ? GRADE_STYLE[v.cond.grade].pin : "#9ca3af",
    label: v.hasData ? `${v.cond.score}` : "-",
    // 잠실야구장과 잠실학생체육관이 붙어 있어 라벨 방향을 나눈다
    tooltip: (v.stadium.id === "jamsil-baseball" ? "bottom" : "top") as "bottom" | "top",
  }));

  return (
    <>
      {best && (
        <section className="rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-500 p-5 text-white shadow">
          <p className="text-sm opacity-90">지금 가장 직관하기 좋은 곳</p>
          <p className="mt-1 text-2xl font-extrabold">
            {SPORT_EMOJI[best.stadium.sport]} {best.stadium.name} · {best.cond.score}점{" "}
            {GRADE_STYLE[best.cond.grade].emoji}
          </p>
          <p className="mt-1 text-sm opacity-90">
            {best.cond.parts.map((p) => `${p.label} ${p.note}`).join(" · ")}
          </p>
        </section>
      )}

      {todays.length > 0 && (
        <section className="mt-4 rounded-2xl border-2 border-rose-200 bg-rose-50 p-4">
          <p className="text-sm font-bold text-rose-700">🎟️ 오늘 서울 경기</p>
          {todays.map((p) => (
            <p key={p.game.id} className="mt-1 text-sm">
              {gameLabel(p.game)} · {p.game.home} vs {p.game.away} <BigBadge p={p} />
            </p>
          ))}
        </section>
      )}

      <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-end justify-between">
          <h2 className="text-lg font-bold">📅 다가오는 서울 경기</h2>
          <p className="text-xs text-gray-500">🔥 빅매치 지수 = 요일·라이벌·순위·특별 매치로 계산</p>
        </div>
        <div className="mt-2">
          <UpcomingList plans={upcoming} now={now} />
        </div>
      </section>

      <section className="mt-6 h-80 overflow-hidden rounded-2xl border border-gray-200 sm:h-96">
        <StadiumMap pins={pins} />
      </section>
      <p className="mt-2 text-xs text-gray-500">핀 숫자 = 직관 컨디션 점수 · 핀을 누르면 상세 페이지로 이동해요</p>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((v) => (
          <StadiumCard key={v.stadium.id} v={v} next={nextOf(v.stadium.id)} now={now} />
        ))}
      </section>

      <p className="mt-6 text-xs text-gray-400">
        서울 실시간 도시데이터를 15분마다 수집해요 · 지금까지 {total.toLocaleString()}건 저장
      </p>
    </>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">⚾⚽🏀🏐 오늘의 직관</h1>
          <p className="mt-1 text-gray-600">
            서울 실시간 도시데이터로 보는 경기장 직관 컨디션
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/insights" className="rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100">
            📊 인사이트
          </Link>
          <Suspense fallback={null}>
            <Today />
          </Suspense>
        </div>
      </header>
      <div className="mt-6">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-gray-100" />}>
          <Overview />
        </Suspense>
      </div>
    </main>
  );
}

async function Today() {
  await connection();
  return <p className="text-sm font-semibold text-gray-500">{kstNow()}</p>;
}
