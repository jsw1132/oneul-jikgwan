import { db, ensureSchema } from "./db";
import { fetchCityData, toSnapshot } from "./seoul";
import { COLLECT_AREAS } from "./stadiums";

export type CollectResult = {
  ok: number;
  failed: number;
  detail: { area: string; congest?: string | null; saved?: boolean; error?: string }[];
};

export async function collectAll(source: string): Promise<CollectResult> {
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
    INSERT INTO collect_log (ok, failed, detail, source)
    VALUES (${ok}, ${failed}, ${sql.json(detail)}, ${source})`;

  return { ok, failed, detail };
}

export async function collectIfStale(source: string, minutes = 14) {
  await ensureSchema();
  const sql = db();
  const [last] = await sql<{ age: number | null }[]>`
    SELECT extract(epoch FROM now() - max(ran_at))::float / 60 AS age FROM collect_log`;
  if (last?.age !== null && last?.age !== undefined && last.age < minutes) return null;

  return sql.begin(async (tx) => {
    const [lock] = await tx<{ ok: boolean }[]>`SELECT pg_try_advisory_xact_lock(42001) AS ok`;
    if (!lock?.ok) return null;
    const [again] = await tx<{ age: number | null }[]>`
      SELECT extract(epoch FROM now() - max(ran_at))::float / 60 AS age FROM collect_log`;
    if (again?.age !== null && again?.age !== undefined && again.age < minutes) return null;
    return collectAll(source);
  });
}
