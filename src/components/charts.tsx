"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  ComposedChart,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Legend,
} from "recharts";
import type {
  WeightPoint,
  WaistPoint,
  NutritionPoint,
  TonnagePoint,
  SleepEnergyPoint,
} from "@/lib/analytics";

const COLORS = {
  accent: "#10b981",
  blue: "#3b82f6",
  amber: "#f59e0b",
  slate: "#94a3b8",
  red: "#ef4444",
};

const axis = { fontSize: 11, fill: COLORS.slate };
const md = (d: string) => d.slice(5);

function Empty({ label }: { label: string }) {
  return <div className="flex h-[200px] items-center justify-center text-sm text-muted">{label}</div>;
}

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--surface)",
  fontSize: 12,
};

export function WeightChart({ data, target }: { data: WeightPoint[]; target: number }) {
  if (data.length === 0) return <Empty label="Log your weight to see the trend." />;
  return (
    <ResponsiveContainer width="100%" height={210}>
      <LineChart data={data} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="date" tickFormatter={md} tick={axis} />
        <YAxis domain={["dataMin - 1", "dataMax + 1"]} tick={axis} />
        <Tooltip contentStyle={tooltipStyle} />
        <ReferenceLine y={target} stroke={COLORS.accent} strokeDasharray="4 4" label={{ value: "Goal", fontSize: 10, fill: COLORS.accent }} />
        <Line type="monotone" dataKey="weight" name="Weight" stroke={COLORS.slate} strokeWidth={1.5} dot={false} />
        <Line type="monotone" dataKey="ma7" name="7-day avg" stroke={COLORS.blue} strokeWidth={2.5} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function WaistChart({ data }: { data: WaistPoint[] }) {
  if (data.length === 0) return <Empty label="Log your waist weekly — your belly-fat KPI." />;
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="date" tickFormatter={md} tick={axis} />
        <YAxis domain={["dataMin - 2", "dataMax + 2"]} tick={axis} />
        <Tooltip contentStyle={tooltipStyle} />
        <Line type="monotone" dataKey="waist" name="Waist (cm)" stroke={COLORS.accent} strokeWidth={2.5} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function NutritionChart({ data, target }: { data: NutritionPoint[]; target: number }) {
  if (data.length === 0) return <Empty label="Log meals to track calorie adherence." />;
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={md} tick={axis} />
        <YAxis tick={axis} />
        <Tooltip contentStyle={tooltipStyle} />
        <ReferenceLine y={target} stroke={COLORS.red} strokeDasharray="4 4" label={{ value: "Target", fontSize: 10, fill: COLORS.red }} />
        <Bar dataKey="kcal" name="Calories" fill={COLORS.amber} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ProteinChart({ data, target }: { data: NutritionPoint[]; target: number }) {
  if (data.length === 0) return <Empty label="Log meals to track protein." />;
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={md} tick={axis} />
        <YAxis tick={axis} />
        <Tooltip contentStyle={tooltipStyle} />
        <ReferenceLine y={target} stroke={COLORS.accent} strokeDasharray="4 4" label={{ value: "Goal", fontSize: 10, fill: COLORS.accent }} />
        <Bar dataKey="protein" name="Protein (g)" fill={COLORS.accent} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TonnageChart({ data }: { data: TonnagePoint[] }) {
  if (data.length === 0) return <Empty label="Complete a workout to track training volume." />;
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 6, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={md} tick={axis} />
        <YAxis tick={axis} />
        <Tooltip contentStyle={tooltipStyle} />
        <Bar dataKey="tonnage" name="Volume (kg)" fill={COLORS.blue} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SleepEnergyChart({ data }: { data: SleepEnergyPoint[] }) {
  if (data.length === 0) return <Empty label="Log sleep & energy to spot patterns." />;
  return (
    <ResponsiveContainer width="100%" height={200}>
      <ComposedChart data={data} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={md} tick={axis} />
        <YAxis yAxisId="l" tick={axis} />
        <YAxis yAxisId="r" orientation="right" domain={[0, 5]} tick={axis} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Bar yAxisId="l" dataKey="sleep" name="Sleep (h)" fill={COLORS.blue} radius={[4, 4, 0, 0]} />
        <Line yAxisId="r" type="monotone" dataKey="energy" name="Energy (1-5)" stroke={COLORS.amber} strokeWidth={2.5} dot={{ r: 3 }} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
