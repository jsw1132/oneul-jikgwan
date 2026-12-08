// 인사이트: 우리가 모은 기록으로 보는 직관 패턴

import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ScatterPlot } from "@/components/InsightCharts";
import { getCollectStats } from "@/lib/data";
import { bigMatchIndex, GAMES, planGame } from "@/lib/games";
import {
  correlation,
  getGameChecks,
  getHeatmap,
  getStadiumStats,
  getWeatherEffect,
  meanOf,
} from "@/lib/insights";
import { GRADE_STYLE, gradeOf } from "@/lib/score";
import { STADIUMS } from "@/lib/stadiums";
import { SPORT_EMOJI } from "@/lib/view";

const DOW = ["일", "월", "화", "수", "목", "금", "토"];
const DOW_ORDER = [1, 2, 3, 4, 5, 6, 0];

function Card({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-white p-5 ">
      <h2 className="font-display text-2xl">{title}</h2>
      {sub && <p className="mt-0.5 text-sm text-mute">{sub}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function strength(r: number | null) {
  if (r === null) return "아직 판단하기 어려워요";
  const a = Math.abs(r);
  const dir = r > 0 ? "높을수록 많아지는" : "높을수록 줄어드는";
  if (a < 0.1) return "거의 관계없어요";
  if (a < 0.3) return `약하게 ${dir} 경향`;
  if (a < 0.6) return `뚜렷하게 ${dir} 경향`;
  return `강하게 ${dir} 경향`;
}

function grade(score: number | null) {
  if (score === null) return null;
  return gradeOf(score);
}

async function Insights({ sp }: { sp: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const q = await sp;
  const sel = STADIUMS.find((s) => s.id === q.s) ?? STADIUMS[0];

  let heat: Awaited<ReturnType<typeof getHeatmap>> = [];
  let stats: Awaited<ReturnType<typeof getStadiumStats>> = [];
  let weather: Awaited<ReturnType<typeof getWeatherEffect>> = [];
  let checks: Awaited<ReturnType<typeof getGameChecks>> = [];
  let total = 0;
  let since: Date | null = null;
  try {
    [heat, stats, weather, checks] = await Promise.all([
      getHeatmap(sel.area),
      getStadiumStats(),
      getWeatherEffect(),
      getGameChecks(),
    ]);
    const cs = await getCollectStats();
    total = cs.reduce((a, r) => a + r.cnt, 0);
    since = cs.length ? new Date(Math.min(...cs.map((r) => new Date(r.first).getTime()))) : null;
  } catch {
    // DB 연결 실패 시 빈 화면
  }

  // 26. 히트맵
  const max = Math.max(1, ...heat.map((h) => h.avg));
  const cell = (dow: number, h: number) => heat.find((x) => x.dow === dow && x.h === h);
  const peak = heat.length ? heat.reduce((a, b) => (b.avg > a.avg ? b : a)) : null;
  const awake = heat.filter((x) => x.h >= 9 && x.h <= 22);
  const calm = awake.length ? awake.reduce((a, b) => (b.avg < a.avg ? b : a)) : null;

  // 27. 경기장 순위
  const ranked = [...stats].filter((s) => s.n > 0).sort((a, b) => (b.avgScore ?? 0) - (a.avgScore ?? 0));

  // 30. 날씨
  const rain = weather.filter((w) => w.rain).map((w) => w.ratio);
  const dry = weather.filter((w) => !w.rain).map((w) => w.ratio);
  const rTemp = correlation(
    weather.map((w) => w.temp),
    weather.map((w) => w.ratio),
  );
  const pmPts = weather.filter((w) => w.pm10 !== null);
  const rPm = correlation(
    pmPts.map((w) => w.pm10!),
    pmPts.map((w) => w.ratio),
  );
  const tempBuckets = [
    { label: "0℃ 미만", f: (t: number) => t < 0 },
    { label: "0~10℃", f: (t: number) => t >= 0 && t < 10 },
    { label: "10~20℃", f: (t: number) => t >= 10 && t < 20 },
    { label: "20℃ 이상", f: (t: number) => t >= 20 },
  ].map((b) => {
    const xs = weather.filter((w) => b.f(w.temp)).map((w) => w.ratio);
    return { label: b.label, n: xs.length, mean: meanOf(xs) };
  });
  const step = Math.max(1, Math.ceil(weather.length / 600));
  const tempScatter = weather.filter((_, i) => i % step === 0).map((w) => ({ x: w.temp, y: w.ratio }));

  // 31. 빅매치 지수 적중률
  const done = checks.filter((c) => c.ratio !== null);
  const rGame = correlation(
    done.map((c) => c.big_index),
    done.map((c) => c.ratio!),
  );
  const byLevel = [
    { label: "🔥 빅매치 (70+)", f: (i: number) => i >= 70 },
    { label: "⭐ 주목 (45~69)", f: (i: number) => i >= 45 && i < 70 },
    { label: "🙂 보통 (~44)", f: (i: number) => i < 45 },
  ].map((b) => {
    const xs = done.filter((c) => b.f(c.big_index)).map((c) => c.ratio!);
    return { label: b.label, n: xs.length, mean: meanOf(xs) };
  });
  const hit = (g: (typeof GAMES)[number]) => Math.abs(g.predictedBefore! - g.actual!) / g.actual! < 0.1;
  const verified = GAMES.filter((g) => g.actual && g.predictedBefore).map((g) => ({
    g,
    now: planGame(g).crowd,
    chk: checks.find((c) => c.id === g.id),
    area: STADIUMS.find((x) => x.id === g.stadiumId)?.area,
  }));
  const upcomingBig = GAMES.map((g) => ({ g, b: bigMatchIndex(g) }))
    .sort((a, b) => b.b.index - a.b.index)
    .slice(0, 3);

  return (
    <div className="space-y-5">
      <p className="rounded-xl bg-white border border-line px-4 py-3 text-sm">
        📦 지금까지 <b>{total.toLocaleString()}건</b>의 실시간 기록이 쌓였어요
        {since ? ` (${since.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" })}부터 15분마다)` : ""}. 기록이 쌓일수록
        아래 분석이 더 정확해져요.
      </p>

      {/* 예측 vs 실제 */}
      <Card
        title="✅ 예측 vs 실제 검증"
        sub="이 사이트가 경기 전에 내놓은 예상 관중을 실제 관중(전광판)과 비교하고, 틀린 만큼 계산식을 고쳤어요"
      >
        <div className="space-y-4">
          {verified.map(({ g, now, chk, area }) => (
            <div key={g.id} className="rounded-xl bg-paper p-4">
              <p className="font-bold">
                {g.home} vs {g.away}{" "}
                <span className="text-sm font-normal text-mute">
                  {g.date.slice(5).replace("-", "/")} {g.time} · {g.league}
                </span>
              </p>
              {g.result && <p className="text-sm text-mute">{g.result}</p>}
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-white p-3">
                  <p className="text-xs text-mute">{hit(g) ? "경기 전 예측" : "보정 전 예측"}</p>
                  <p className={`font-display text-2xl ${hit(g) ? "text-turf" : "text-flag line-through decoration-2"}`}>
                    {g.predictedBefore?.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg bg-white p-3 ring-2 ring-ink">
                  <p className="text-xs text-mute">실제 관중</p>
                  <p className="font-display text-2xl">{g.actual!.toLocaleString()}</p>
                </div>
                <div className="rounded-lg bg-white p-3">
                  <p className="text-xs text-mute">보정 후 예측</p>
                  <p className="font-display text-2xl text-turf">{now ? `${now.min.toLocaleString()}~${now.max.toLocaleString()}` : "-"}</p>
                </div>
              </div>
              <p className="mt-3 text-sm">
                처음 예측은 실제보다{" "}
                <b>
                  {hit(g)
                    ? `${Math.round(Math.abs(1 - g.predictedBefore! / g.actual!) * 100)}% 차이로 거의 맞았어요`
                    : g.predictedBefore! > g.actual!
                      ? `${(g.predictedBefore! / g.actual!).toFixed(1)}배 많았어요`
                      : `${Math.round((1 - g.predictedBefore! / g.actual!) * 100)}% 적었어요`}
                </b>
                . {g.calibration}
              </p>
              {chk && chk.peak !== null && chk.usual ? (
                <p className="mt-1 text-sm text-mute">
                  같은 날 경기 시간대 주변 「{area}」 실시간 인구는 최대 {chk.peak.toLocaleString()}명으로, 평소 같은 시간(
                  {chk.usual.toLocaleString()}명)의 {chk.ratio}배였어요.
                </p>
              ) : null}
              <p className="mt-1 text-xs text-mute">실제 관중 출처: {g.actualSource}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* 26 */}
      <Card title="🗓️ 요일 × 시간대 혼잡 지도" sub="최근 4주 동안 같은 요일·같은 시간에 평균 몇 명이 있었는지 (진할수록 붐빔)">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {STADIUMS.map((s) => (
            <Link
              key={s.id}
              href={`/insights?s=${s.id}`}
              scroll={false}
              className={`rounded-full px-3 py-1 text-sm ${s.id === sel.id ? "bg-turf text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
            >
              {SPORT_EMOJI[s.sport]} {s.name}
            </Link>
          ))}
        </div>
        {heat.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="border-separate border-spacing-0.5 text-[10px]">
                <thead>
                  <tr>
                    <th />
                    {Array.from({ length: 24 }, (_, h) => (
                      <th key={h} className="w-6 whitespace-nowrap font-normal text-mute">
                        {h % 3 === 0 ? h : ""}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DOW_ORDER.map((d) => (
                    <tr key={d}>
                      <td className="pr-1 text-xs font-semibold text-gray-600">{DOW[d]}</td>
                      {Array.from({ length: 24 }, (_, h) => {
                        const c = cell(d, h);
                        const a = c ? c.avg / max : 0;
                        return (
                          <td
                            key={h}
                            title={c ? `${DOW[d]} ${h}시 평균 ${c.avg.toLocaleString()}명 (${c.n}건)` : "기록 없음"}
                            className="h-6 w-6 rounded"
                            style={{ background: c ? `rgba(30,123,76,${0.08 + a * 0.85})` : "#f3f4f6" }}
                          />
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm text-gray-700">
              {peak && (
                <>
                  🔴 가장 붐비는 때: <b>{DOW[peak.dow]}요일 {peak.h}시</b> (평균 {peak.avg.toLocaleString()}명)
                </>
              )}
              {calm && (
                <>
                  {" "}
                  · 🟢 낮 시간 중 가장 한산: <b>{DOW[calm.dow]}요일 {calm.h}시</b> (평균 {calm.avg.toLocaleString()}명)
                </>
              )}
            </p>
            <p className="mt-1 text-xs text-mute">데이터 구역 「{sel.area}」 · 회색 칸은 아직 기록이 없는 시간</p>
          </>
        ) : (
          <p className="text-sm text-mute">아직 기록이 없어요.</p>
        )}
      </Card>

      {/* 27 */}
      <Card title="🏆 경기장 비교 랭킹" sub="최근 2주 기록으로 매긴 평균 직관 컨디션 (혼잡·날씨·대기질)">
        {ranked.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-mute">
                <tr>
                  <th className="py-2">순위</th>
                  <th>경기장</th>
                  <th className="text-right">평균 컨디션</th>
                  <th className="text-right">&apos;여유&apos; 비율</th>
                  <th className="text-right">평균 인구</th>
                  <th className="text-right">평균 기온</th>
                  <th className="text-right">평균 미세먼지</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {ranked.map((s, i) => {
                  const g = grade(s.avgScore);
                  return (
                    <tr key={s.id}>
                      <td className="py-2 font-bold">{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}</td>
                      <td>
                        <Link href={`/stadium/${s.id}`} className="font-semibold hover:underline">
                          {SPORT_EMOJI[s.sport as keyof typeof SPORT_EMOJI]} {s.name}
                        </Link>
                      </td>
                      <td className="text-right">
                        <span className={`rounded px-2 py-0.5 font-bold text-white ${g ? GRADE_STYLE[g].bg : "bg-gray-300"}`}>{s.avgScore ?? "-"}</span>
                      </td>
                      <td className="text-right">{s.calmShare ?? "-"}%</td>
                      <td className="text-right">{s.avgPop?.toLocaleString() ?? "-"}명</td>
                      <td className="text-right">{s.avgTemp ?? "-"}℃</td>
                      <td className="text-right">{s.avgPm10 ?? "-"}㎍</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-mute">잠실야구장·잠실학생체육관은 같은 데이터 구역이라 인구는 같고, 실내·야외 차이로 컨디션만 달라요.</p>
          </div>
        ) : (
          <p className="text-sm text-mute">아직 기록이 없어요.</p>
        )}
      </Card>

      {/* 30 */}
      <Card title="🌦️ 날씨가 사람을 바꿀까?" sub="같은 구역·같은 시간대 평균을 1로 놓고, 날씨에 따라 사람이 얼마나 늘고 줄었는지">
        {weather.length >= 20 ? (
          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <p className="text-sm font-semibold">기온 vs 인구 (평소 대비 배수)</p>
              <ScatterPlot data={tempScatter} xLabel="기온(℃)" yLabel="평소 대비" />
              <p className="text-sm text-gray-700">
                상관계수 <b>{rTemp ?? "-"}</b> → 기온이 {strength(rTemp)}
              </p>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-sm font-semibold">기온 구간별 평균</p>
                <div className="mt-2 grid grid-cols-4 gap-2 text-center">
                  {tempBuckets.map((b) => (
                    <div key={b.label} className="rounded-lg bg-paper p-2">
                      <p className="text-xs text-mute">{b.label}</p>
                      <p className="text-lg font-bold">{b.mean !== null ? `${b.mean}배` : "-"}</p>
                      <p className="text-[10px] text-mute">{b.n}건</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-lg bg-sky-50 p-3">
                  <p className="text-xs text-mute">☔ 비·눈 올 때</p>
                  <p className="text-xl font-bold">{meanOf(rain) !== null ? `${meanOf(rain)}배` : "기록 없음"}</p>
                  <p className="text-[10px] text-mute">{rain.length}건</p>
                </div>
                <div className="rounded-lg bg-amber-50 p-3">
                  <p className="text-xs text-mute">☀️ 맑거나 흐릴 때</p>
                  <p className="text-xl font-bold">{meanOf(dry) !== null ? `${meanOf(dry)}배` : "-"}</p>
                  <p className="text-[10px] text-mute">{dry.length}건</p>
                </div>
              </div>
              <p className="text-sm text-gray-700">
                😷 미세먼지와 인구: 상관계수 <b>{rPm ?? "-"}</b> → 미세먼지가 {strength(rPm)}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-mute">분석하려면 기록이 조금 더 필요해요 (지금 {weather.length}건).</p>
        )}
      </Card>

      {/* 31 */}
      <Card title="🎯 빅매치 지수, 맞았을까?" sub="경기 전후 최대 인구 ÷ 경기 없는 날 같은 시간 평균 = 실제 몰림 배수">
        {done.length ? (
          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <ScatterPlot
                data={done.map((c) => ({ x: c.big_index, y: c.ratio! }))}
                xLabel="빅매치 지수"
                yLabel="실제 몰림(배)"
                color="#c8443a"
              />
              <p className="text-sm text-gray-700">
                상관계수 <b>{rGame ?? "-"}</b> ({done.length}경기){rGame !== null && rGame >= 0.3 ? " → 지수가 높을수록 실제로 더 몰렸어요 ✅" : ""}
              </p>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                {byLevel.map((b) => (
                  <div key={b.label} className="rounded-lg bg-paper p-2">
                    <p className="text-xs text-mute">{b.label}</p>
                    <p className="text-lg font-bold">{b.mean !== null ? `${b.mean}배` : "-"}</p>
                    <p className="text-[10px] text-mute">{b.n}경기</p>
                  </div>
                ))}
              </div>
              <ul className="max-h-56 space-y-1 overflow-y-auto text-sm">
                {done.map((c) => (
                  <li key={c.id} className="flex justify-between gap-2 rounded bg-paper px-2 py-1">
                    <span>
                      {new Date(c.starts_at).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" })} {c.home} vs{" "}
                      {c.away}
                    </span>
                    <span className="shrink-0">
                      지수 {c.big_index} → <b>{c.ratio}배</b>
                      {c.usual !== null && c.peak !== null && c.peak > c.usual
                        ? ` (+${(Math.round((c.peak - c.usual) / 100) * 100).toLocaleString()}명)`
                        : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="text-sm text-gray-600">
            <p>아직 끝난 경기의 기록이 없어요. 경기가 끝날 때마다 자동으로 채점돼요.</p>
            <p className="mt-2">채점을 기다리는 지수 상위 경기:</p>
            <ul className="mt-1 space-y-1">
              {upcomingBig.map(({ g, b }) => (
                <li key={g.id}>
                  {b.emoji} {g.date.slice(5).replace("-", "/")} {g.home} vs {g.away} — 지수 {b.index}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function InsightsPage({ searchParams }: PageProps<"/insights">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <Link href="/" className="font-display text-xl text-ink hover:text-turf">
        오늘의 직관
      </Link>
      <h1 className="mt-2 font-display text-4xl">직관 인사이트</h1>
      <p className="mt-1 text-gray-600">15분마다 모은 서울 실시간 도시데이터 기록으로 찾은 패턴</p>
      <div className="mt-6">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-gray-100" />}>
          <Insights sp={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
