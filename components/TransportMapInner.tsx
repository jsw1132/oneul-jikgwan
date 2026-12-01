"use client";

import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip } from "react-leaflet";

export type TransportMapData = {
  center: [number, number];
  stadium: string;
  stations: { name: string; line: string; lat: number; lng: number; color: string }[];
  parkings: { name: string; lat: number; lng: number; label: string; live: boolean }[];
  bikes: { name: string; lat: number; lng: number; bikes: number | null }[];
  roads: { name: string; idx: string; path: [number, number][] }[];
};

const ROAD_COLOR: Record<string, string> = { 원활: "#22c55e", 서행: "#f59e0b", 정체: "#ef4444" };

export default function TransportMapInner({ data }: { data: TransportMapData }) {
  return (
    <MapContainer center={data.center} zoom={15} scrollWheelZoom={false} className="h-full w-full">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {data.roads.map((r, i) => (
        <Polyline
          key={`r${i}`}
          positions={r.path}
          pathOptions={{ color: ROAD_COLOR[r.idx] ?? "#9ca3af", weight: 5, opacity: 0.8 }}
        >
          <Tooltip sticky>
            {r.name} · {r.idx}
          </Tooltip>
        </Polyline>
      ))}
      {data.bikes.map((b, i) => (
        <CircleMarker
          key={`b${i}`}
          center={[b.lat, b.lng]}
          radius={5}
          pathOptions={{ color: "#fff", weight: 1, fillColor: "#16a34a", fillOpacity: 0.9 }}
        >
          <Tooltip>
            🚲 {b.name} · {b.bikes ?? "-"}대
          </Tooltip>
        </CircleMarker>
      ))}
      {data.parkings.map((p, i) => (
        <CircleMarker
          key={`p${i}`}
          center={[p.lat, p.lng]}
          radius={7}
          pathOptions={{ color: "#fff", weight: 2, fillColor: p.live ? "#2563eb" : "#64748b", fillOpacity: 0.9 }}
        >
          <Tooltip>
            🅿️ {p.name} · {p.label}
          </Tooltip>
        </CircleMarker>
      ))}
      {data.stations.map((s, i) => (
        <CircleMarker
          key={`s${i}`}
          center={[s.lat, s.lng]}
          radius={9}
          pathOptions={{ color: "#fff", weight: 3, fillColor: s.color, fillOpacity: 1 }}
        >
          <Tooltip permanent direction="right" offset={[8, 0]}>
            <span className="text-xs font-semibold">
              {s.name} {s.line}호선
            </span>
          </Tooltip>
        </CircleMarker>
      ))}
      <CircleMarker
        center={data.center}
        radius={12}
        pathOptions={{ color: "#fff", weight: 3, fillColor: "#7c3aed", fillOpacity: 1 }}
      >
        <Tooltip permanent direction="top" offset={[0, -10]}>
          <span className="text-xs font-bold">🏟️ {data.stadium}</span>
        </Tooltip>
      </CircleMarker>
    </MapContainer>
  );
}
