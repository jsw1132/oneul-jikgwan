// 데이터 수집 엔드포인트
// 예약 호출(GitHub Actions, cron-job.org 등)이 약 15분마다 이 주소를 부른다.
// 호출 시 헤더 Authorization: Bearer <CRON_SECRET> 가 필요하다.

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
