// 데이터 수집 엔드포인트
// GitHub Actions 스케줄러가 15분마다 이 주소를 호출한다.
// 호출 시 헤더 Authorization: Bearer <CRON_SECRET> 가 필요하다.

import { db, ensureSchema } from "@/lib/db";
import { fetchCityData, toSnapshot } from "@/lib/seoul";
import { COLLECT_AREAS } from "@/lib/stadiums";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  await ensureSchema();
  const sql = db();

  const results = await Promise.allSettled(
    COLLECT_AREAS.map(async (area) => {
      const city = await fetchCityData(area);
      const snap = toSnapshot(area, city);

      await sql`
        INSERT INTO latest (area, collected_at, data)
        VALUES (${area}, now(), ${sql.json(city)})
        ON CONFLICT (area) DO UPDATE
        SET collected_at = EXCLUDED.collected_at, data = EXCLUDED.data`;

      const inserted = await sql`
        INSERT INTO snapshots ${sql({ ...snap, fcst: snap.fcst ? sql.json(snap.fcst) : null })}
        ON CONFLICT (area, ppltn_time) DO NOTHING
        RETURNING id`;

      return { area, congest: snap.congest_lvl, saved: inserted.length > 0 };
    }),
  );

  const detail = results.map((r, i) =>
    r.status === "fulfilled"
      ? r.value
      : { area: COLLECT_AREAS[i], error: String(r.reason?.message ?? r.reason) },
  );
  const ok = results.filter((r) => r.status === "fulfilled").length;
  const failed = results.length - ok;

  await sql`
    INSERT INTO collect_log (ok, failed, detail)
    VALUES (${ok}, ${failed}, ${sql.json(detail)})`;

  return Response.json({ ok, failed, detail }, { status: failed === results.length ? 502 : 200 });
}
