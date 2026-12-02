"use client";

import dynamic from "next/dynamic";
import { useFreshMount } from "./useFreshMount";
import type { MapPin } from "./StadiumMapInner";

// Leaflet은 브라우저에서만 동작하므로 서버 렌더링을 끈다
const Inner = dynamic(() => import("./StadiumMapInner"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-gray-100" />,
});

export default function StadiumMap({ pins }: { pins: MapPin[] }) {
  const { ready, key } = useFreshMount();
  if (!ready) return <div className="h-full w-full animate-pulse bg-gray-100" />;
  return <Inner key={key} pins={pins} />;
}

export type { MapPin };
