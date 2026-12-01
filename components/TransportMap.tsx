"use client";

import dynamic from "next/dynamic";
import type { TransportMapData } from "./TransportMapInner";

const Inner = dynamic(() => import("./TransportMapInner"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-gray-100" />,
});

export default function TransportMap({ data }: { data: TransportMapData }) {
  return <Inner data={data} />;
}

export type { TransportMapData };
