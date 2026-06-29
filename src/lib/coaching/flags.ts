import type { DailyTargets, Macros } from "@/lib/types";
import { round } from "@/lib/utils";

export type FlagLevel = "good" | "warn" | "bad";

export interface Flag {
  level: FlagLevel;
  title: string;
  detail: string;
}

export interface DaySnapshot {
  consumed: Macros;
  sleepHours: number | null;
  steps: number | null;
  waterMl: number | null;
  workoutDone: boolean;
  scheduledLift: boolean;
}

/**
 * Rule-based daily feedback — instant, no API. This is the "what's right /
 * what's wrong" brain that runs on every log.
 */
export function evaluateDay(targets: DailyTargets, day: DaySnapshot): Flag[] {
  const flags: Flag[] = [];
  const { consumed } = day;

  // Protein — the muscle-retention lever, judged first.
  const proteinPct = targets.proteinG ? consumed.proteinG / targets.proteinG : 0;
  if (consumed.proteinG <= 0) {
    flags.push({
      level: "warn",
      title: "No protein logged yet",
      detail: `Aim for ${targets.proteinG} g today to protect muscle while losing fat.`,
    });
  } else if (proteinPct >= 0.9) {
    flags.push({
      level: "good",
      title: "Protein on point",
      detail: `${round(consumed.proteinG)} g / ${targets.proteinG} g — exactly what keeps muscle while the fat goes.`,
    });
  } else {
    flags.push({
      level: "warn",
      title: "Protein running low",
      detail: `${round(consumed.proteinG)} g / ${targets.proteinG} g. Add a high-protein source (paneer, eggs, curd, whey, chicken).`,
    });
  }

  // Calories vs target.
  if (consumed.kcal > 0) {
    const over = consumed.kcal - targets.kcal;
    if (over > 250) {
      flags.push({
        level: "bad",
        title: "Over your calorie target",
        detail: `${round(consumed.kcal)} kcal vs ${targets.kcal}. A surplus stalls fat loss — tighten portions or swap in lower-density foods.`,
      });
    } else if (consumed.kcal < targets.kcal * 0.7) {
      flags.push({
        level: "warn",
        title: "Eating quite low",
        detail: `${round(consumed.kcal)} kcal vs ${targets.kcal}. Too steep a deficit costs muscle and energy — don't undereat.`,
      });
    } else {
      flags.push({
        level: "good",
        title: "Calories in the deficit zone",
        detail: `${round(consumed.kcal)} kcal vs ${targets.kcal} — a clean, muscle-sparing deficit.`,
      });
    }
  }

  // Fiber.
  if (consumed.fiberG > 0 && consumed.fiberG < targets.fiberG * 0.6) {
    flags.push({
      level: "warn",
      title: "Low on fiber",
      detail: `${round(consumed.fiberG)} g / ${targets.fiberG} g. More veg & salad keeps you full and helps digestion.`,
    });
  }

  // Steps — biggest belly-fat lever.
  if (day.steps != null) {
    if (day.steps >= targets.steps) {
      flags.push({
        level: "good",
        title: "Step goal hit",
        detail: `${day.steps.toLocaleString()} steps — this is what quietly burns the belly fat.`,
      });
    } else if (day.steps < targets.steps * 0.5) {
      flags.push({
        level: "warn",
        title: "Low movement today",
        detail: `${day.steps.toLocaleString()} / ${targets.steps.toLocaleString()} steps. A 20-min walk closes most of the gap.`,
      });
    }
  }

  // Sleep — recovery & appetite control.
  if (day.sleepHours != null) {
    if (day.sleepHours < 6) {
      flags.push({
        level: "bad",
        title: "Short sleep",
        detail: `${day.sleepHours} h. Under 6 h spikes hunger and saps training — prioritise 7-8 h tonight.`,
      });
    } else if (day.sleepHours >= 7) {
      flags.push({
        level: "good",
        title: "Well rested",
        detail: `${day.sleepHours} h — recovery and appetite control are working for you.`,
      });
    }
  }

  // Hydration.
  if (day.waterMl != null && day.waterMl < targets.waterMl * 0.6) {
    flags.push({
      level: "warn",
      title: "Hydration low",
      detail: `${(day.waterMl / 1000).toFixed(1)} L / ${(targets.waterMl / 1000).toFixed(1)} L target.`,
    });
  }

  // Training.
  if (day.scheduledLift) {
    flags.push(
      day.workoutDone
        ? {
            level: "good",
            title: "Workout done",
            detail: "Resistance training logged — that's the signal that tells your body to keep muscle.",
          }
        : {
            level: "warn",
            title: "Today is a lifting day",
            detail: "Your scheduled session isn't logged yet. Even a short, hard session counts.",
          },
    );
  }

  return flags;
}

export function summarizeFlags(flags: Flag[]): { good: number; warn: number; bad: number } {
  return {
    good: flags.filter((f) => f.level === "good").length,
    warn: flags.filter((f) => f.level === "warn").length,
    bad: flags.filter((f) => f.level === "bad").length,
  };
}
