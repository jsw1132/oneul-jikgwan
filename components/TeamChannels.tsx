// 홈팀 공식 채널 링크 (확인한 주소만, 나머지는 검색 링크)

import TeamBadge from "./TeamBadge";
import { TEAM_LINKS, team, teamSearchUrl } from "@/lib/teams";

const BTN = "inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold hover:border-ink";

export default function TeamChannels({ teams }: { teams: string[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {teams.map((n) => {
        const t = team(n);
        const l = TEAM_LINKS[t.name] ?? {};
        const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
        return (
          <div key={n} className="flex items-center gap-3 rounded-xl p-3" style={{ background: `color-mix(in srgb, ${t.color} 8%, white)` }}>
            <TeamBadge name={n} size="md" />
            <div className="min-w-0">
              <p className="font-bold">{t.name}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {l.instagram && (
                  <a href={l.instagram} {...ext} className={BTN}>
                    📸 인스타그램
                  </a>
                )}
                {l.youtube && (
                  <a href={l.youtube} {...ext} className={BTN}>
                    ▶️ 유튜브
                  </a>
                )}
                {l.home && (
                  <a href={l.home} {...ext} className={BTN}>
                    🏠 홈페이지
                  </a>
                )}
                {!l.instagram && (
                  <a href={teamSearchUrl(t.name)} {...ext} className={`${BTN} text-mute`}>
                    🔎 공식 SNS 찾기
                  </a>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
