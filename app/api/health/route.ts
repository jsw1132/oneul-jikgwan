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
