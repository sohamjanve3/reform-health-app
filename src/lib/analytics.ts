import "server-only";
import { db } from "@/lib/db";
import { getTargets, sumMeals } from "@/lib/queries";
import { round } from "@/lib/utils";
import type { Profile } from "@prisma/client";

export interface WeightPoint {
  date: string;
  weight: number | null;
  ma7: number | null;
}
export interface WaistPoint {
  date: string;
  waist: number;
}
export interface NutritionPoint {
  date: string;
  kcal: number;
  protein: number;
}
export interface TonnagePoint {
  date: string;
  tonnage: number;
}
export interface SleepEnergyPoint {
  date: string;
  sleep: number | null;
  energy: number | null;
}

export interface Analytics {
  weight: WeightPoint[];
  waist: WaistPoint[];
  nutrition: NutritionPoint[];
  tonnage: TonnagePoint[];
  sleepEnergy: SleepEnergyPoint[];
  targets: { kcal: number; protein: number };
  adherence: { calorie: number; protein: number; days: number };
}

export async function getAnalytics(profile: Profile): Promise<Analytics> {
  const [logs, bodyMetrics, meals, sessions, targets] = await Promise.all([
    db.dailyLog.findMany({ orderBy: { date: "asc" } }),
    db.bodyMetric.findMany({ where: { waistCm: { not: null } }, orderBy: { date: "asc" } }),
    db.mealEntry.findMany({ orderBy: { date: "asc" } }),
    db.workoutSession.findMany({ include: { sets: true }, orderBy: { date: "asc" } }),
    getTargets(profile),
  ]);

  // Weight + 7-point moving average.
  const weighed = logs.filter((l) => l.weightKg != null);
  const weight: WeightPoint[] = weighed.map((l, i) => {
    const window = weighed.slice(Math.max(0, i - 6), i + 1).map((w) => w.weightKg!);
    const ma7 = window.reduce((a, b) => a + b, 0) / window.length;
    return { date: l.date, weight: round(l.weightKg!, 1), ma7: round(ma7, 2) };
  });

  const waist: WaistPoint[] = bodyMetrics.map((b) => ({ date: b.date, waist: round(b.waistCm!, 1) }));

  // Nutrition per day (last 21 days that have meals).
  const byDate = new Map<string, typeof meals>();
  for (const m of meals) {
    const arr = byDate.get(m.date) ?? [];
    arr.push(m);
    byDate.set(m.date, arr);
  }
  const nutrition: NutritionPoint[] = [...byDate.entries()]
    .map(([date, ms]) => {
      const s = sumMeals(ms);
      return { date, kcal: round(s.kcal), protein: round(s.proteinG) };
    })
    .slice(-21);

  // Training tonnage per completed-ish session (sum of weight × reps for done sets).
  const tonnage: TonnagePoint[] = sessions
    .map((sess) => {
      const t = sess.sets
        .filter((s) => s.done && s.weightKg && s.reps)
        .reduce((a, s) => a + s.weightKg! * s.reps!, 0);
      return { date: sess.date, tonnage: round(t) };
    })
    .filter((p) => p.tonnage > 0);

  const sleepEnergy: SleepEnergyPoint[] = logs
    .filter((l) => l.sleepHours != null || l.energy != null)
    .map((l) => ({ date: l.date, sleep: l.sleepHours, energy: l.energy }))
    .slice(-21);

  // Adherence: % of days within range over the nutrition window.
  const calorieHits = nutrition.filter((n) => n.kcal > 0 && n.kcal <= targets.kcal + 200).length;
  const proteinHits = nutrition.filter((n) => n.protein >= targets.proteinG * 0.9).length;
  const days = nutrition.length || 1;

  return {
    weight,
    waist,
    nutrition,
    tonnage,
    sleepEnergy,
    targets: { kcal: targets.kcal, protein: targets.proteinG },
    adherence: {
      calorie: Math.round((calorieHits / days) * 100),
      protein: Math.round((proteinHits / days) * 100),
      days: nutrition.length,
    },
  };
}
