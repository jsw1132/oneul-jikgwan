// 메인: 오늘의 직관 — 1위 경기장 카드 + 종목별 경기장 순위 + 다가오는 경기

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
import TeamBadge from "@/components/TeamBadge";
import { collectIfStale } from "@/lib/collect";
import { getCollectStats, getLatestSummary } from "@/lib/data";
import { currentTime, upcomingGames, type GamePlan } from "@/lib/games";
import { CONGEST_STYLE, GRADE_STYLE } from "@/lib/score";
import { STADIUMS } from "@/lib/stadiums";
import { bandBg, team } from "@/lib/teams";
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

/** 지금 가장 직관하기 좋은 곳 (팀 색 띠 + 흰 점수 영역) */
function BestCard({
  v,
  next,
  now,
}: {
  v: StadiumView;
  next?: GamePlan;
  now: number;
}) {
  const s = v.stadium;
  const g = GRADE_STYLE[v.cond.grade];
  return (
    <Link
      href={`/stadium/${s.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white"
    >
      <div
        className="flex items-center justify-between gap-4 px-6 py-5 text-white"
        style={{ background: bandBg(s.teams) }}
      >
        <div className="min-w-0">
          <p className="text-sm font-semibold opacity-90">
            지금 가장 직관하기 좋은 곳
          </p>
          <p className="mt-1 font-display text-4xl leading-tight group-hover:underline">
            {s.name}
          </p>
          <p className="mt-2 font-semibold">
            {SPORT_EMOJI[s.sport]}{" "}
            {s.teams.map((t) => team(t).name).join(" · ")} 홈
          </p>
        </div>
        <div className="flex shrink-0 -space-x-1.5 sm:hidden">
          {s.teams.map((t) => (
            <TeamBadge key={t} name={t} size="sm" />
          ))}
        </div>
        <div className="hidden shrink-0 -space-x-3 sm:flex">
          {s.teams.map((t) => (
            <TeamBadge
              key={t}
              name={t}
              size={s.teams.length > 1 ? "lg" : "xl"}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="flex items-end gap-3">
          <span className={`score-num text-8xl ${g.text}`}>{v.cond.score}</span>
          <span className="pb-3 text-lg font-bold">
            {g.emoji} {v.cond.grade}
          </span>
        </div>
        <dl className="grid grid-cols-3 gap-2">
          {v.cond.parts.map((pt) => (
            <div key={pt.label} className="rounded-xl bg-paper px-3 py-2.5">
              <dt className="text-xs text-mute">
                {pt.label.replace(" (실내)", "")}
              </dt>
              <dd className="font-display text-2xl">{pt.score ?? "-"}</dd>
              <dd className="truncate text-xs text-mute">
                {pt.note.split(" · ")[0]}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-auto">
          <p className="mb-2 text-xs font-semibold text-mute">다음 홈 경기</p>
          {next ? (
            <GameTicket p={next} now={now} href={false} />
          ) : (
            <p className="rounded-xl bg-paper px-4 py-3 text-sm text-mute">
              비시즌이라 예정된 홈 경기가 없어요
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}

/** 종목별로 묶은 경기장 순위 */
function SportRanking({ views, now }: { views: StadiumView[]; now: number }) {
  return (
    <div className="rounded-2xl border border-line bg-white px-4 py-2">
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
  const best = sorted.find((v) => v.hasData);
  const now = currentTime();
  const upcoming = upcomingGames({ limit: 4, now });
  const nextOf = (id: string) =>
    upcomingGames({ stadiumId: id, limit: 1, now })[0];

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
    <div className="space-y-10">
      <section
        className="grid gap-4 lg:grid-cols-[1.25fr_1fr]"
        aria-label="지금 직관 컨디션"
      >
        {best ? (
          <BestCard v={best} next={nextOf(best.stadium.id)} now={now} />
        ) : (
          <div className="rounded-2xl border border-line bg-white p-8 text-mute">
            데이터를 모으는 중이에요. 잠시 뒤 다시 확인하세요.
          </div>
        )}
        <SportRanking views={views} now={now} />
      </section>

      <section>
        <h2 className="font-display text-2xl">다가오는 서울 경기</h2>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-white px-4 py-3 text-sm">
          <span>
            <b>🔥 빅매치 지수</b>
            <span className="text-mute">
              {" "}
              = 이 경기가 얼마나 뜨거운지 (0~100). 위의 직관 컨디션(지금 가기
              좋은 정도)과 달라요.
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
          <span className="w-full text-xs text-mute">
            요일·공휴일, 라이벌전, 순위 맞대결, 플레이오프 같은 특별 매치를
            더해서 계산해요. 높을수록 붐비고 예매가 빨리 끝나요.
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
          핀 숫자는 직관 컨디션 점수(혼잡·날씨·대기질). 서울 실시간 도시데이터를
          15분마다 모아요, 누적 {total.toLocaleString()}건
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
            서울 야구·축구·농구·배구, 우리 팀 홈구장 지금 가도 좋을까?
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
        fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}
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
