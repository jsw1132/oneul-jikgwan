// 메인: 오늘의 직관 — 오늘 경기별 "경기 시간 직관 컨디션" + 경기장 실시간 상태 + 다가오는 경기

import Link from "next/link";
import { Suspense } from "react";
import { after, connection } from "next/server";
import {
  BIG_LABEL,
  BIG_PICK,
  GameTicket,
  LEVEL_STYLE,
} from "@/components/GameBlocks";
import StadiumMap from "@/components/StadiumMap";
import FavPicker from "@/components/FavPicker";
import LiveBadge from "@/components/LiveBadge";
import TeamBadge from "@/components/TeamBadge";
import { GameConditionCard } from "@/components/TodayGames";
import { collectIfStale } from "@/lib/collect";
import { getCollectStats, getLatestSummary, type AreaLatest } from "@/lib/data";
import { gameCondition } from "@/lib/gamecond";
import { currentTime, gameLabel, upcomingGames } from "@/lib/games";
import { CONGEST_STYLE, GRADE_STYLE } from "@/lib/score";
import { STADIUMS } from "@/lib/stadiums";
import { getFav } from "@/lib/fav";
import { team } from "@/lib/teams";
import {
  buildView,
  seoulAirAverage,
  SPORT_COLOR,
  SPORT_EMOJI,
  SPORT_ORDER,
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

/** 종목별로 묶은 경기장 순위 */
function SportRanking({ views, now }: { views: StadiumView[]; now: number }) {
  return (
    <div className="grid gap-x-8 rounded-2xl border border-line bg-white px-4 py-2 md:grid-cols-2">
      {SPORT_ORDER.map((sp) => {
        const list = views
          .filter((v) => v.stadium.sport === sp)
          .sort((a, b) => b.cond.score - a.cond.score);
        if (!list.length) return null;
        const inSeason = upcomingGames({ now, limit: 50 }).some(
          (p) => STADIUMS.find((x) => x.id === p.game.stadiumId)?.sport === sp,
        );
        const c = SPORT_COLOR[sp];
        return (
          <div key={sp} className="py-1.5">
            <div
              className="flex items-center justify-between border-b-2 py-1.5"
              style={{ borderColor: c }}
            >
              <span className="font-bold" style={{ color: c }}>
                {SPORT_EMOJI[sp]} {sp}
              </span>
              <span
                className="text-xs font-semibold"
                style={{ color: inSeason ? c : "var(--color-mute)" }}
              >
                {inSeason ? "시즌 중" : "비시즌"}
              </span>
            </div>
            {list.map((v) => {
              const g = GRADE_STYLE[v.cond.grade];
              return (
                <Link
                  key={v.stadium.id}
                  href={`/stadium/${v.stadium.id}`}
                  className="flex items-center gap-3 rounded-lg px-1 py-2 hover:bg-paper"
                >
                  <span className="flex shrink-0 gap-0.5">
                    {v.stadium.teams.map((t) => (
                      <TeamBadge key={t} name={t} size="xs" />
                    ))}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">
                      {v.stadium.name}
                    </span>
                    <span className="block truncate text-xs text-mute">
                      {v.stadium.teams.map((t) => team(t).name).join(" · ")}
                    </span>
                  </span>
                  {v.congest && (
                    <span
                      className={`hidden rounded px-1.5 py-0.5 text-[11px] font-bold sm:inline ${CONGEST_STYLE[v.congest] ?? ""}`}
                    >
                      {v.congest}
                    </span>
                  )}
                  <span
                    className={`score-num w-10 text-right text-2xl ${v.hasData ? g.text : "text-mute"}`}
                  >
                    {v.hasData ? v.cond.score : "--"}
                  </span>
                </Link>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

async function Overview() {
  await connection();
  // 예약 수집이 밀렸으면 방문을 계기로 뒤에서 한 번 수집 (화면은 기다리지 않음)
  after(() => collectIfStale("visit").catch(() => null));
  let views: StadiumView[];
  let total = 0;
  let latest = new Map<string, AreaLatest>();
  let air: { pm10: number | null; pm25: number | null } = {
    pm10: null,
    pm25: null,
  };
  try {
    latest = await getLatestSummary(
      Array.from(new Set(STADIUMS.map((s) => s.area))),
    );
    air = seoulAirAverage([...latest.values()].map((l) => l.w));
    views = STADIUMS.map((s) => {
      const l = latest.get(s.area);
      return buildView(s, l?.p ?? null, l?.w ?? null, air);
    });
    total = (await getCollectStats()).reduce((a, r) => a + r.cnt, 0);
  } catch {
    views = STADIUMS.map((s) => buildView(s, null, null));
  }

  const now = currentTime();
  const fav = await getFav();
  const all = upcomingGames({ limit: 100, now, fav });
  const kday = (d: Date | number) =>
    new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
  const today = kday(now);
  // 오늘 경기(진행 중 포함), 없으면 가장 가까운 경기일
  const firstDay = all.length
    ? all.some((p) => kday(p.start) === today)
      ? today
      : kday(all[0].start)
    : null;
  const featured = firstDay
    ? all.filter((p) => kday(p.start) === firstDay)
    : [];
  const conds = featured.map((p) => {
    const st = STADIUMS.find((x) => x.id === p.game.stadiumId)!;
    const l = latest.get(st.area);
    return { p, gc: gameCondition(p, st, l?.p ?? null, l?.w ?? null, air) };
  });
  const isToday = firstDay === today;
  const dayLabel = isToday
    ? "오늘"
    : featured[0]
      ? gameLabel(featured[0].game).split(" ")[0]
      : "";
  const upcoming = all.filter((p) => !featured.includes(p)).slice(0, 4);

  const pins = views.map((v) => ({
    id: v.stadium.id,
    name: v.stadium.name.replace("종합운동장", "").replace("스카이돔", "돔"),
    lat: v.stadium.lat,
    lng: v.stadium.lng,
    color: v.hasData ? GRADE_STYLE[v.cond.grade].pin : "#9ca3af",
    label: v.hasData ? `${v.cond.score}` : "-",
    tooltip: (v.stadium.id === "jamsil-baseball" ? "bottom" : "top") as
      "bottom" | "top",
  }));

  return (
    <div className="space-y-12">
      <section aria-label="오늘의 직관">
        <h2 className="font-display text-3xl">
          {dayLabel} 경기, 직관 가기 어때?
        </h2>
        <p className="mt-1 text-sm text-mute">
          {isToday
            ? ""
            : "오늘은 서울 홈 경기가 없어서 가장 가까운 경기일을 보여줘요. "}
          서울 실시간 도시데이터의 <b className="text-ink">경기 시각 예보</b>
          (인구·날씨)와 지금 대기질로 계산했어요.
        </p>
        {conds.length ? (
          <div
            className={`mt-4 grid gap-4 ${conds.length > 1 ? "md:grid-cols-2" : ""}`}
          >
            {conds.map(({ p, gc }) => (
              <GameConditionCard key={p.game.id} p={p} gc={gc} now={now} />
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-2xl border border-line bg-white p-6 text-mute">
            등록된 다가오는 경기가 없어요.
          </p>
        )}
      </section>

      <FavSection fav={fav} all={all} now={now} />

      <section aria-label="경기장 실시간 상태">
        <h2 className="font-display text-2xl">경기장 실시간 상태</h2>
        <p className="mt-1 text-sm text-mute">
          경기가 없어도 지금 각 경기장 주변이 어떤지 보여줘요 (혼잡·날씨·대기질,
          15분마다 갱신)
        </p>
        <div className="mt-3">
          <SportRanking views={views} now={now} />
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl">다가오는 서울 경기</h2>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-white px-4 py-3 text-sm">
          <span>
            <b>🔥 빅매치 지수</b>
            <span className="text-mute">
              {" "}
              = 이 경기가 얼마나 뜨거운지 (0~100). 직관 컨디션(가기 좋은 정도)과
              따로 계산해요.
            </span>
          </span>
          <span className="flex flex-wrap gap-1.5 text-xs">
            {(["빅매치", "주목", "보통"] as const).map((l) => (
              <span
                key={l}
                className={`rounded-full px-2 py-0.5 font-semibold ${LEVEL_STYLE[l]}`}
                title={BIG_PICK[l]}
              >
                {l === "빅매치"
                  ? "70 이상"
                  : l === "주목"
                    ? "45~69"
                    : "44 이하"}{" "}
                {BIG_LABEL[l]}
              </span>
            ))}
          </span>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {upcoming.map((p) => (
            <GameTicket key={p.game.id} p={p} now={now} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl">경기장 지도</h2>
        <div className="mt-3 h-72 overflow-hidden rounded-2xl border border-line sm:h-80">
          <StadiumMap pins={pins} />
        </div>
        <p className="mt-2 text-xs text-mute">
          핀 숫자는 지금 컨디션 점수예요. 서울 실시간 도시데이터를 15분마다
          모아요, 누적 {total.toLocaleString()}건
        </p>
      </section>
    </div>
  );
}

async function FavSlot() {
  return <FavPicker current={await getFav()} />;
}

/** 내 팀 맞춤 추천: 내 팀 경기 + 내 팀 순위 경쟁 팀 경기 (내 팀 가점이 붙은 경기만) */
function FavSection({ fav, all, now }: { fav: string | null; all: ReturnType<typeof upcomingGames>; now: number }) {
  if (!fav) {
    return (
      <section className="rounded-2xl border border-dashed border-rose-300 bg-white px-5 py-4 text-sm">
        <b>❤️ 응원하는 팀이 있나요?</b>{" "}
        <span className="text-mute">
          위의 <b className="text-ink">내 팀 고르기</b>를 누르면 내 팀 경기와 순위 경쟁 경기에 가점을 줘서 나에게 맞는 경기를 먼저 추천해요.
        </span>
      </section>
    );
  }
  const mine = all
    .filter((p) => p.big.factors.some((f) => f.label.startsWith("❤️")))
    .sort((a, b) => b.big.index - a.big.index || a.start.getTime() - b.start.getTime())
    .slice(0, 4);
  const t = team(fav);
  return (
    <section aria-label="내 팀 맞춤 추천">
      <h2 className="flex items-center gap-2 font-display text-2xl">
        <TeamBadge name={fav} size="sm" /> {t.name} 팬 맞춤 추천
      </h2>
      <p className="mt-1 text-sm text-mute">
        빅매치 지수에 내 팀 가점을 더했어요: 내 팀 경기 +25 · 순위 맞대결 +10 · 내 팀 바로 위아래(2계단 안) 팀 경기 +8 (둘 다면 +12)
      </p>
      {mine.length ? (
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {mine.map((p) => (
            <div key={p.game.id}>
              <GameTicket p={p} now={now} />
              <p className="mt-1 px-1 text-xs text-rose-700">
                {p.big.factors
                  .filter((f) => f.label.startsWith("❤️"))
                  .map((f) => `${f.label} +${f.points}`)
                  .join(" · ")}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 rounded-2xl border border-line bg-white p-5 text-sm text-mute">
          지금 등록된 서울 경기 중엔 {t.name} 경기나 순위 경쟁 경기가 없어요 (비시즌이거나 서울 원정 일정이 없어요). 일정이 생기면 여기에 먼저 보여줄게요.
        </p>
      )}
    </section>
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
            서울 야구·축구·농구·배구, 우리 팀 홈구장 지금 가도 좋을까?
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 whitespace-nowrap sm:gap-3">
          <Suspense fallback={null}>
            <FavSlot />
          </Suspense>
          <Suspense fallback={null}>
            <LiveBadge />
          </Suspense>
          <Suspense fallback={null}>
            <Today />
          </Suspense>
          <Link href="/about" className="rounded-full border border-line bg-white px-3.5 py-1.5 text-sm font-semibold hover:border-ink">
            서비스 소개
          </Link>
          <Link
            href="/insights"
            className="rounded-full border border-seat px-3.5 py-1.5 text-sm font-semibold text-seat hover:bg-seat hover:text-white"
          >
            📊 인사이트
          </Link>
        </div>
      </header>
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}
      >
        <Overview />
      </Suspense>
    </main>
  );
}

async function Today() {
  await connection();
  return <p className="hidden text-sm font-semibold text-mute sm:block">{kstNow()}</p>;
}
