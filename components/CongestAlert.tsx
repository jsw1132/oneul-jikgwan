"use client";

// 34. 혼잡 알림: 이 페이지를 열어둔 동안 5분마다 혼잡도를 확인해서 조건이 맞으면 브라우저 알림

import { useEffect, useRef, useState } from "react";

const LEVELS = ["여유", "보통", "약간 붐빔", "붐빔"];
const RULES = [
  { id: "calm", label: "🟢 '여유'가 되면", test: (l: string) => l === "여유" },
  { id: "ok", label: "🟡 '보통' 이하가 되면", test: (l: string) => LEVELS.indexOf(l) <= 1 },
  { id: "busy", label: "🟠 '약간 붐빔' 이상이 되면", test: (l: string) => LEVELS.indexOf(l) >= 2 },
  { id: "jam", label: "🔴 '붐빔'이 되면", test: (l: string) => l === "붐빔" },
];

type Saved = { rule: string; arrive: boolean; on: boolean };

function load(key: string): Saved | null {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as Saved) : null;
  } catch {
    return null;
  }
}
function save(key: string, v: Saved) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    // 저장이 안 되는 환경이면 이번 방문 동안만 동작
  }
}

export default function CongestAlert({
  area,
  stadium,
  current,
  arrive,
}: {
  area: string;
  stadium: string;
  current: string | null;
  /** 다음 경기 추천 도착 시각 (ISO) + 경기 이름 */
  arrive: { at: string; label: string } | null;
}) {
  const key = `oj-alert-${area}`;
  const [rule, setRule] = useState("calm");
  const [withArrive, setWithArrive] = useState(true);
  const [on, setOn] = useState(false);
  const [level, setLevel] = useState<string | null>(current);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [perm, setPerm] = useState<string>("default");
  const lastMatch = useRef<boolean | null>(null);
  const arriveSent = useRef(false);

  // 저장된 설정 불러오기 (브라우저에서만)
  useEffect(() => {
    const s = load(key);
    const p = typeof Notification === "undefined" ? "unsupported" : Notification.permission;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 처음 한 번 브라우저 저장값을 반영
    setPerm(p);
    if (s) {
      setRule(s.rule);
      setWithArrive(s.arrive);
      setOn(s.on);
    }
  }, [key]);

  function notify(title: string, body: string) {
    setBanner(`${title} — ${body}`);
    try {
      if (typeof Notification !== "undefined" && Notification.permission === "granted") new Notification(title, { body });
    } catch {
      // 일부 모바일 브라우저는 페이지에서 직접 알림을 띄울 수 없음 → 화면 배너만
    }
  }

  // 켜져 있는 동안 5분마다 혼잡도 확인 + 1분마다 도착 시각 확인
  useEffect(() => {
    if (!on) return;
    const r = RULES.find((x) => x.id === rule) ?? RULES[0];
    async function check() {
      try {
        const res = await fetch(`/api/status?area=${encodeURIComponent(area)}`, { cache: "no-store" });
        if (!res.ok) return;
        const d = (await res.json()) as { lvl: string | null; min: number; max: number };
        if (!d.lvl) return;
        setLevel(d.lvl);
        setCheckedAt(new Date().toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false }));
        const match = r.test(d.lvl);
        // 조건이 '새로' 맞았을 때만 알림 (같은 상태로 반복 알림하지 않음)
        if (match && lastMatch.current !== true) {
          notify(`${stadium} 지금 '${d.lvl}'`, `약 ${d.min.toLocaleString()}~${d.max.toLocaleString()}명 · 설정: ${r.label.replace(/^\S+ /, "")}`);
        }
        lastMatch.current = match;
      } catch {
        // 네트워크 오류는 다음 확인 때 다시
      }
    }
    function arriveCheck() {
      if (!withArrive || !arrive || arriveSent.current) return;
      const left = new Date(arrive.at).getTime() - Date.now();
      if (left <= 30 * 60_000 && left > -10 * 60_000) {
        arriveSent.current = true;
        notify(`⏰ ${arrive.label}`, "추천 도착 시각 30분 전이에요. 지금 출발하세요!");
      }
    }
    check();
    arriveCheck();
    const a = setInterval(check, 5 * 60_000);
    const b = setInterval(arriveCheck, 60_000);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, [on, rule, withArrive, area, stadium, arrive]);

  async function toggle() {
    const next = !on;
    if (next && typeof Notification !== "undefined" && Notification.permission === "default") {
      try {
        setPerm(await Notification.requestPermission());
      } catch {
        // 권한 요청이 막힌 환경
      }
    }
    lastMatch.current = null;
    arriveSent.current = false;
    setOn(next);
    save(key, { rule, arrive: withArrive, on: next });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {RULES.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => {
              setRule(r.id);
              lastMatch.current = null;
              save(key, { rule: r.id, arrive: withArrive, on });
            }}
            className={`rounded-full border px-3 py-1.5 text-sm ${rule === r.id ? "border-indigo-600 bg-indigo-600 text-white" : "border-gray-200 bg-white hover:bg-gray-50"}`}
          >
            {r.label}
          </button>
        ))}
      </div>
      {arrive && (
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={withArrive}
            onChange={(e) => {
              setWithArrive(e.target.checked);
              save(key, { rule, arrive: e.target.checked, on });
            }}
          />
          다음 경기({arrive.label}) 추천 도착 30분 전에도 알려주기
        </label>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          className={`rounded-xl px-4 py-2 text-sm font-bold ${on ? "bg-gray-800 text-white" : "bg-indigo-600 text-white hover:bg-indigo-700"}`}
        >
          {on ? "🔕 알림 끄기" : "🔔 알림 켜기"}
        </button>
        <span className="text-sm text-gray-600">
          지금 <b>{level ?? "-"}</b>
          {on && checkedAt ? ` · ${checkedAt} 확인 · 5분마다 확인 중` : ""}
        </span>
      </div>
      {perm === "denied" && <p className="text-xs text-red-600">브라우저 알림이 차단돼 있어요. 화면 배너로만 알려드려요.</p>}
      {perm === "unsupported" && <p className="text-xs text-gray-500">이 브라우저는 알림을 지원하지 않아 화면 배너로 알려드려요.</p>}
      {banner && (
        <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-900">
          🔔 {banner}
          <button type="button" className="ml-2 text-xs underline" onClick={() => setBanner(null)}>
            닫기
          </button>
        </p>
      )}
      <p className="text-xs text-gray-400">이 페이지를 열어둔 동안 서울 실시간 데이터(15분마다 갱신)를 확인해서 알려드려요. 설정은 이 브라우저에 저장돼요.</p>
    </div>
  );
}
