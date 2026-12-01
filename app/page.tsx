// 임시 메인: 수집이 잘 되는지 확인하는 상태판
// (다음 단계에서 지도 + 경기장 카드 메인으로 교체)

import { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { STADIUMS } from "@/lib/stadiums";

const LVL_COLOR: Record<string, string> = {
  여유: "bg-emerald-100 text-emerald-800",
  보통: "bg-yellow-100 text-yellow-800",
  "약간 붐빔": "bg-orange-100 text-orange-800",
  붐빔: "bg-red-100 text-red-800",
};

function fmtTime(d: Date | string | null) {
  if (!d) return "-";
  return new Date(d).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function StatusBoard() {
  await connection();

  let rows: {
    area: string;
    collected_at: Date;
    congest_lvl: string | null;
    ppltn_min: number | null;
    ppltn_max: number | null;
    temp: number | null;
    pm10: number | null;
    pm25: number | null;
    cnt: number;
  }[] = [];
  try {
    const sql = db();
    rows = await sql`
      SELECT s.area, s.collected_at, s.congest_lvl, s.ppltn_min, s.ppltn_max,
             s.temp, s.pm10, s.pm25, c.cnt::int AS cnt
      FROM (
        SELECT DISTINCT ON (area) *
        FROM snapshots ORDER BY area, collected_at DESC
      ) s
      JOIN (SELECT area, count(*) AS cnt FROM snapshots GROUP BY area) c USING (area)`;
  } catch {
    return (
      <p className="rounded-lg bg-gray-100 p-4 text-gray-600">
        아직 수집된 데이터가 없어요. 수집이 시작되면 여기에 표시돼요.
      </p>
    );
  }
  const byArea = new Map(rows.map((r) => [r.area, r]));

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {STADIUMS.map((s) => {
        const r = byArea.get(s.area);
        return (
          <div key={s.id} className="rounded-xl border border-gray-200 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{s.name}</h2>
              <span className="text-sm text-gray-500">
                {s.sport} · {s.indoor ? "실내" : "야외"}
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-500">{s.teams.join(", ")}</p>
            {r ? (
              <div className="mt-4 space-y-1 text-sm">
                <p>
                  혼잡도{" "}
                  <span
                    className={`rounded px-2 py-0.5 font-semibold ${LVL_COLOR[r.congest_lvl ?? ""] ?? "bg-gray-100"}`}
                  >
                    {r.congest_lvl ?? "-"}
                  </span>{" "}
                  ({r.ppltn_min?.toLocaleString()}~{r.ppltn_max?.toLocaleString()}명)
                </p>
                <p>
                  기온 {r.temp ?? "-"}℃ · 미세먼지 {r.pm10 ?? "-"} · 초미세먼지 {r.pm25 ?? "-"}
                </p>
                <p className="text-gray-500">
                  {fmtTime(r.collected_at)} 수집 · 누적 {r.cnt}건 ({s.area})
                </p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-gray-400">수집 대기 중 ({s.area})</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl p-6">
      <h1 className="text-3xl font-extrabold">⚾⚽🏀🏐 오늘의 직관</h1>
      <p className="mt-2 text-gray-600">
        서울 실시간 도시데이터로 보는 경기장 컨디션 (데이터 수집 상태판)
      </p>
      <div className="mt-8">
        <Suspense fallback={<p className="text-gray-400">불러오는 중…</p>}>
          <StatusBoard />
        </Suspense>
      </div>
    </main>
  );
}
