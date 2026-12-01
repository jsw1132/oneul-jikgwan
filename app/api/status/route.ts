// 혼잡 알림용: 한 구역의 최신 혼잡도 (DB 저장값, 키 불필요)

import { db } from "@/lib/db";

export async function GET(req: Request) {
  const area = new URL(req.url).searchParams.get("area");
  if (!area) return Response.json({ error: "area가 필요해요" }, { status: 400 });
  try {
    const sql = db();
    const rows = await sql<{ collected_at: Date; lvl: string | null; min: string | null; max: string | null; time: string | null }[]>`
      SELECT collected_at,
             data->'LIVE_PPLTN_STTS'->0->>'AREA_CONGEST_LVL' AS lvl,
             data->'LIVE_PPLTN_STTS'->0->>'AREA_PPLTN_MIN' AS min,
             data->'LIVE_PPLTN_STTS'->0->>'AREA_PPLTN_MAX' AS max,
             data->'LIVE_PPLTN_STTS'->0->>'PPLTN_TIME' AS time
      FROM latest WHERE area = ${area}`;
    const r = rows[0];
    if (!r) return Response.json({ error: "기록 없음" }, { status: 404 });
    return Response.json(
      { area, lvl: r.lvl, min: Number(r.min), max: Number(r.max), time: r.time, collectedAt: r.collected_at },
      { headers: { "Cache-Control": "public, max-age=60" } },
    );
  } catch {
    return Response.json({ error: "DB 오류" }, { status: 500 });
  }
}
