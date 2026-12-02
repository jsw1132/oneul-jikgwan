"use client";

import { useEffect, useState } from "react";

/**
 * Next 16은 뒤로가기를 빠르게 하려고 이전 화면을 숨겨 두었다가 다시 보여준다(React Activity).
 * Leaflet 지도는 같은 칸에 두 번 붙으면 오류가 나서, 다시 보일 때마다 새 지도로 갈아 끼운다.
 * 반환값: 지금 그려도 되는지, 새로 그릴 때 쓸 key
 */
export function useFreshMount() {
  const [state, setState] = useState({ ready: false, key: 0 });
  useEffect(() => {
    // 다음 프레임에 그려서, 숨겨졌던 이전 지도가 완전히 정리된 뒤 새로 만든다
    const id = requestAnimationFrame(() => setState((s) => ({ ready: true, key: s.key + 1 })));
    return () => {
      cancelAnimationFrame(id);
      setState((s) => ({ ready: false, key: s.key }));
    };
  }, []);
  return state;
}
