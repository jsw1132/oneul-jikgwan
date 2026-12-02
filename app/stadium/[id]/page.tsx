// 경기장 상세: 컨디션 / 혼잡 / 언제 갈까 / 날씨 / 준비물

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { after, connection } from "next/server";
import { collectIfStale } from "@/lib/collect";
import CongestAlert from "@/components/CongestAlert";
import Tabs from "@/components/Tabs";
import TeamBadge from "@/components/TeamBadge";
import { bandBg } from "@/lib/teams";
import { getFav } from "@/lib/fav";
import TeamChannels from "@/components/TeamChannels";
import { gameCondition } from "@/lib/gamecond";
import CrowdChart, { type CrowdPoint } from "@/components/CrowdChart";
import TransportMap from "@/components/TransportMap";
import { getLiveCity } from "@/lib/live";
import {
  bikes as parseBikes,
  LINE_COLOR,
  parkings as parseParkings,
  recommendModes,
  roads as parseRoads,
  roadSummary,
  stations as parseStations,
  subwayFlow,
  walkMin,
} from "@/lib/transport";
import { NextGameCard, UpcomingList } from "@/components/GameBlocks";
import {
  currentTime,
  dday,
  GAMES,
  gameLabel,
  hm,
  planGame,
  upcomingGames,
} from "@/lib/games";
import { exitAdvice, surge } from "@/lib/exit";
import {
  bikeReturns,
  categoryEmoji,
  CMRCL_STYLE,
  commerce,
  foodAdvice,
  STADIUM_TIPS,
} from "@/lib/venue";
import {
  changeOverHour,
  getGameDayStats,
  getHistory,
  getLatestFull,
  getLatestSummary,
  getUsualProfile,
} from "@/lib/data";
import {
  checklist,
  CONGEST_STYLE,
  GRADE_STYLE,
  pm10Level,
  pm25Level,
} from "@/lib/score";
import { kst, num } from "@/lib/seoul";
import { STADIUMS } from "@/lib/stadiums";
import { buildView, seoulAirAverage, SPORT_EMOJI } from "@/lib/view";

const kstHour = (d: Date) =>
  Number(
    d.toLocaleString("en-US", {
      timeZone: "Asia/Seoul",
      hour: "2-digit",
      hour12: false,
    }),
  ) % 24;

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-white p-5 sm:p-6">
      <h2 className="font-display text-2xl">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Bar({
  label,
  value,
  color = "bg-turf",
}: {
  label: string;
  value: number | null;
  color?: string;
}) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-14 shrink-0 text-gray-600">{label}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-100">
        <div
          className={`h-full ${color}`}
          style={{ width: `${Math.min(100, value ?? 0)}%` }}
        />
      </div>
      <span className="w-10 text-right font-semibold">{value ?? "-"}%</span>
    </div>
  );
}

