import "server-only";
import { db } from "@/lib/db";
import { addDaysISO, todayISO } from "@/lib/utils";
import type { Profile } from "@prisma/client";

export interface MotivationState {
  logStreak: number;
  workoutsCompleted: number;
  kgLost: number;
  kgToGo: number;
  pctToGoal: number; // 0-100
  waistLostCm: number;
  nextMilestone: string | null;
}

/** Consecutive days (ending today or yesterday) with any log activity. */
export async function getLogStreak(): Promise<number> {
  const logs = await db.dailyLog.findMany({ select: { date: true } });
  const meals = await db.mealEntry.findMany({ select: { date: true } });
  const active = new Set<string>([...logs.map((l) => l.date), ...meals.map((m) => m.date)]);
  if (active.size === 0) return 0;

  // Allow the streak to count from today or yesterday (today may be unlogged so far).
  let cursor = active.has(todayISO()) ? todayISO() : addDaysISO(todayISO(), -1);
  let streak = 0;
  while (active.has(cursor)) {
    streak++;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}

export async function getMotivationState(profile: Profile): Promise<MotivationState> {
  const [logStreak, workoutsCompleted, latestWeight, waist] = await Promise.all([
    getLogStreak(),
    db.workoutSession.count({ where: { completed: true } }),
    db.dailyLog.findFirst({ where: { weightKg: { not: null } }, orderBy: { date: "desc" } }),
    db.bodyMetric.findMany({ where: { waistCm: { not: null } }, orderBy: { date: "asc" } }),
  ]);

  const current = latestWeight?.weightKg ?? profile.startWeightKg;
  const totalToLose = Math.max(0.1, profile.startWeightKg - profile.targetWeightKg);
  const kgLost = Math.max(0, profile.startWeightKg - current);
  const kgToGo = Math.max(0, current - profile.targetWeightKg);
  const pctToGoal = Math.min(100, Math.round((kgLost / totalToLose) * 100));

  const waistLostCm =
    waist.length >= 2 ? Math.max(0, (waist[0].waistCm ?? 0) - (waist[waist.length - 1].waistCm ?? 0)) : 0;

  let nextMilestone: string | null = null;
  if (kgToGo > 0) {
    const nextKg = Math.floor(kgLost) + 1;
    nextMilestone = `${(nextKg - kgLost).toFixed(1)} kg to your next milestone (-${nextKg} kg)`;
  } else {
    nextMilestone = "Goal weight reached — time to set the next target!";
  }

  return {
    logStreak,
    workoutsCompleted,
    kgLost: Math.round(kgLost * 10) / 10,
    kgToGo: Math.round(kgToGo * 10) / 10,
    pctToGoal,
    waistLostCm: Math.round(waistLostCm * 10) / 10,
    nextMilestone,
  };
}

interface EarnedBadge {
  key: string;
  title: string;
  description: string;
  icon: string;
}

/** Recompute earned badges and persist any newly-unlocked ones (idempotent). */
export async function checkAchievements(): Promise<void> {
  const profile = await db.profile.findFirst();
  if (!profile) return;

  const state = await getMotivationState(profile);
  const mealCount = await db.mealEntry.count();
  const earned: EarnedBadge[] = [];

  if (mealCount >= 1)
    earned.push({ key: "first_meal", title: "First Bite Logged", description: "You logged your first meal.", icon: "utensils" });

  for (const d of [3, 7, 14, 30]) {
    if (state.logStreak >= d)
      earned.push({ key: `streak_${d}`, title: `${d}-Day Streak`, description: `Logged ${d} days in a row.`, icon: "flame" });
  }
  for (const n of [1, 5, 10, 25, 50]) {
    if (state.workoutsCompleted >= n)
      earned.push({ key: `workouts_${n}`, title: `${n} Workout${n > 1 ? "s" : ""}`, description: `Completed ${n} training sessions.`, icon: "dumbbell" });
  }
  for (let kg = 1; kg <= Math.floor(state.kgLost); kg++) {
    earned.push({ key: `kg_${kg}`, title: `-${kg} kg`, description: `Down ${kg} kg from your start weight.`, icon: "trending-down" });
  }
  for (const cm of [2, 4, 6, 8]) {
    if (state.waistLostCm >= cm)
      earned.push({ key: `waist_${cm}`, title: `-${cm} cm Waist`, description: `Your waist is down ${cm} cm — that's belly fat leaving.`, icon: "ruler" });
  }
  if (state.kgToGo <= 0 && state.kgLost > 0)
    earned.push({ key: "goal_reached", title: "Goal Reached", description: "You hit your target weight. Incredible.", icon: "medal" });

  if (earned.length === 0) return;
  // SQLite's createMany doesn't support skipDuplicates, so only insert new keys.
  const existing = await db.achievement.findMany({ select: { key: true } });
  const existingKeys = new Set(existing.map((e) => e.key));
  const fresh = earned.filter((e) => !existingKeys.has(e.key));
  if (fresh.length === 0) return;
  await db.achievement.createMany({
    data: fresh.map((e) => ({ key: e.key, title: e.title, description: e.description, icon: e.icon })),
  });
}
