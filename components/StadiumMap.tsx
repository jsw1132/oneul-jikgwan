"use client";

import dynamic from "next/dynamic";
import { useFreshMount } from "./useFreshMount";
import type { MapPin } from "./StadiumMapInner";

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
