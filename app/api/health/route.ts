// 상태 점검: 마지막 성공 수집이 40분 안이면 200, 아니면 503 (외부 감시 서비스용)

import { getLastCollect } from "@/lib/data";

export async function GET() {
  try {
    const last = await getLastCollect();
    const ageMin = last ? Math.round((Date.now() - new Date(last.ran_at).getTime()) / 60000) : null;
    const ok = last !== null && ageMin !== null && ageMin <= 40 && last.ok > 0;
    return Response.json(
      { ok, lastCollect: last?.ran_at ?? null, minutesAgo: ageMin, areasOk: last?.ok ?? 0, areasFailed: last?.failed ?? 0, source: last?.source ?? null },
      { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ ok: false, error: "DB 연결 실패" }, { status: 503 });
  }
}
