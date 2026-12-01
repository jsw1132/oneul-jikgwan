"use client";

import {
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type XY = { x: number; y: number; label?: string };

export function ScatterPlot({
  data,
  xLabel,
  yLabel,
  color = "#6366f1",
  refY = 1,
}: {
  data: XY[];
  xLabel: string;
  yLabel: string;
  color?: string;
  refY?: number;
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            type="number"
            dataKey="x"
            name={xLabel}
            tick={{ fontSize: 11 }}
            label={{ value: xLabel, position: "insideBottom", offset: -8, fontSize: 11 }}
            domain={["auto", "auto"]}
          />
          <YAxis type="number" dataKey="y" name={yLabel} tick={{ fontSize: 11 }} width={40} domain={["auto", "auto"]} />
          <ReferenceLine y={refY} stroke="#9ca3af" strokeDasharray="4 4" />
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            formatter={(v, n) => [String(v), String(n)]}
            labelFormatter={() => ""}
          />
          <Scatter data={data} fill={color} fillOpacity={0.55} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
