"use client";

import { useEffect, useState } from "react";

export function useFreshMount() {
  const [state, setState] = useState({ ready: false, key: 0 });
  useEffect(() => {
    const id = requestAnimationFrame(() => setState((s) => ({ ready: true, key: s.key + 1 })));
    return () => {
      cancelAnimationFrame(id);
      setState((s) => ({ ready: false, key: s.key }));
    };
  }, []);
  return state;
}
