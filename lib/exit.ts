// 퇴장 러시 실시간 판단 + "나갈까, 기다릴까?" 추천
// 경기 일정(예상 종료 시각) + 서울 실시간 데이터(지하철·버스 승하차, 인구 변화, 열차 도착, 도로 속도)

import type { GamePlan } from "./games";
import { num, type CityData } from "./seoul";
import type { Station } from "./transport";

export type Phase = "경기 없음" | "경기 전" | "입장 중" | "경기 중" | "경기 막바지" | "퇴장 러시" | "경기 끝";

export function phaseOf(p: GamePlan | null, now: number): Phase {
  if (!p) return "경기 없음";
  const s = p.start.getTime();
  const e = p.end.getTime();
  if (now < s - 90 * 60_000) return "경기 전";
  if (now < s) return "입장 중";
  if (now < e - 15 * 60_000) return "경기 중";
  if (now < e) return "경기 막바지";
  if (now < p.exitRush.to.getTime()) return "퇴장 러시";
  return "경기 끝";
}

function mid(o: CityData | undefined, a: string, b: string) {
  const x = num(o?.[a]);
  const y = num(o?.[b]);
  return x !== null && y !== null ? Math.round((x + y) / 2) : null;
}

export type Surge = {
  /** 최근 10분 탑승 인원 */
  board10: number | null;
  /** 최근 30분 평균의 10분 환산 */
  boardAvg10: number | null;
  /** 10분 탑승이 30분 평균보다 몇 배인지 */
  ratio: number | null;
};

/** 지하철·버스 "최근 10분 탑승"이 "최근 30분 평균"보다 얼마나 많은지 = 지금 막 몰리는 정도 */
export function surge(c: CityData | null, kind: "SUB" | "BUS"): Surge {
  const o = kind === "SUB" ? c?.LIVE_SUB_PPLTN : c?.LIVE_BUS_PPLTN;
  const b10 = mid(o, `${kind}_10WTHN_GTON_PPLTN_MIN`, `${kind}_10WTHN_GTON_PPLTN_MAX`);
  const b30 = mid(o, `${kind}_30WTHN_GTON_PPLTN_MIN`, `${kind}_30WTHN_GTON_PPLTN_MAX`);
  const avg10 = b30 !== null ? Math.round(b30 / 3) : null;
  // 30분 동안 탄 사람이 너무 적으면(10분당 20명 미만) 배수가 의미 없어서 표시하지 않는다
  const ratio = b10 !== null && avg10 && avg10 >= 20 ? Math.round((b10 / avg10) * 100) / 100 : null;
  return { board10: b10, boardAvg10: avg10, ratio };
}

export type ExitAdvice = {
  phase: Phase;
  verdict: "지금 나가세요" | "조금 기다리세요" | "미리 나가면 피할 수 있어요" | "끝까지 즐기세요" | "참고용";
  emoji: string;
  waitMin: number | null;
  reasons: string[];
  leaveAt: Date | null;
};

export function exitAdvice(input: {
  plan: GamePlan | null;
  now: number;
  city: CityData | null;
  stations: Station[];
  roadIdx: string | null;
  popChangePct: number | null;
  quietFood: string[];
}): ExitAdvice {
  const { plan, now, city } = input;
  const phase = phaseOf(plan, now);
  const sub = surge(city, "SUB");
  const bus = surge(city, "BUS");
  const nextTrain = input.stations
    .flatMap((s) => s.arrivals.map((a) => ({ station: s.name, line: s.line, ...a })))
    .filter((a) => a.sec !== null)
    .sort((a, b) => a.sec! - b.sec!)[0];
  const reasons: string[] = [];

  if (sub.ratio !== null)
    reasons.push(
      `🚇 최근 10분 지하철 탑승 ${sub.board10?.toLocaleString()}명 — 30분 평균의 ${sub.ratio}배${sub.ratio >= 1.5 ? " (몰리는 중)" : ""}`,
    );
  if (bus.ratio !== null)
    reasons.push(`🚌 최근 10분 버스 탑승 ${bus.board10?.toLocaleString()}명 — 30분 평균의 ${bus.ratio}배`);
  if (input.popChangePct !== null) reasons.push(`👥 1시간 전보다 주변 인구 ${input.popChangePct > 0 ? "+" : ""}${input.popChangePct}%`);
  if (input.roadIdx) reasons.push(`🛣️ 주변 도로 ${input.roadIdx}`);
  if (nextTrain)
    reasons.push(`⏱️ 가장 빠른 열차: ${nextTrain.station}역 ${nextTrain.line} ${nextTrain.terminal}행 ${Math.max(1, Math.round(nextTrain.sec! / 60))}분 후`);

  const rushing = (sub.ratio ?? 0) >= 1.5 || (bus.ratio ?? 0) >= 1.5 || input.roadIdx === "정체";
  const kill = input.quietFood.length ? ` 그동안 한산한 ${input.quietFood[0]} 업종에서 쉬어 가는 것도 좋아요.` : "";

  if (!plan || phase === "경기 없음") {
    return { phase, verdict: "참고용", emoji: "📊", waitMin: null, reasons, leaveAt: null };
  }
  if (phase === "경기 전" || phase === "입장 중" || phase === "경기 중") {
    return {
      phase,
      verdict: "끝까지 즐기세요",
      emoji: "🎉",
      waitMin: null,
      reasons: [
        `예상 종료 ${plan.end.toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false })} — 퇴장 러시는 그 뒤 약 ${Math.round((plan.exitRush.to.getTime() - plan.end.getTime()) / 60000)}분`,
        ...reasons,
      ],
      leaveAt: plan.exitRush.to,
    };
  }
  if (phase === "경기 막바지") {
    return {
      phase,
      verdict: "미리 나가면 피할 수 있어요",
      emoji: "🏃",
      waitMin: null,
      reasons: ["승부가 기울었다면 지금 나가면 퇴장 러시를 완전히 피해요. 끝까지 볼 거라면 끝나고 20분쯤 쉬었다 나가세요.", ...reasons],
      leaveAt: new Date(now),
    };
  }
  if (phase === "퇴장 러시") {
    const left = Math.max(5, Math.round((plan.exitRush.to.getTime() - now) / 60000));
    if (rushing || !nextTrain || (nextTrain.sec ?? 0) > 360) {
      return {
        phase,
        verdict: "조금 기다리세요",
        emoji: "⏳",
        waitMin: left,
        reasons: [`지금은 역과 도로가 가장 붐비는 시간이에요. 약 ${left}분 뒤에 나가면 훨씬 편해요.${kill}`, ...reasons],
        leaveAt: new Date(now + left * 60_000),
      };
    }
    return {
      phase,
      verdict: "지금 나가세요",
      emoji: "🚶",
      waitMin: 0,
      reasons: ["예상보다 몰림이 적고 곧 열차가 와요. 지금 출발하면 좋아요.", ...reasons],
      leaveAt: new Date(now),
    };
  }
  // 경기 끝 (러시 이후)
  return {
    phase,
    verdict: rushing ? "조금 기다리세요" : "지금 나가세요",
    emoji: rushing ? "⏳" : "🚶",
    waitMin: rushing ? 10 : 0,
    reasons: [rushing ? `아직 몰림이 남아 있어요. 10분만 더 기다려 보세요.${kill}` : "퇴장 러시가 지나갔어요. 편하게 이동하세요.", ...reasons],
    leaveAt: new Date(now + (rushing ? 10 : 0) * 60_000),
  };
}
