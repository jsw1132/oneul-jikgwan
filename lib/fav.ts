// 내 팀(좋아하는 팀): 브라우저 쿠키에 저장해서 서버가 점수를 계산할 때 쓴다

import { cookies } from "next/headers";
import { isTeam } from "./teams";

export const FAV_COOKIE = "fav";

export async function getFav(): Promise<string | null> {
  const raw = (await cookies()).get(FAV_COOKIE)?.value;
  if (!raw) return null;
  try {
    const name = decodeURIComponent(raw);
    return isTeam(name) ? name : null;
  } catch {
    return null;
  }
}
