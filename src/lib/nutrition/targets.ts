import type { ActivityLevel, DailyTargets, Sex } from "@/lib/types";
import { clamp, round } from "@/lib/utils";

const ACTIVITY_MULTIPLIER: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

/** Mifflin-St Jeor basal metabolic rate (kcal/day). */
export function mifflinStJeorBMR(
  sex: Sex,
  weightKg: number,
  heightCm: number,
  age: number,
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === "male" ? base + 5 : base - 161;
}

export interface TargetInput {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number; // current weight
  activityLevel: ActivityLevel;
  goal?: "fat_loss_retain_muscle" | "maintain" | "gain";
}

/**
 * Compute daily nutrition + activity targets for fat loss while retaining muscle.
 * - Moderate deficit (~450 kcal, ~0.45 kg/week) — preserves muscle.
 * - High protein (2.0 g/kg) — the muscle-retention lever.
 * - Fat floor at 0.8 g/kg; carbs fill the remainder.
 */
export function computeTargets(input: TargetInput): DailyTargets {
  const { sex, age, heightCm, weightKg, activityLevel, goal = "fat_loss_retain_muscle" } =
    input;

  const bmr = mifflinStJeorBMR(sex, weightKg, heightCm, age);
  const tdee = bmr * ACTIVITY_MULTIPLIER[activityLevel];

  const deficitKcal = goal === "fat_loss_retain_muscle" ? 450 : goal === "gain" ? -250 : 0;
  // Never eat below BMR for a sustainable, muscle-sparing deficit.
  const kcal = Math.max(Math.round(tdee - deficitKcal), Math.round(bmr));

  const proteinPerKg = goal === "gain" ? 1.8 : 2.0;
  const proteinG = round(proteinPerKg * weightKg);
  const fatG = round(clamp(0.8 * weightKg, 0.6 * weightKg, (0.3 * kcal) / 9));

  const proteinKcal = proteinG * 4;
  const fatKcal = fatG * 9;
  const carbG = round(Math.max(0, (kcal - proteinKcal - fatKcal) / 4));

  const fiberG = round(clamp((kcal / 1000) * 14, 25, 45));
  const waterMl = Math.round(clamp(35 * weightKg, 2000, 4000));
  const steps = goal === "fat_loss_retain_muscle" ? 9000 : 7000;

  return {
    kcal,
    proteinG,
    carbG,
    fatG,
    fiberG,
    waterMl,
    steps,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    deficitKcal,
    proteinPerKg,
  };
}

/**
 * Estimate time to reach a target weight at the prescribed deficit.
 * ~7700 kcal per kg of fat.
 */
export function estimateTimeline(
  currentKg: number,
  targetKg: number,
  deficitKcal: number,
): { weeks: number; kgPerWeek: number } {
  const toLose = Math.max(0, currentKg - targetKg);
  const kgPerWeek = (deficitKcal * 7) / 7700;
  const weeks = kgPerWeek > 0 ? Math.ceil(toLose / kgPerWeek) : 0;
  return { weeks, kgPerWeek: round(kgPerWeek, 2) };
}
