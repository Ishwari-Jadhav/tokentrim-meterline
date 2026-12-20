"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LeverSavings } from "@/lib/cost-engine";
import { formatCurrency } from "@/lib/sample-workloads";

const LEVER_COLORS = [
  "#0f172a", // Downgrade
  "#4f46e5", // Caching
  "#0284c7", // Batch
  "#0d9488", // Routing
  "#059669", // Meterline 20%
];

interface LeverSavingsChartProps {
  leverSavings: LeverSavings;
}

export function LeverSavingsChart({ leverSavings }: LeverSavingsChartProps) {
  const chartData = [
    { name: "Downgrade", savings: Number(leverSavings.downgrade.toFixed(2)) },
    { name: "Caching", savings: Number(leverSavings.caching.toFixed(2)) },
    { name: "Batch", savings: Number(leverSavings.batch.toFixed(2)) },
    { name: "Routing", savings: Number(leverSavings.routing.toFixed(2)) },
    {
      name: "Meterline 20%",
      savings: Number(leverSavings.committedCapacity.toFixed(2)),
    },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold text-slate-950">
          Monthly Savings by Optimization Lever
        </h3>
        <span className="text-xs font-medium text-slate-600">
          Values are non-overlapping USD / month
        </span>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 16, left: 8, bottom: 8 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#e2e8f0"
              vertical={false}
            />
            <XAxis
              dataKey="name"
              tick={{ fill: "#334155", fontSize: 12, fontWeight: 500 }}
              axisLine={{ stroke: "#cbd5e1" }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(value: number) => `$${value}`}
              tick={{ fill: "#334155", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={68}
            />
            <Tooltip
              cursor={{ fill: "#f1f5f9" }}
              formatter={(value) => [
                formatCurrency(Number(value ?? 0), 2),
                "Monthly Savings",
              ]}
              contentStyle={{
                borderRadius: "0.75rem",
                border: "1px solid #cbd5e1",
                fontSize: "0.875rem",
                color: "#0f172a",
              }}
            />
            <Bar dataKey="savings" radius={[8, 8, 0, 0]} maxBarSize={68}>
              {chartData.map((entry, idx) => (
                <Cell
                  key={entry.name}
                  fill={LEVER_COLORS[idx % LEVER_COLORS.length]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-5">
        {chartData.map((item, idx) => (
          <div key={item.name} className="flex items-center gap-2 text-xs">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-sm"
              style={{ backgroundColor: LEVER_COLORS[idx] }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="truncate font-medium text-slate-700">{item.name}</p>
              <p className="font-semibold tabular-nums text-slate-950">
                {formatCurrency(item.savings)}/mo
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
