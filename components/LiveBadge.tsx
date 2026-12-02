// 실시간 표시: 마지막 수집이 몇 분 전인지 (서버에서 계산)

import { connection } from "next/server";
import { getLastCollect } from "@/lib/data";
import { currentTime } from "@/lib/games";

export default async function LiveBadge() {
  await connection();
  const last = await getLastCollect().catch(() => null);
  if (!last) return null;
  const mins = Math.max(0, Math.round((currentTime() - new Date(last.ran_at).getTime()) / 60000));
  const next = Math.max(0, 15 - (mins % 15));
  const color = mins <= 20 ? "bg-turf" : mins <= 40 ? "bg-[#e09a1a]" : "bg-flag";
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold">
      <span className="relative flex h-2.5 w-2.5">
        {mins <= 20 && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${color} opacity-60`} />}
        <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${color}`} />
      </span>
      실시간 · {mins === 0 ? "방금" : mins < 60 ? `${mins}분 전` : mins < 1440 ? `${Math.floor(mins / 60)}시간 전` : `${Math.floor(mins / 1440)}일 전`} 갱신
      <span className="hidden font-normal text-mute sm:inline">다음 수집 약 {next}분 후</span>
    </span>
  );
}
