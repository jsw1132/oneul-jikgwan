"use server";

import { cookies } from "next/headers";
import { FAV_COOKIE } from "@/lib/fav";
import { isTeam } from "@/lib/teams";

export async function setFavTeam(name: string | null) {
  const jar = await cookies();
  if (name && isTeam(name)) {
    jar.set(FAV_COOKIE, name, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  } else {
    jar.delete(FAV_COOKIE);
  }
}
