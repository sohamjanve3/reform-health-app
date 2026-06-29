import { db } from "@/lib/db";
import { todayISO } from "@/lib/utils";

/** Download a full JSON backup of all data (excludes the API key). */
export async function GET() {
  const [profile, dailyLogs, meals, sessions, sets, bodyMetrics, reviews, achievements, photos] =
    await Promise.all([
      db.profile.findFirst(),
      db.dailyLog.findMany(),
      db.mealEntry.findMany(),
      db.workoutSession.findMany(),
      db.exerciseSet.findMany(),
      db.bodyMetric.findMany(),
      db.weeklyReview.findMany(),
      db.achievement.findMany(),
      db.progressPhoto.findMany(),
    ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    profile,
    dailyLogs,
    meals,
    sessions,
    sets,
    bodyMetrics,
    reviews,
    achievements,
    photos,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="reform-backup-${todayISO()}.json"`,
    },
  });
}
