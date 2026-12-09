import { collectAll } from "@/lib/collect";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const source = request.headers.get("x-collect-source") ?? request.headers.get("user-agent")?.slice(0, 40) ?? "api";
  const result = await collectAll(source);
  return Response.json(result, { status: result.failed === result.detail.length ? 502 : 200 });
}
