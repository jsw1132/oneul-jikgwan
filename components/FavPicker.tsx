"use client";

// 내 팀 고르기: 고른 팀은 쿠키에 1년 저장되고, 빅매치 지수에 내 팀 가점이 붙는다

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import TeamBadge from "./TeamBadge";
import { setFavTeam } from "@/app/actions";
import { TEAM_GROUPS, team } from "@/lib/teams";

export default function FavPicker({ current }: { current: string | null }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  function choose(name: string | null) {
    setOpen(false);
    start(async () => {
      await setFavTeam(name);
      router.refresh();
    });
  }

  const t = current ? team(current) : null;
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold"
        style={t ? { borderColor: t.color, color: t.color, background: "white" } : { borderColor: "#e11d48", color: "#e11d48", background: "white" }}
      >
        {t ? <TeamBadge name={current!} size="xs" /> : "❤️"}
        {pending ? "적용 중…" : t ? `내 팀 ${t.name}` : "내 팀 고르기"}
      </button>
      {open && (
        <div className="absolute left-0 top-full z-[1000] mt-2 w-[min(92vw,560px)] rounded-2xl border border-line bg-white p-4 whitespace-normal shadow-xl">
          <p className="font-bold">❤️ 응원하는 팀을 골라주세요</p>
          <p className="mt-0.5 text-xs text-mute">
            내 팀 경기와, 내 팀 순위에 영향을 주는 경쟁 팀 경기의 빅매치 지수가 올라가요. 이 기기에만 저장돼요.
          </p>
          <div className="mt-3 max-h-[60vh] space-y-3 overflow-y-auto">
            {TEAM_GROUPS.map((g) => (
              <div key={g.sport}>
                <p className="text-xs font-semibold text-mute">
                  {g.emoji} {g.sport}
                </p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {[...g.seoul, ...g.others].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => choose(n)}
                      className={`inline-flex items-center gap-1 rounded-full border py-1 pl-1 pr-2.5 text-xs font-semibold hover:border-ink ${
                        n === current ? "border-ink bg-paper" : "border-line"
                      } ${g.seoul.includes(n) ? "" : "text-mute"}`}
                    >
                      <TeamBadge name={n} size="xs" />
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {current && (
            <button type="button" onClick={() => choose(null)} className="mt-3 text-xs font-semibold text-mute underline">
              내 팀 선택 해제
            </button>
          )}
        </div>
      )}
    </div>
  );
}
