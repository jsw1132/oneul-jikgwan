"use client";

import { useEffect, useState, type ReactNode } from "react";

export type TabItem = { id: string; label: string; content: ReactNode };

export default function Tabs({ items, initial }: { items: TabItem[]; initial?: string }) {
  const [active, setActive] = useState(
    initial && items.some((t) => t.id === initial) ? initial : items[0]?.id,
  );

  useEffect(() => {
    const fromHash = () => {
      const h = decodeURIComponent(window.location.hash.slice(1));
      if (items.some((t) => t.id === h)) setActive(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [items]);

  function pick(id: string) {
    setActive(id);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", id);
    url.hash = "";
    history.replaceState(history.state, "", url);
  }

  const cur = items.find((t) => t.id === active) ?? items[0];
  return (
    <div>
      <div
        role="tablist"
        aria-label="경기장 정보"
        className="sticky top-0 z-[500] -mx-4 flex gap-1 overflow-x-auto border-b border-line bg-paper/95 px-4 py-2 backdrop-blur"
      >
        {items.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={t.id === cur.id}
            onClick={() => pick(t.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              t.id === cur.id ? "bg-ink text-white" : "text-mute hover:bg-white hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mt-5 space-y-5">
        {cur.content}
      </div>
    </div>
  );
}
