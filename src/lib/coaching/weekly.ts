import "server-only";
import { db } from "@/lib/db";
import { getTargets, sumMeals } from "@/lib/queries";
import { addDaysISO, round, todayISO, weekStartISO } from "@/lib/utils";
import type { Profile } from "@prisma/client";

export interface WeeklyStats {
  weekStart: string;
  daysLogged: number;
  workouts: number;
  avgKcal: number | null;
  avgProtein: number | null;
  avgSteps: number | null;
  avgSleep: number | null;
  weightChange: number | null;
  waistChange: number | null;
  proteinTarget: number;
  kcalTarget: number;
}

/** Compute stats over the trailing 7 days ending today. */
export async function getWeeklyStats(profile: Profile): Promise<WeeklyStats> {
  const end = todayISO();
  const start = addDaysISO(end, -6);

  const [logs, meals, sessions, waistMetrics, targets] = await Promise.all([
    db.dailyLog.findMany({ where: { date: { gte: start, lte: end } }, orderBy: { date: "asc" } }),
    db.mealEntry.findMany({ where: { date: { gte: start, lte: end } } }),
    db.workoutSession.count({ where: { date: { gte: start, lte: end }, completed: true } }),
    db.bodyMetric.findMany({ where: { date: { gte: start, lte: end }, waistCm: { not: null } }, orderBy: { date: "asc" } }),
    getTargets(profile),
  ]);

  const mealDates = new Set(meals.map((m) => m.date));
  const logDates = new Set([...logs.map((l) => l.date), ...mealDates]);

  // Per-day meal totals.
  const byDate = new Map<string, typeof meals>();
  for (const m of meals) {
    const arr = byDate.get(m.date) ?? [];
    arr.push(m);
    byDate.set(m.date, arr);
  }
  const dayTotals = [...byDate.values()].map((ms) => sumMeals(ms));
  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);

  const weights = logs.filter((l) => l.weightKg != null).map((l) => l.weightKg!);
  const steps = logs.filter((l) => l.steps != null).map((l) => l.steps!);
  const sleep = logs.filter((l) => l.sleepHours != null).map((l) => l.sleepHours!);

  return {
    weekStart: weekStartISO(end),
    daysLogged: logDates.size,
    workouts: sessions,
    avgKcal: dayTotals.length ? round(avg(dayTotals.map((d) => d.kcal))!) : null,
    avgProtein: dayTotals.length ? round(avg(dayTotals.map((d) => d.proteinG))!) : null,
    avgSteps: steps.length ? round(avg(steps)!) : null,
    avgSleep: sleep.length ? round(avg(sleep)!, 1) : null,
    weightChange: weights.length >= 2 ? round(weights[weights.length - 1] - weights[0], 1) : null,
    waistChange:
      waistMetrics.length >= 2
        ? round(waistMetrics[waistMetrics.length - 1].waistCm! - waistMetrics[0].waistCm!, 1)
        : null,
    proteinTarget: targets.proteinG,
    kcalTarget: targets.kcal,
  };
}

export function statsToPayload(profile: Profile, s: WeeklyStats): string {
  return [
    `User goal: ${profile.startWeightKg}kg → ${profile.targetWeightKg}kg, prioritising belly fat then muscle retention. Diet: ${profile.dietPrefs}.`,
    `Targets: ${s.kcalTarget} kcal, ${s.proteinTarget} g protein/day.`,
    `This week (7 days):`,
    `- Days logged: ${s.daysLogged}/7`,
    `- Workouts completed: ${s.workouts}`,
    `- Avg calories: ${s.avgKcal ?? "n/a"} kcal`,
    `- Avg protein: ${s.avgProtein ?? "n/a"} g`,
    `- Avg steps: ${s.avgSteps ?? "n/a"}`,
    `- Avg sleep: ${s.avgSleep ?? "n/a"} h`,
    `- Weight change: ${s.weightChange ?? "n/a"} kg`,
    `- Waist change: ${s.waistChange ?? "n/a"} cm`,
  ].join("\n");
}

/** Rules-based review used when no LLM key is configured. */
export function fallbackReview(s: WeeklyStats): string {
  const lines: string[] = [];
  if (s.waistChange != null && s.waistChange < 0)
    lines.push(`Your waist is down ${Math.abs(s.waistChange)} cm — that's exactly the belly-fat progress that matters most.`);
  if (s.weightChange != null)
    lines.push(
      s.weightChange < 0
        ? `Weight is down ${Math.abs(s.weightChange)} kg this week — a clean, sustainable rate.`
        : `Weight is flat/up ${s.weightChange} kg. Judge by your waist and 7-day average, not single readings.`,
    );
  lines.push(`You completed ${s.workouts} workout${s.workouts === 1 ? "" : "s"} and logged ${s.daysLogged}/7 days.`);

  const fixes: string[] = [];
  if (s.avgProtein != null && s.avgProtein < s.proteinTarget * 0.9)
    fixes.push(`Push protein up to ${s.proteinTarget} g/day — you averaged ${s.avgProtein} g.`);
  if (s.avgSteps != null && s.avgSteps < 8000) fixes.push(`Add a daily walk — steps averaged ${s.avgSteps}.`);
  if (s.avgSleep != null && s.avgSleep < 7) fixes.push(`Aim for 7-8 h sleep — you averaged ${s.avgSleep} h.`);
  if (s.workouts < 3) fixes.push(`Get at least 3-4 lifting sessions in to protect muscle.`);

  return (
    lines.join(" ") +
    (fixes.length ? `\n\nThis week's focus:\n` + fixes.map((f) => `• ${f}`).join("\n") : `\n\nKeep doing exactly what you're doing.`)
  );
}
