"use client";

import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, CircleMarker, Tooltip } from "react-leaflet";
import { useRouter } from "next/navigation";

export type MapPin = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  color: string;
  label: string;
  tooltip?: "top" | "bottom";
};

export default function StadiumMapInner({ pins }: { pins: MapPin[] }) {
  const router = useRouter();
  return (
    <MapContainer
      center={[37.535, 126.96]}
      zoom={11}
      scrollWheelZoom={false}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
      />
      {pins.map((p) => (
        <CircleMarker
          key={p.id}
          center={[p.lat, p.lng]}
          radius={13}
          pathOptions={{ color: "#fff", weight: 3, fillColor: p.color, fillOpacity: 0.95 }}
          eventHandlers={{ click: () => router.push(`/stadium/${p.id}`) }}
        >
          <Tooltip direction={p.tooltip ?? "top"} offset={[0, p.tooltip === "bottom" ? 10 : -10]} permanent>
            <span className="text-xs font-semibold">
              {p.name} · {p.label}
            </span>
          </Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
