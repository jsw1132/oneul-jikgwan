"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type CrowdPoint = {
  ts: number; // epoch ms
  actual?: number | null;
  forecast?: number | null;
  usual?: number | null;
};

function hhmm(ts: number) {
  return new Date(ts).toLocaleTimeString("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export default function CrowdChart({ data, now }: { data: CrowdPoint[]; now: number }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="ts"
            type="number"
            scale="time"
            domain={["dataMin", "dataMax"]}
            tickFormatter={hhmm}
            tick={{ fontSize: 11 }}
          />
          <YAxis
            tickFormatter={(v: number) => (v >= 10000 ? `${Math.round(v / 1000)}k` : v.toLocaleString())}
            tick={{ fontSize: 11 }}
            width={44}
          />
          <Tooltip
            labelFormatter={(v) => hhmm(Number(v))}
            formatter={(v, name) => [`${Number(v).toLocaleString()}명`, String(name)]}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <ReferenceLine x={now} stroke="#6366f1" strokeDasharray="4 4" label={{ value: "지금", fontSize: 11, fill: "#6366f1" }} />
          <Area
            type="monotone"
            dataKey="actual"
            name="실측 (수집 데이터)"
            stroke="#2563eb"
            fill="#93c5fd"
            fillOpacity={0.4}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="forecast"
            name="예측 (서울시 AI)"
            stroke="#f97316"
            strokeDasharray="6 4"
            dot={false}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="usual"
            name="평소 같은 시간"
            stroke="#9ca3af"
            dot={false}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
