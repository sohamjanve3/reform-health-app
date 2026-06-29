import "server-only";
import { db } from "@/lib/db";
import { computeTargets, estimateTimeline } from "@/lib/nutrition/targets";
import { programDayForDate } from "@/lib/program/data";
import type { ActivityLevel, DailyTargets, Macros, Sex } from "@/lib/types";
import { todayISO } from "@/lib/utils";
import { Prisma, type MealEntry, type Profile } from "@prisma/client";

type SessionWithSets = Prisma.WorkoutSessionGetPayload<{ include: { sets: true } }>;

export async function getProfile(): Promise<Profile | null> {
  return db.profile.findFirst({ orderBy: { id: "asc" } });
}

/** Most recent logged weight, falling back to the profile's start weight. */
export async function getCurrentWeight(profile: Profile): Promise<number> {
  const latest = await db.dailyLog.findFirst({
    where: { weightKg: { not: null } },
    orderBy: { date: "desc" },
  });
  return latest?.weightKg ?? profile.startWeightKg;
}

export async function getTargets(profile: Profile): Promise<DailyTargets> {
  const weightKg = await getCurrentWeight(profile);
  return computeTargets({
    sex: profile.sex as Sex,
    age: profile.age,
    heightCm: profile.heightCm,
    weightKg,
    activityLevel: profile.activityLevel as ActivityLevel,
    goal: profile.goal as "fat_loss_retain_muscle",
  });
}

export function sumMeals(meals: Pick<MealEntry, "kcal" | "proteinG" | "carbG" | "fatG" | "fiberG">[]): Macros {
  return meals.reduce<Macros>(
    (acc, m) => ({
      kcal: acc.kcal + (m.kcal ?? 0),
      proteinG: acc.proteinG + (m.proteinG ?? 0),
      carbG: acc.carbG + (m.carbG ?? 0),
      fatG: acc.fatG + (m.fatG ?? 0),
      fiberG: acc.fiberG + (m.fiberG ?? 0),
    }),
    { kcal: 0, proteinG: 0, carbG: 0, fatG: 0, fiberG: 0 },
  );
}

export interface DayData {
  date: string;
  log: Awaited<ReturnType<typeof db.dailyLog.findUnique>>;
  meals: MealEntry[];
  consumed: Macros;
  session: SessionWithSets | null;
  bodyMetric: Awaited<ReturnType<typeof db.bodyMetric.findUnique>>;
}

export async function getDayData(date: string = todayISO()): Promise<DayData> {
  const [log, meals, session, bodyMetric] = await Promise.all([
    db.dailyLog.findUnique({ where: { date } }),
    db.mealEntry.findMany({ where: { date }, orderBy: { createdAt: "asc" } }),
    db.workoutSession.findFirst({ where: { date }, include: { sets: true } }),
    db.bodyMetric.findUnique({ where: { date } }),
  ]);
  return { date, log, meals, consumed: sumMeals(meals), session, bodyMetric };
}

/** Timeline estimate to target weight at the current deficit. */
export async function getTimeline(profile: Profile) {
  const targets = await getTargets(profile);
  const current = await getCurrentWeight(profile);
  return {
    ...estimateTimeline(current, profile.targetWeightKg, targets.deficitKcal),
    current,
    target: profile.targetWeightKg,
  };
}

export { programDayForDate };
