"use client";

import dynamic from "next/dynamic";
import { useFreshMount } from "./useFreshMount";
import type { TransportMapData } from "./TransportMapInner";

const Inner = dynamic(() => import("./TransportMapInner"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-gray-100" />,
});

export default function TransportMap({ data }: { data: TransportMapData }) {
  const { ready, key } = useFreshMount();
  if (!ready) return <div className="h-full w-full animate-pulse bg-gray-100" />;
  return <Inner key={key} data={data} />;
}

export type { TransportMapData };
