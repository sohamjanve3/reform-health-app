import { db } from "@/lib/db";
import { getProgramDay, programDayForDate } from "@/lib/program/data";
import { checkAchievements } from "@/lib/motivation/engine";
import { addDaysISO, todayISO } from "@/lib/utils";

// Dev-only: wipe transactional data and seed ~14 days of realistic sample data
// so the dashboard, analytics and progress views can be verified end-to-end.

const VEG_MEALS = [
  { mealType: "breakfast", description: "Veg poha + 2 boiled eggs + black coffee", kcal: 420, proteinG: 22, carbG: 48, fatG: 14, fiberG: 6 },
  { mealType: "breakfast", description: "Greek yogurt bowl, oats, banana, peanut butter", kcal: 480, proteinG: 30, carbG: 55, fatG: 16, fiberG: 8 },
  { mealType: "lunch", description: "2 roti, dal, paneer bhurji, salad", kcal: 620, proteinG: 38, carbG: 60, fatG: 24, fiberG: 11 },
  { mealType: "lunch", description: "Grilled chicken breast, brown rice, veg", kcal: 560, proteinG: 52, carbG: 50, fatG: 14, fiberG: 7 },
  { mealType: "snack", description: "Whey shake + handful almonds", kcal: 260, proteinG: 28, carbG: 12, fatG: 11, fiberG: 3 },
  { mealType: "snack", description: "Sprouts chaat + buttermilk", kcal: 220, proteinG: 14, carbG: 30, fatG: 4, fiberG: 9 },
  { mealType: "dinner", description: "Tofu stir-fry + 1 roti + curd", kcal: 520, proteinG: 34, carbG: 42, fatG: 20, fiberG: 8 },
  { mealType: "dinner", description: "Rajma, jeera rice, salad", kcal: 560, proteinG: 22, carbG: 78, fatG: 12, fiberG: 14 },
];

function pick<T>(arr: T[], i: number): T {
  return arr[i % arr.length];
}

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return Response.json({ error: "Seeding is disabled in production." }, { status: 403 });
  }

  // Wipe transactional tables (keep Settings so the API key persists).
  await db.exerciseSet.deleteMany();
  await db.workoutSession.deleteMany();
  await db.mealEntry.deleteMany();
  await db.dailyLog.deleteMany();
  await db.bodyMetric.deleteMany();
  await db.weeklyReview.deleteMany();
  await db.achievement.deleteMany();
  await db.progressPhoto.deleteMany();
  await db.profile.deleteMany();

  await db.profile.create({
    data: {
      name: "Soham",
      sex: "male",
      age: 28,
      heightCm: 174,
      startWeightKg: 76,
      targetWeightKg: 67.5,
      activityLevel: "moderate",
      dietPrefs: "veg,egg,chicken",
      equipment: "full_gym",
    },
  });

  const DAYS = 14;
  for (let i = DAYS - 1; i >= 0; i--) {
    const date = addDaysISO(todayISO(), -i);
    const t = (DAYS - 1 - i) / (DAYS - 1); // 0 → 1 over time
    const weight = +(76 - 1.7 * t + (i % 2 === 0 ? 0.2 : -0.15)).toFixed(1);

    await db.dailyLog.create({
      data: {
        date,
        weightKg: weight,
        sleepHours: +(6.5 + (i % 3) * 0.5).toFixed(1),
        energy: 3 + (i % 3 === 0 ? 1 : i % 3 === 1 ? 2 : 0),
        burnout: 2 + (i % 4 === 0 ? 1 : 0),
        mood: 3 + (i % 2),
        steps: 6500 + ((i * 911) % 5000),
        waterMl: 2200 + ((i * 300) % 1400),
        notes: "",
      },
    });

    // 3 meals per day, varied.
    const dayMeals = [pick(VEG_MEALS, i), pick(VEG_MEALS, i + 2), pick(VEG_MEALS, i + 5)];
    for (const m of dayMeals) {
      await db.mealEntry.create({ data: { date, estimated: true, ...m } });
    }

    // Body metric every 3 days — waist trending down.
    if (i % 3 === 0) {
      await db.bodyMetric.create({
        data: { date, waistCm: +(93 - 3 * t).toFixed(1), chestCm: 100, armCm: 35 },
      });
    }

    // Log a workout on lifting days for the last 10 days.
    const pd = programDayForDate(date);
    if (pd.kind === "lift" && i <= 10) {
      const day = getProgramDay(pd.key)!;
      await db.workoutSession.create({
        data: {
          date,
          programDayKey: pd.key,
          title: day.title,
          completed: true,
          durationMin: 50,
          sets: {
            create: day.exercises.flatMap((ex, exIdx) =>
              Array.from({ length: ex.sets }, (_, sIdx) => ({
                exercise: ex.name,
                setNumber: sIdx + 1,
                targetReps: ex.reps,
                reps: 8 + (sIdx % 3),
                weightKg: 20 + exIdx * 5 + Math.round(t * 5),
                done: true,
              })),
            ),
          },
        },
      });
    }
  }

  await checkAchievements();

  const counts = {
    dailyLogs: await db.dailyLog.count(),
    meals: await db.mealEntry.count(),
    sessions: await db.workoutSession.count(),
    bodyMetrics: await db.bodyMetric.count(),
    achievements: await db.achievement.count(),
  };
  return Response.json({ ok: true, seeded: counts });
}