async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  // ?tab=game 처럼 서버가 알 수 있는 주소로 탭을 정하면, 첫 화면부터 그 탭이 보인다 (깜빡임 없음)
  const tabParam = (await searchParams).tab;
  const initialTab = typeof tabParam === "string" ? tabParam : undefined;
  await connection();
  after(() => collectIfStale("visit").catch(() => null));
  const s = STADIUMS.find((x) => x.id === id);
  if (!s) notFound();

  const full = await getLatestFull(s.area).catch(() => null);
  const c = full?.data ?? null;
  const p = c?.LIVE_PPLTN_STTS?.[0] ?? null;
  const w = c?.WEATHER_STTS?.[0] ?? null;
  const others = await getLatestSummary(
    Array.from(new Set(STADIUMS.map((x) => x.area))),
  ).catch(() => null);
  const airAvg = others
    ? seoulAirAverage([...others.values()].map((l) => l.w))
    : { pm10: null, pm25: null };
  const v = buildView(s, p, w, others ? airAvg : undefined);
  const g = GRADE_STYLE[v.cond.grade];

  const [history, usual] = await Promise.all([
    getHistory(s.area, 12).catch(() => []),
    getUsualProfile(s.area).catch(
      () => new Map<number, { avg: number; days: number }>(),
    ),
  ]);
  // 가는 길: 열차 도착은 실시간 호출(1분 캐시), 나머지는 저장값 + 주변 구역
  const [live, ...nearbyFull] = await Promise.all([
    // 서울 API가 늦으면(1.5초) 기다리지 않고 15분 전 저장값으로 화면을 먼저 보여준다
    Promise.race([getLiveCity(s.area), new Promise<null>((r) => setTimeout(() => r(null), 1500))]),
    ...s.nearbyAreas.map((a) => getLatestFull(a).catch(() => null)),
  ]);
  const transportCity = live ?? c;
  const nearbyCities = nearbyFull.map((n) => n?.data ?? null);
  const st = parseStations(transportCity, s.lat, s.lng);
  const flow = subwayFlow(transportCity);
  const rs = parseRoads([c, ...nearbyCities], s.lat, s.lng);
  const roadList = roadSummary(rs);
  const parkList = parseParkings([c, ...nearbyCities], s.lat, s.lng);
  const bikeList = parseBikes([c, ...nearbyCities], s.lat, s.lng);
  const roadAvg = c?.ROAD_TRAFFIC_STTS?.AVG_ROAD_DATA ?? null;
  const modes = recommendModes({
    roadIdx: roadAvg?.ROAD_TRAFFIC_IDX ?? null,
    roadSpd: num(roadAvg?.ROAD_TRAFFIC_SPD),
    stations: st,
    parkings: parkList,
    bikes: bikeList,
    raining: Boolean(v.precipNow && v.precipNow !== "없음"),
    feel: v.feel,
    congest: v.congest,
  });
  const nearbyCongest = s.nearbyAreas
    .map((a, i) => ({
      area: a,
      lvl: nearbyCities[i]?.LIVE_PPLTN_STTS?.[0]?.AREA_CONGEST_LVL as
        string | undefined,
    }))
    .filter((x) => x.lvl);
  const liveTime = live?.LIVE_PPLTN_STTS?.[0]?.PPLTN_TIME ?? null;
  const mapData = {
    center: [s.lat, s.lng] as [number, number],
    stadium: s.name,
    // 같은 이름의 역(환승역)은 지도에서 하나로 묶는다
    stations: [...new Map(st.map((x) => [x.name, x])).values()].map((x) => ({
      name: x.name,
      line: st
        .filter((y) => y.name === x.name)
        .map((y) => y.line)
        .join("·"),
      lat: x.lat,
      lng: x.lng,
      color: LINE_COLOR[x.line] ?? "#475569",
    })),
    parkings: parkList.slice(0, 20).map((p) => ({
      name: p.name,
      lat: p.lat,
      lng: p.lng,
      live: p.live,
      label:
        p.available !== null
          ? `남은 자리 ${p.available}면`
          : p.capacity
            ? `총 ${p.capacity}면`
            : "정보 없음",
    })),
    bikes: bikeList
      .slice(0, 20)
      .map((b) => ({ name: b.name, lat: b.lat, lng: b.lng, bikes: b.bikes })),
    roads: rs.map((r) => ({ name: r.name, idx: r.idx, path: r.path })),
  };
  const change = changeOverHour(history);
  // 기준 시각 = 마지막 수집 시각
  const now = full ? new Date(full.collected_at).getTime() : 0;
  const nowMid =
    v.ppltnMin !== null && v.ppltnMax !== null
      ? Math.round((v.ppltnMin + v.ppltnMax) / 2)
      : null;
  const usualNow = now ? usual.get(kstHour(new Date(now))) : undefined;
  const ratio =
    usualNow && nowMid ? Math.round((nowMid / usualNow.avg) * 10) / 10 : null;

  // 혼잡 곡선 데이터: 지난 24시간 실측 + 앞으로 12시간 예측 + 평소
  const fcst: { t: Date; mid: number; lvl: string }[] = Array.isArray(
    p?.FCST_PPLTN,
  )
    ? p.FCST_PPLTN.map((f: Record<string, string>) => ({
        t: kst(f.FCST_TIME)!,
        mid: Math.round(
          ((num(f.FCST_PPLTN_MIN) ?? 0) + (num(f.FCST_PPLTN_MAX) ?? 0)) / 2,
        ),
        lvl: f.FCST_CONGEST_LVL,
      })).filter((f: { t: Date | null }) => f.t)
    : [];
  const points: CrowdPoint[] = [
    ...history.map((h) => ({ ts: h.t.getTime(), actual: h.mid })),
    ...(history.length && nowMid !== null
      ? []
      : nowMid !== null
        ? [{ ts: now, actual: nowMid }]
        : []),
    ...fcst.map((f) => ({ ts: f.t.getTime(), forecast: f.mid })),
  ]
    .sort((a, b) => a.ts - b.ts)
    .map((pt) => ({
      ...pt,
      usual: usual.get(kstHour(new Date(pt.ts)))?.avg ?? null,
    }));
  // 실측 마지막 점과 예측선을 이어준다
  const lastActual = [...points].reverse().find((x) => x.actual != null);
  if (lastActual) lastActual.forecast = lastActual.actual;

  const hh = (d: Date) => `${kstHour(d)}시`;

  // 경기 일정 · 빅매치 지수
  const t0 = currentTime();
  const fav = await getFav();
  const plans = upcomingGames({ stadiumId: s.id, limit: 8, now: t0, fav });
  const next = plans[0] ?? null;
  const near = (t: Date, at: Date) =>
    Math.abs(t.getTime() - at.getTime()) <= 30 * 60_000;
  const crowdAt = next ? fcst.find((f) => near(f.t, next.start)) : undefined;
  const weatherAt = next
    ? v.fc.find((f) => near(f.time, next.start))
    : undefined;
  const neighbors = STADIUMS.filter((x) => x.area === s.area && x.id !== s.id)
    .map((x) => ({
      s: x,
      p: upcomingGames({ stadiumId: x.id, limit: 1, now: t0, fav })[0],
    }))
    .filter((x) => x.p);
  const gameStats = await getGameDayStats(s.id).catch(() => []);
  // 다음 경기 시각 예보로 계산한 직관 컨디션
  const gcNext = next ? gameCondition(next, s, p, w, airAvg) : null;

  // 경기 반영 예측: 서울시 AI 예측은 경기 일정을 모르므로, 같은 구역 경기의 예상 관중을 시간대별로 더한다
  // 입장 90분 전부터 서서히 늘고, 경기 중 최대, 종료 후 40분 동안 빠진다
  const areaGames = STADIUMS.filter((x) => x.area === s.area).flatMap((x) =>
    upcomingGames({ stadiumId: x.id, limit: 3, now: t0, fav }),
  );
  const bump = (ts: number) =>
    areaGames.reduce((sum, g) => {
      if (!g.crowd) return sum;
      const fans = (g.crowd.min + g.crowd.max) / 2;
      const a = g.start.getTime() - 90 * 60_000;
      const b = g.start.getTime();
      const c = g.end.getTime();
      const d = c + 40 * 60_000;
      const k =
        ts < a || ts > d
          ? 0
          : ts < b
            ? (ts - a) / (b - a)
            : ts <= c
              ? 1
              : 1 - (ts - c) / (d - c);
      return sum + fans * k;
    }, 0);
  const adjFcst = fcst.map((f) => ({
    ...f,
    adj: Math.round(f.mid + bump(f.t.getTime())),
  }));
  const hasGameAdj = adjFcst.some((f) => f.adj > f.mid);
  if (hasGameAdj) {
    for (const pt of points) {
      if (pt.forecast != null && pt !== lastActual)
        pt.game = Math.round(pt.forecast + bump(pt.ts));
    }
    if (lastActual) lastActual.game = lastActual.actual;
  }
  // 새벽(0~7시)은 추천 대상에서 뺀다. 경기가 있으면 경기 반영 값으로 고른다
  const awake = adjFcst.filter((f) => kstHour(f.t) >= 8);
  const quietest = awake.length
    ? awake.reduce((a, b) => (b.adj < a.adj ? b : a))
    : null;
  const busiest = awake.length
    ? awake.reduce((a, b) => (b.adj > a.adj ? b : a))
    : null;

  // 먹거리 · 상권 (경기장 구역 + 주변 구역)
  const cmMain = commerce(transportCity);
  const cmNearby = s.nearbyAreas
    .map((a, i) => ({ area: a, cm: commerce(nearbyCities[i]) }))
    .filter(
      (x): x is { area: string; cm: NonNullable<typeof x.cm> } => x.cm !== null,
    );
  const todayPlan =
    GAMES.filter((gm) => gm.stadiumId === s.id)
      .map((gm) => planGame(gm, fav))
      .find(
        (pl) =>
          pl.start.getTime() - 6 * 3600_000 < t0 &&
          pl.exitRush.to.getTime() + 30 * 60_000 > t0,
      ) ?? null;
  // 경기장 구역에 상권 데이터가 없으면(예: 잠실종합운동장) 주변 구역(먹자골목 등)을 기준으로 조언
  const cmBase = cmMain ?? cmNearby[0]?.cm ?? null;
  const foodTips = cmBase
    ? foodAdvice(cmBase, todayPlan?.start ?? null, t0)
    : [];
  const quietFood = (cmBase?.categories ?? [])
    .filter((x) => x.food && x.lvl === "한산한")
    .map((x) => x.name);

  // 퇴장 러시 · 나갈까 기다릴까
  const advice = exitAdvice({
    plan: todayPlan,
    now: t0,
    city: transportCity,
    stations: st,
    roadIdx: roadAvg?.ROAD_TRAFFIC_IDX ?? null,
    popChangePct: change?.pct ?? null,
    quietFood,
  });
  const subSurge = surge(transportCity, "SUB");
  const busSurge = surge(transportCity, "BUS");
  const returns = bikeReturns(bikeList).slice(0, 5);
  const tips = STADIUM_TIPS[s.id] ?? [];

  const items = checklist({
    indoor: s.indoor,
    temp: v.temp,
    wind: v.wind,
    humidity: v.humidity,
    minTemp: v.minTemp,
    rainChance: v.rain?.max ?? v.rainChanceSoon,
    uv: v.uv,
    pm10: v.pm10,
    pm25: v.pm25,
    sunset: v.sunset,
  });

  const ages = [
    [
      "10대↓",
      num(p?.PPLTN_RATE_0) !== null
        ? num(p?.PPLTN_RATE_0)! + (num(p?.PPLTN_RATE_10) ?? 0)
        : null,
    ],
    ["20대", num(p?.PPLTN_RATE_20)],
    ["30대", num(p?.PPLTN_RATE_30)],
    ["40대", num(p?.PPLTN_RATE_40)],
    ["50대", num(p?.PPLTN_RATE_50)],
    [
      "60대↑",
      num(p?.PPLTN_RATE_60) !== null
        ? num(p?.PPLTN_RATE_60)! + (num(p?.PPLTN_RATE_70) ?? 0)
        : null,
    ],
  ] as const;

  return (
    <div className="space-y-5">
      {/* 상단: 팀 색 띠 + 흰 점수 영역 */}
      <section
        className="overflow-hidden rounded-2xl border border-line bg-white"
        aria-label="직관 컨디션"
      >
        <div
          className="flex items-center justify-between gap-4 px-6 py-6 text-white sm:px-8"
          style={{ background: bandBg(s.teams) }}
        >
          <div className="min-w-0">
            <p
              className="text-sm font-semibold opacity-90"
              style={{ textShadow: "0 1px 2px rgb(0 0 0 / .25)" }}
            >
              {SPORT_EMOJI[s.sport]} {s.sport}, {s.indoor ? "실내" : "야외"}
            </p>
            <h1 className="mt-1 font-display text-4xl leading-tight sm:text-5xl">
              {s.name}
            </h1>
            <p className="mt-2 font-semibold">{s.teams.join(" · ")} 홈</p>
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
        {v.hasData && (
          <div className="grid gap-4 p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:px-8">
            <div className="flex items-end gap-3">
              <span className={`score-num text-8xl ${g.text}`}>
                {v.cond.score}
              </span>
              <span className="pb-3 text-lg font-bold">
                {g.emoji} {v.cond.grade}
              </span>
            </div>
            <dl className="grid grid-cols-3 gap-2 sm:ml-6">
              {v.cond.parts.map((pt) => (
                <div key={pt.label} className="rounded-xl bg-paper px-3 py-2.5">
                  <dt className="text-xs text-mute">
                    {pt.label.replace(" (실내)", "")}{" "}
                    <span className="opacity-70">
                      {Math.round(pt.weight * 100)}%
                    </span>
                  </dt>
                  <dd className="font-display text-2xl">{pt.score ?? "-"}</dd>
                  <dd className="text-xs text-mute">{pt.note}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        <p className="border-t border-line px-6 py-2 text-[11px] text-mute sm:px-8">
          데이터 구역 「{s.area}」, 인구 {v.ppltnTime ?? "-"}, 날씨{" "}
          {v.weatherTime ?? "-"} 기준 (서울 실시간 도시데이터)
        </p>
      </section>

      <Tabs
        initial={initialTab}
        items={[
          {
            id: "now",
            label: "지금",
            content: (
              <>
                {/* 혼잡 */}
                <Section title="👥 지금 붐비나요?">
                  {p ? (
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-3">
                        <p>
                          <span
                            className={`rounded-lg px-2.5 py-1 text-lg font-bold ${CONGEST_STYLE[v.congest ?? ""] ?? ""}`}
                          >
                            {v.congest}
                          </span>{" "}
                          <span className="text-gray-600">
                            약 {v.ppltnMin?.toLocaleString()}~
                            {v.ppltnMax?.toLocaleString()}명
                          </span>
                        </p>
                        {v.congestMsg && (
                          <p className="text-sm text-gray-600">
                            {v.congestMsg}
                          </p>
                        )}
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div className="rounded-xl bg-paper p-3">
                            <p className="text-xs text-mute">
                              관중 유입 트래커 (1시간)
                            </p>
                            {change ? (
                              <p
                                className={`mt-1 text-lg font-bold ${change.pct > 0 ? "text-rose-600" : "text-sky-600"}`}
                              >
                                {change.pct > 0
                                  ? "📈 몰려오는 중"
                                  : change.pct < 0
                                    ? "📉 빠지는 중"
                                    : "➖ 변화 없음"}{" "}
                                {change.pct > 0 ? "+" : ""}
                                {change.pct}%
                              </p>
                            ) : (
                              <p className="mt-1 text-sm text-mute">
                                기록이 1시간 이상 쌓이면 표시돼요
                              </p>
                            )}
                          </div>
                          <div className="rounded-xl bg-paper p-3">
                            <p className="text-xs text-mute">
                              평소 이 시간 대비
                            </p>
                            {ratio ? (
                              <p className="mt-1 text-lg font-bold">
                                {ratio >= 1.15
                                  ? "🔺"
                                  : ratio <= 0.85
                                    ? "🔻"
                                    : "➖"}{" "}
                                {ratio}배
                              </p>
                            ) : (
                              <p className="mt-1 text-sm text-mute">
                                하루치 기록이 쌓이면 표시돼요
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <p className="text-sm font-semibold">
                          지금 여기 있는 사람들
                        </p>
                        <Bar
                          label="남성"
                          value={num(p.MALE_PPLTN_RATE)}
                          color="bg-sky-500"
                        />
                        <Bar
                          label="여성"
                          value={num(p.FEMALE_PPLTN_RATE)}
                          color="bg-pink-500"
                        />
                        {ages.map(([l, val]) => (
                          <Bar
                            key={l}
                            label={l}
                            value={
                              val === null ? null : Math.round(val * 10) / 10
                            }
                          />
                        ))}
                        <Bar
                          label="방문객"
                          value={num(p.NON_RESNT_PPLTN_RATE)}
                          color="bg-amber-500"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-mute">
                      인구 데이터를 기다리는 중이에요.
                    </p>
                  )}
                </Section>
                <Section title="⏰ 언제 가면 덜 붐빌까?">
                  {points.length > 1 ? (
                    <>
                      <CrowdChart data={points} now={now} />
                      <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                        {quietest && (
                          <p className="rounded-xl bg-emerald-50 p-3">
                            🟢 앞으로 12시간(8~23시) 중 가장 한산:{" "}
                            <b>{hh(quietest.t)}</b> ({quietest.lvl})
                          </p>
                        )}
                        {busiest && (
                          <p className="rounded-xl bg-rose-50 p-3">
                            🔴 가장 붐빔 예상: <b>{hh(busiest.t)}</b>{" "}
                            {busiest.adj > busiest.mid
                              ? `(경기 반영 약 ${busiest.adj.toLocaleString()}명)`
                              : `(${busiest.lvl})`}
                          </p>
                        )}
                      </div>
                      <p className="mt-2 text-xs text-mute">
                        실측은 15분마다 우리가 수집한 값, 예측은 서울시 AI
                        12시간 예측, 평소는 지난 날들의 같은 시간 평균이에요.
                        {hasGameAdj
                          ? " 서울시 AI 예측은 경기 일정을 모르기 때문에, 우리가 계산한 예상 관중을 경기 시간대에 더한 '경기 반영 예측'을 함께 그려요."
                          : ""}
                      </p>
                    </>
                  ) : (
                    <p className="text-mute">
                      그래프를 그릴 데이터가 아직 부족해요.
                    </p>
                  )}
                </Section>
                <Section title="🔔 혼잡 알림">
                  <CongestAlert
                    area={s.area}
                    stadium={s.name}
                    current={v.congest}
                    arrive={
                      next
                        ? {
                            at: new Date(
                              next.start.getTime() - next.arriveBefore * 60_000,
                            ).toISOString(),
                            label: `${gameLabel(next.game)} ${next.game.home} vs ${next.game.away}`,
                          }
                        : null
                    }
                  />
                </Section>
              </>
            ),
          },
          {
            id: "game",
            label: "경기",
            content: (
              <>
                {/* 경기 일정 · 빅매치 */}
                <Section title="📅 다음 경기 · 직관 컨디션 · 빅매치 지수">
                  {next ? (
                    <div className="space-y-4">
                      {gcNext && (
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl bg-paper p-4">
                          <div>
                            <p className="text-xs font-semibold text-mute">
                              경기 시간 직관 컨디션
                            </p>
                            <p
                              className={`score-num text-6xl ${GRADE_STYLE[gcNext.cond.grade].text}`}
                            >
                              {gcNext.cond.score}
                            </p>
                            <p className="font-bold">
                              {GRADE_STYLE[gcNext.cond.grade].emoji}{" "}
                              {gcNext.cond.grade}
                            </p>
                          </div>
                          <ul className="grid flex-1 gap-1.5 text-sm">
                            {gcNext.basis.map((b) => (
                              <li
                                key={b.label}
                                className="flex justify-between gap-2 rounded-lg bg-white px-3 py-1.5"
                              >
                                <span className="text-mute">{b.label}</span>
                                <span>
                                  <b>{b.value}</b>{" "}
                                  <span
                                    className={`text-[10px] font-semibold ${b.source === "예보" ? "text-seat" : "text-mute"}`}
                                  >
                                    {b.source === "예보"
                                      ? "서울시 예보"
                                      : "지금 값"}
                                  </span>
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <NextGameCard
                        p={next}
                        now={t0}
                        indoor={s.indoor}
                        crowdForecast={
                          crowdAt
                            ? { lvl: crowdAt.lvl, mid: crowdAt.mid }
                            : null
                        }
                        weatherAt={
                          weatherAt
                            ? {
                                temp: weatherAt.temp,
                                rainChance: weatherAt.rainChance,
                                sky: weatherAt.sky,
                              }
                            : null
                        }
                      />
                      {plans.length > 1 && (
                        <div>
                          <p className="mb-1 text-sm font-semibold text-gray-700">
                            이후 홈 경기
                          </p>
                          <UpcomingList plans={plans.slice(1)} now={t0} />
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-600">
                      지금은 {s.sport} 시즌이 아니라 등록된 홈 경기가 없어요.
                      일정이 나오면 여기에 빅매치 지수와 함께 표시돼요.
                    </p>
                  )}
                  {neighbors.map((n) => (
                    <p
                      key={n.s.id}
                      className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900"
                    >
                      ⚠️ 같은 구역 「{s.area}」의 {n.s.name}에서{" "}
                      {gameLabel(n.p.game)} {n.p.game.home} vs {n.p.game.away}{" "}
                      경기가 있어요 (빅매치 지수 {n.p.big.index}). 이 시간엔
                      주변이 평소보다 붐빌 수 있어요.
                    </p>
                  ))}
                  <div className="mt-4">
                    <p className="text-sm font-semibold text-gray-700">
                      📈 경기날 효과 (우리가 모은 기록)
                    </p>
                    {gameStats.some((g) => g.peak !== null) ? (
                      <ul className="mt-2 space-y-1 text-sm">
                        {gameStats
                          .filter((g) => g.peak !== null)
                          .map((g) => {
                            const r = g.usual
                              ? Math.round((g.peak! / g.usual) * 10) / 10
                              : null;
                            return (
                              <li
                                key={g.id}
                                className="flex flex-wrap justify-between gap-2 rounded-lg bg-paper px-3 py-1.5"
                              >
                                <span>
                                  {new Date(g.starts_at).toLocaleDateString(
                                    "ko-KR",
                                    {
                                      timeZone: "Asia/Seoul",
                                      month: "numeric",
                                      day: "numeric",
                                    },
                                  )}{" "}
                                  {g.home} vs {g.away}{" "}
                                  <span className="text-xs text-mute">
                                    (지수 {g.big_index})
                                  </span>
                                </span>
                                <span className="font-semibold">
                                  최대 {g.peak!.toLocaleString()}명
                                  {r ? ` · 평소의 ${r}배` : ""}
                                  {g.usual !== null && g.peak! > g.usual
                                    ? ` · 경기로 약 ${(Math.round((g.peak! - g.usual) / 100) * 100).toLocaleString()}명 더`
                                    : ""}
                                </span>
                              </li>
                            );
                          })}
                      </ul>
                    ) : (
                      <p className="mt-1 text-sm text-mute">
                        경기가 끝나면 경기 시간 앞뒤 최대 인구를 경기 없는 날
                        같은 시간 평균과 비교해 여기에 쌓아요. 빅매치 지수가
                        실제로 맞는지도 확인할 수 있어요.
                      </p>
                    )}
                  </div>
                </Section>
                {/* 퇴장 러시 · 나갈까 기다릴까 */}
                <Section title="🚪 집에 갈 때: 나갈까, 기다릴까?">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div
                      className={`rounded-xl p-4 ${
                        advice.verdict === "지금 나가세요"
                          ? "bg-emerald-50"
                          : advice.verdict === "조금 기다리세요"
                            ? "bg-amber-50"
                            : advice.verdict === "미리 나가면 피할 수 있어요"
                              ? "bg-sky-50"
                              : "bg-paper"
                      }`}
                    >
                      <p className="text-xs font-semibold text-mute">
                        지금 상태: {advice.phase}
                        {todayPlan
                          ? ` · ${todayPlan.game.home} vs ${todayPlan.game.away}`
                          : ""}
                      </p>
                      {advice.verdict === "참고용" ? (
                        <>
                          <p className="mt-1 text-xl font-extrabold">
                            {next && dday(next, t0) === "오늘"
                              ? `⏳ 오늘 경기는 ${hm(next.start)} 시작이에요`
                              : "📊 오늘은 이 경기장에 경기가 없어요"}
                          </p>
                          <p className="mt-1 text-sm text-gray-600">
                            경기 날엔 예상 종료 시각과 실시간 지하철·버스 탑승
                            몰림, 열차 도착, 도로 상황을 합쳐서 &quot;지금
                            나가세요 / 몇 분 기다리세요&quot;를 알려드려요.
                            {next
                              ? ` 다음 경기(${gameLabel(next.game)})는 ${hm(next.end)}쯤 끝나고, ${hm(next.exitRush.to)} 이후에 나가면 덜 붐빌 거예요.`
                              : ""}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="mt-1 text-2xl font-extrabold">
                            {advice.emoji} {advice.verdict}
                          </p>
                          {advice.leaveAt &&
                            advice.waitMin !== null &&
                            advice.waitMin > 0 && (
                              <p className="text-sm font-semibold text-amber-800">
                                추천 출발 {hm(advice.leaveAt)}쯤
                              </p>
                            )}
                        </>
                      )}
                      <ul className="mt-3 space-y-1 text-sm text-gray-700">
                        {advice.reasons.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-3">
                      <p className="text-sm font-semibold text-gray-700">
                        🚦 퇴장 러시 실시간 지표
                      </p>
                      {[
                        {
                          label: "🚇 지하철 탑승 몰림 (10분 vs 30분 평균)",
                          sv: subSurge,
                        },
                        {
                          label: "🚌 버스 탑승 몰림 (10분 vs 30분 평균)",
                          sv: busSurge,
                        },
                      ].map(({ label, sv }) => (
                        <div key={label} className="rounded-xl bg-paper p-3">
                          <div className="flex justify-between text-sm">
                            <span>{label}</span>
                            <b>{sv.ratio !== null ? `${sv.ratio}배` : "-"}</b>
                          </div>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200">
                            <div
                              className={`h-full ${(sv.ratio ?? 0) >= 1.5 ? "bg-red-500" : (sv.ratio ?? 0) >= 1.15 ? "bg-amber-400" : "bg-emerald-500"}`}
                              style={{
                                width: `${Math.min(100, ((sv.ratio ?? 0) / 2) * 100)}%`,
                              }}
                            />
                          </div>
                          <p className="mt-1 text-xs text-mute">
                            최근 10분 {sv.board10?.toLocaleString() ?? "-"}명 ·
                            평소 흐름(30분 평균){" "}
                            {sv.boardAvg10?.toLocaleString() ?? "-"}명 /10분
                          </p>
                        </div>
                      ))}
                      <p className="text-xs text-mute">
                        1배 근처 = 평소 흐름 · 1.5배 이상 = 퇴장 러시처럼 사람이
                        몰리는 중
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <p className="text-sm font-semibold text-gray-700">
                      🚲 돌아갈 때 따릉이 반납 (거치대 빈 자리)
                    </p>
                    {returns.length ? (
                      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                        {returns.map((b) => (
                          <li
                            key={b.name}
                            className="flex items-center justify-between rounded-lg bg-paper px-3 py-2 text-sm"
                          >
                            <span>
                              {b.name}{" "}
                              <span className="text-xs text-mute">
                                {b.dist}m
                              </span>
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-xs font-bold ${
                                b.status === "여유"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : b.status === "보통"
                                    ? "bg-yellow-100 text-yellow-800"
                                    : b.status === "가득"
                                      ? "bg-red-100 text-red-800"
                                      : "bg-gray-100"
                              }`}
                            >
                              {b.free !== null
                                ? `빈 자리 ${b.free}`
                                : "정보 없음"}{" "}
                              · {b.status}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-sm text-mute">
                        근처 따릉이 대여소 정보가 없어요.
                      </p>
                    )}
                  </div>
                </Section>

                <Section title="📣 홈팀 공식 채널">
                  <p className="mb-3 text-sm text-mute">
                    선발 명단·이벤트·티켓 오픈 소식은 구단 공식 채널이 가장 빨라요.
                  </p>
                  <TeamChannels teams={s.teams} />
                </Section>
              </>
            ),
          },
          {
            id: "way",
            label: "가는 길",
            content: (
              <>
                {/* 가는 길 */}
                <Section title="🚇 어떻게 갈까?">
                  <div className="grid gap-2 sm:grid-cols-3">
                    {modes.map((m, i) => (
                      <div
                        key={m.mode}
                        className={`rounded-xl p-3 ${i === 0 ? "bg-indigo-50 ring-2 ring-indigo-300" : "bg-paper"}`}
                      >
                        <p className="font-bold">
                          {i === 0 && (
                            <span className="mr-1 rounded bg-indigo-600 px-1.5 py-0.5 text-xs text-white">
                              추천
                            </span>
                          )}
                          {m.emoji} {m.mode}
                        </p>
                        <ul className="mt-1 space-y-0.5 text-xs text-gray-600">
                          {m.reasons.map((r) => (
                            <li key={r}>· {r}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 h-80 overflow-hidden rounded-xl border border-line">
                    <TransportMap data={mapData} />
                  </div>
                  <p className="mt-1 text-xs text-mute">
                    🟣 경기장 · 지하철역(노선 색) · 🔵 실시간 주차장 · ⚪ 주차장
                    · 🟢 따릉이 · 도로 선 색 = 초록 원활 / 주황 서행 / 빨강 정체
                  </p>

                  <h3 className="mt-5 font-bold">🚉 어느 역으로 갈까?</h3>
                  {st.length ? (
                    <div className="mt-2 grid gap-2 md:grid-cols-2">
                      {st.map((x) => {
                        const byDir = new Map<string, typeof x.arrivals>();
                        for (const a of x.arrivals)
                          byDir.set(a.dir, [...(byDir.get(a.dir) ?? []), a]);
                        return (
                          <div
                            key={x.name + x.line}
                            className="rounded-xl bg-paper p-3"
                          >
                            <p className="flex items-center gap-2 font-semibold">
                              <span
                                className="rounded-full px-2 py-0.5 text-xs text-white"
                                style={{
                                  background: LINE_COLOR[x.line] ?? "#475569",
                                }}
                              >
                                {x.line}호선
                              </span>
                              {x.name}역
                              <span className="text-xs font-normal text-mute">
                                도보 약 {walkMin(x.dist)}분 (
                                {x.dist.toLocaleString()}m)
                              </span>
                            </p>
                            {x.arrivals.length ? (
                              <ul className="mt-2 space-y-1 text-xs">
                                {[...byDir.entries()].map(([dir, list]) => (
                                  <li
                                    key={dir}
                                    className="flex flex-wrap gap-x-3"
                                  >
                                    <span className="w-8 font-semibold text-mute">
                                      {dir}
                                    </span>
                                    {list.slice(0, 2).map((a, i) => (
                                      <span key={i}>
                                        {a.terminal}행{" "}
                                        <b>
                                          {a.sec !== null && a.sec > 0
                                            ? `${Math.ceil(a.sec / 60)}분 후`
                                            : a.info || "곧 도착"}
                                        </b>
                                      </span>
                                    ))}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="mt-2 text-xs text-mute">
                                지금은 열차 도착 정보가 없어요 (운행 종료 시간일
                                수 있어요)
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-mute">
                      이 구역의 지하철역 정보가 없어요.
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    {flow && (
                      <span className="rounded-lg bg-white px-2 py-1 ring-1 ring-gray-200">
                        🚶 최근 30분 이 구역 역 승차{" "}
                        {flow.on30?.toLocaleString() ?? "-"}명 · 하차{" "}
                        {flow.off30?.toLocaleString() ?? "-"}명
                      </span>
                    )}
                    {nearbyCongest.map((n) => (
                      <span
                        key={n.area}
                        className="rounded-lg bg-white px-2 py-1 ring-1 ring-gray-200"
                      >
                        주변 「{n.area}」{" "}
                        <span
                          className={`rounded px-1 font-semibold ${CONGEST_STYLE[n.lvl ?? ""] ?? ""}`}
                        >
                          {n.lvl}
                        </span>
                      </span>
                    ))}
                    {liveTime && (
                      <span className="px-1 py-1 text-mute">
                        열차 정보 {liveTime} 기준 · 1분마다 갱신
                      </span>
                    )}
                  </div>

                  <div className="mt-5 grid gap-4 md:grid-cols-2">
                    <div>
                      <h3 className="font-bold">🛣️ 주변 도로</h3>
                      {roadAvg?.ROAD_TRAFFIC_IDX && (
                        <p className="mt-1 text-sm">
                          전체 평균 <b>{roadAvg.ROAD_TRAFFIC_IDX}</b>
                          {roadAvg.ROAD_TRAFFIC_SPD
                            ? ` · ${roadAvg.ROAD_TRAFFIC_SPD}km/h`
                            : ""}
                          {roadAvg.ROAD_MSG ? (
                            <span className="block text-xs text-mute">
                              {roadAvg.ROAD_MSG}
                            </span>
                          ) : null}
                        </p>
                      )}
                      {roadList.length ? (
                        <ul className="mt-2 space-y-1 text-sm">
                          {roadList.slice(0, 8).map((r) => (
                            <li
                              key={r.name}
                              className="flex items-center justify-between rounded-lg bg-paper px-3 py-1.5"
                            >
                              <span>{r.name}</span>
                              <span className="text-xs">
                                <span
                                  className={`rounded px-1.5 py-0.5 font-semibold ${
                                    r.idx === "정체"
                                      ? "bg-red-100 text-red-700"
                                      : r.idx === "서행"
                                        ? "bg-amber-100 text-amber-700"
                                        : "bg-emerald-100 text-emerald-700"
                                  }`}
                                >
                                  {r.idx}
                                </span>{" "}
                                {r.spd ?? "-"}km/h
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-sm text-mute">
                          주변 도로 정보가 없어요.
                        </p>
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold">🅿️ 주차장</h3>
                      {parkList.length ? (
                        <ul className="mt-2 space-y-1 text-sm">
                          {parkList.slice(0, 8).map((p) => (
                            <li
                              key={p.name + p.lat}
                              className="rounded-lg bg-paper px-3 py-1.5"
                            >
                              <div className="flex items-center justify-between">
                                <span className="truncate">{p.name}</span>
                                <span className="shrink-0 text-xs text-mute">
                                  {p.dist.toLocaleString()}m
                                </span>
                              </div>
                              <p className="text-xs text-mute">
                                {p.available !== null ? (
                                  <b
                                    className={
                                      p.available < 20
                                        ? "text-rose-600"
                                        : "text-emerald-700"
                                    }
                                  >
                                    남은 자리 {p.available}면
                                  </b>
                                ) : (
                                  "실시간 정보 없음"
                                )}
                                {p.capacity ? ` · 총 ${p.capacity}면` : ""}
                                {p.fee ? ` · ${p.fee}` : ""}
                              </p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-sm text-mute">
                          1.5km 안 주차장 정보가 없어요. 대중교통을 추천해요.
                        </p>
                      )}
                    </div>
                  </div>
                  {bikeList.length > 0 && (
                    <p className="mt-3 text-sm">
                      🚲 1km 안 따릉이 대여소 {bikeList.length}곳 · 지금 빌릴 수
                      있는 자전거{" "}
                      <b>
                        {bikeList.reduce((a, b) => a + (b.bikes ?? 0), 0)}대
                      </b>{" "}
                      {(() => {
                        const near = bikeList.find((b) => (b.bikes ?? 0) > 0);
                        return near
                          ? `(자전거 있는 가장 가까운 곳: ${near.name} ${near.bikes}대, ${near.dist}m)`
                          : "";
                      })()}
                    </p>
                  )}
                </Section>
              </>
            ),
          },
          {
            id: "food",
            label: "먹거리·꿀팁",
            content: (
              <>
                {/* 먹거리 · 주변 상권 */}
                <Section title="🍽️ 먹거리 · 주변 상권">
                  {cmMain || cmNearby.length ? (
                    <div className="space-y-4">
                      {[{ area: s.area, cm: cmMain }, ...cmNearby]
                        .filter((x) => x.cm)
                        .map(({ area, cm }) => (
                          <div
                            key={area}
                            className="rounded-xl border border-line p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-semibold">
                                「{area}」 상권{" "}
                                <span
                                  className={`ml-1 rounded px-2 py-0.5 text-sm font-bold ${CMRCL_STYLE[cm!.lvl] ?? "bg-gray-100"}`}
                                >
                                  {cm!.lvl}
                                </span>
                              </p>
                              <p className="text-xs text-mute">
                                최근 10분 카드 결제{" "}
                                {cm!.cnt?.toLocaleString() ?? "-"}건
                                {cm!.amtMin !== null && cm!.amtMax !== null
                                  ? ` · ${Math.round(cm!.amtMin / 10000).toLocaleString()}~${Math.round(cm!.amtMax / 10000).toLocaleString()}만원`
                                  : ""}
                                {cm!.time ? ` · ${cm!.time} 기준` : ""}
                              </p>
                            </div>
                            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                              {cm!.categories
                                .filter((x) => x.food)
                                .map((x) => (
                                  <div
                                    key={x.name}
                                    className="rounded-lg bg-paper p-2.5"
                                  >
                                    <p className="text-sm font-semibold">
                                      {categoryEmoji(x.name)} {x.name}
                                    </p>
                                    <p className="mt-1 flex items-center justify-between text-xs">
                                      <span
                                        className={`rounded px-1.5 py-0.5 font-bold ${CMRCL_STYLE[x.lvl] ?? "bg-gray-100"}`}
                                      >
                                        {x.lvl}
                                      </span>
                                      <span className="text-mute">
                                        가게 {x.stores?.toLocaleString() ?? "-"}
                                        곳
                                      </span>
                                    </p>
                                  </div>
                                ))}
                            </div>
                            {cm!.topAge && (
                              <p className="mt-2 text-xs text-mute">
                                지금 결제하는 사람: {cm!.topAge.label}
                                {cm!.topAge.label.endsWith("상")
                                  ? "이"
                                  : "가"}{" "}
                                가장 많아요 ({cm!.topAge.rate}%)
                                {cm!.male !== null && cm!.female !== null
                                  ? ` · 남 ${cm!.male}% / 여 ${cm!.female}%`
                                  : ""}
                              </p>
                            )}
                          </div>
                        ))}
                      {foodTips.length > 0 && (
                        <ul className="space-y-1 text-sm text-gray-700">
                          {foodTips.map((t) => (
                            <li key={t}>🍴 {t}</li>
                          ))}
                        </ul>
                      )}
                      <p className="text-xs text-mute">
                        업종별 혼잡은 서울시 실시간 상권(카드 결제) 데이터예요.
                        가게 수는 월 단위 집계예요.
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-mute">
                      서울시가 이 구역(「{s.area}」)의 실시간 상권 데이터를
                      제공하지 않아요.
                    </p>
                  )}
                </Section>
                {/* 꿀팁 */}
                {tips.length > 0 && (
                  <Section title="💡 직관 꿀팁">
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {tips.map((t) => (
                        <li key={t.title} className="rounded-xl bg-paper p-3">
                          <p className="font-semibold">{t.title}</p>
                          <p className="mt-1 text-sm text-gray-600">{t.body}</p>
                        </li>
                      ))}
                    </ul>
                  </Section>
                )}
              </>
            ),
          },
          {
            id: "weather",
            label: "날씨·준비물",
            content: (
              <>
                <Section title="🌤️ 날씨 · 대기질">
                  {w ? (
                    <>
                      <div className="grid grid-cols-2 gap-2 text-center text-sm sm:grid-cols-4">
                        <div className="rounded-xl bg-paper p-3">
                          <p className="text-xs text-mute">기온 / 체감</p>
                          <p className="mt-1 text-lg font-bold">
                            {v.temp ?? "-"}℃ / {v.feel ?? "-"}℃
                          </p>
                          <p className="text-xs text-mute">
                            최저 {v.minTemp ?? "-"} · 최고 {v.maxTemp ?? "-"}
                          </p>
                        </div>
                        <div className="rounded-xl bg-paper p-3">
                          <p className="text-xs text-mute">미세먼지</p>
                          <p className="mt-1 text-lg font-bold">
                            {pm10Level(v.pm10) ?? "측정 중"}
                          </p>
                          <p className="text-xs text-mute">
                            {v.pm10 ?? "-"} ㎍/㎥
                          </p>
                        </div>
                        <div className="rounded-xl bg-paper p-3">
                          <p className="text-xs text-mute">초미세먼지</p>
                          <p className="mt-1 text-lg font-bold">
                            {pm25Level(v.pm25) ?? "측정 중"}
                          </p>
                          <p className="text-xs text-mute">
                            {v.pm25 ?? "-"} ㎍/㎥
                          </p>
                        </div>
                        <div className="rounded-xl bg-paper p-3">
                          <p className="text-xs text-mute">자외선 · 일몰</p>
                          <p className="mt-1 text-lg font-bold">
                            {v.uv ?? "-"}
                          </p>
                          <p className="text-xs text-mute">
                            일몰 {v.sunset ?? "-"}
                          </p>
                        </div>
                      </div>

                      {v.airFallback && (
                        <p className="mt-3 rounded-xl bg-paper p-3 text-xs text-gray-600">
                          ⓘ 이 구역 측정소 값이 비어 있어 서울 다른 경기장
                          구역의 평균 미세먼지로 대신 보여줘요.
                        </p>
                      )}
                      {v.rain && (
                        <p
                          className={`mt-3 rounded-xl p-3 text-sm ${
                            v.rain.level === "높음"
                              ? "bg-rose-50"
                              : v.rain.level === "보통"
                                ? "bg-amber-50"
                                : "bg-emerald-50"
                          }`}
                        >
                          ☂️ <b>우천 취소 위험 {v.rain.level}</b> · 저녁 경기
                          시간대({v.rain.from}~{v.rain.to}시) 최대 강수확률{" "}
                          {v.rain.max}%
                          {v.rain.precip ? ` · ${v.rain.precip} 예보` : ""}
                        </p>
                      )}
                      {s.indoor && (
                        <p className="mt-3 rounded-xl bg-sky-50 p-3 text-sm">
                          🏟️ 실내 경기장이라 비가 와도 경기는 열려요.
                        </p>
                      )}

                      {v.fc.length > 0 && (
                        <div className="mt-4 overflow-x-auto">
                          <div className="flex gap-1.5">
                            {v.fc.map((f) => {
                              const game = f.hour >= 17 && f.hour <= 22;
                              return (
                                <div
                                  key={f.time.getTime()}
                                  className={`w-14 shrink-0 rounded-lg p-2 text-center text-xs ${
                                    game
                                      ? "bg-indigo-50 ring-1 ring-indigo-200"
                                      : "bg-paper"
                                  }`}
                                >
                                  <p className="font-semibold">{f.hour}시</p>
                                  <p className="mt-1 text-base">
                                    {f.precip && f.precip !== "없음"
                                      ? "🌧️"
                                      : f.sky === "맑음"
                                        ? "☀️"
                                        : f.sky === "구름많음"
                                          ? "⛅"
                                          : "☁️"}
                                  </p>
                                  <p className="font-bold">{f.temp ?? "-"}°</p>
                                  <p className="text-sky-600">
                                    {f.rainChance ?? 0}%
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                          <p className="mt-1 text-xs text-mute">
                            보라색 칸 = 저녁 경기 시간대 (17~22시)
                          </p>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-mute">
                      날씨 데이터를 기다리는 중이에요.
                    </p>
                  )}
                </Section>
                {/* 준비물 */}
                <Section title="🎒 오늘 직관 준비물">
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {items.map((it) => (
                      <li
                        key={it.label}
                        className="flex items-start gap-3 rounded-xl bg-paper p-3"
                      >
                        <span className="text-2xl">{it.emoji}</span>
                        <span>
                          <span className="font-semibold">{it.label}</span>
                          <span className="block text-xs text-mute">
                            {it.reason}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </Section>
              </>
            ),
          },
        ]}
      />
    </div>
  );
}

export default function StadiumPage({ params, searchParams }: PageProps<"/stadium/[id]">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6">
      <Link href="/" className="font-display text-xl text-ink hover:text-turf">
        오늘의 직관
      </Link>
      <div className="mt-4">
        <Suspense
          fallback={<div className="h-72 animate-pulse rounded-2xl bg-white" />}
        >
          <Detail params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

export function generateStaticParams() {
  return STADIUMS.map((s) => ({ id: s.id }));
}
