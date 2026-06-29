"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { estimateMealMacros, generateWeeklyReview } from "@/lib/llm";
import { getProgramDay } from "@/lib/program/data";
import { checkAchievements } from "@/lib/motivation/engine";
import { getWeeklyStats, statsToPayload, fallbackReview } from "@/lib/coaching/weekly";
import { todayISO } from "@/lib/utils";

function num(v: FormDataEntryValue | null): number | null {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function str(v: FormDataEntryValue | null): string {
  return typeof v === "string" ? v.trim() : "";
}

// ---------- Profile ----------

export async function saveProfile(formData: FormData) {
  const data = {
    name: str(formData.get("name")),
    sex: str(formData.get("sex")) || "male",
    age: num(formData.get("age")) ?? 30,
    heightCm: num(formData.get("heightCm")) ?? 170,
    startWeightKg: num(formData.get("startWeightKg")) ?? 74.4,
    targetWeightKg: num(formData.get("targetWeightKg")) ?? 67,
    activityLevel: str(formData.get("activityLevel")) || "moderate",
    dietPrefs: formData.getAll("dietPrefs").map(String).join(",") || "veg,egg,chicken",
    equipment: str(formData.get("equipment")) || "full_gym",
  };

  const existing = await db.profile.findFirst();
  if (existing) {
    await db.profile.update({ where: { id: existing.id }, data });
  } else {
    await db.profile.create({ data });
    // Seed the start weight as the first body-weight datapoint.
    await db.dailyLog.upsert({
      where: { date: todayISO() },
      create: { date: todayISO(), weightKg: data.startWeightKg },
      update: {},
    });
  }
  revalidatePath("/", "layout");
  redirect("/");
}

// ---------- LLM settings ----------

export async function saveSettings(formData: FormData) {
  const data = {
    llmProvider: str(formData.get("llmProvider")) || "anthropic",
    llmModel: str(formData.get("llmModel")) || "claude-opus-4-8",
    llmApiKey: str(formData.get("llmApiKey")),
  };
  const existing = await db.settings.findFirst();
  if (existing) {
    // Keep the existing key if the field is left blank (so it isn't wiped).
    const llmApiKey = data.llmApiKey || existing.llmApiKey;
    await db.settings.update({ where: { id: existing.id }, data: { ...data, llmApiKey } });
  } else {
    await db.settings.create({ data });
  }
  revalidatePath("/settings");
}

// ---------- Daily wellbeing log ----------

export async function saveDailyLog(formData: FormData) {
  const date = str(formData.get("date")) || todayISO();
  const data = {
    weightKg: num(formData.get("weightKg")),
    sleepHours: num(formData.get("sleepHours")),
    energy: num(formData.get("energy")),
    burnout: num(formData.get("burnout")),
    mood: num(formData.get("mood")),
    steps: num(formData.get("steps")),
    waterMl: num(formData.get("waterMl")),
    notes: str(formData.get("notes")),
  };
  await db.dailyLog.upsert({
    where: { date },
    create: { date, ...data },
    update: data,
  });
  await checkAchievements();
  revalidatePath("/log");
  revalidatePath("/");
}

// ---------- Meals ----------

export async function addMeal(formData: FormData) {
  const date = str(formData.get("date")) || todayISO();
  const mealType = str(formData.get("mealType")) || "snack";
  const description = str(formData.get("description"));
  if (!description) return;

  // Manual macros take priority; otherwise ask the LLM (may be null → rules only).
  let kcal = num(formData.get("kcal"));
  let proteinG = num(formData.get("proteinG"));
  let carbG = num(formData.get("carbG"));
  let fatG = num(formData.get("fatG"));
  let fiberG = num(formData.get("fiberG"));
  let estimated = false;

  const hasManual = kcal != null || proteinG != null;
  if (!hasManual) {
    const ai = await estimateMealMacros(description);
    if (ai) {
      kcal = ai.kcal;
      proteinG = ai.proteinG;
      carbG = ai.carbG;
      fatG = ai.fatG;
      fiberG = ai.fiberG;
      estimated = true;
    }
  }

  await db.mealEntry.create({
    data: { date, mealType, description, kcal, proteinG, carbG, fatG, fiberG, estimated },
  });
  await checkAchievements();
  revalidatePath("/log");
  revalidatePath("/");
}

export async function deleteMeal(formData: FormData) {
  const id = num(formData.get("id"));
  if (id == null) return;
  await db.mealEntry.delete({ where: { id } });
  revalidatePath("/log");
  revalidatePath("/");
}

// ---------- Body metrics ----------

export async function saveBodyMetric(formData: FormData) {
  const date = str(formData.get("date")) || todayISO();
  const data = {
    waistCm: num(formData.get("waistCm")),
    hipsCm: num(formData.get("hipsCm")),
    chestCm: num(formData.get("chestCm")),
    armCm: num(formData.get("armCm")),
    thighCm: num(formData.get("thighCm")),
    bodyFatPct: num(formData.get("bodyFatPct")),
  };
  await db.bodyMetric.upsert({ where: { date }, create: { date, ...data }, update: data });
  await checkAchievements();
  revalidatePath("/log");
  revalidatePath("/analytics");
}

// ---------- Workouts ----------

export async function startWorkout(formData: FormData) {
  const date = str(formData.get("date")) || todayISO();
  const programDayKey = str(formData.get("programDayKey"));
  const day = getProgramDay(programDayKey);
  if (!day) return;

  const existing = await db.workoutSession.findFirst({ where: { date } });
  if (existing) return;

  await db.workoutSession.create({
    data: {
      date,
      programDayKey,
      title: day.title,
      sets: {
        create: day.exercises.flatMap((ex) =>
          Array.from({ length: ex.sets }, (_, i) => ({
            exercise: ex.name,
            setNumber: i + 1,
            targetReps: ex.reps,
          })),
        ),
      },
    },
  });
  revalidatePath("/workout");
}

export async function updateSet(formData: FormData) {
  const id = num(formData.get("id"));
  if (id == null) return;
  await db.exerciseSet.update({
    where: { id },
    data: {
      reps: num(formData.get("reps")),
      weightKg: num(formData.get("weightKg")),
      done: str(formData.get("done")) === "true",
    },
  });
  revalidatePath("/workout");
}

export async function toggleSetDone(formData: FormData) {
  const id = num(formData.get("id"));
  if (id == null) return;
  const set = await db.exerciseSet.findUnique({ where: { id } });
  if (!set) return;
  await db.exerciseSet.update({ where: { id }, data: { done: !set.done } });
  revalidatePath("/workout");
}

// ---------- Progress photos ----------

export async function savePhoto(formData: FormData) {
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return;
  if (file.size > 6_000_000) return; // guard against huge files
  const buf = Buffer.from(await file.arrayBuffer());
  const dataUrl = `data:${file.type};base64,${buf.toString("base64")}`;
  await db.progressPhoto.create({
    data: {
      date: str(formData.get("date")) || todayISO(),
      dataUrl,
      weightKg: num(formData.get("weightKg")),
      note: str(formData.get("note")),
    },
  });
  revalidatePath("/progress");
}

export async function deletePhoto(formData: FormData) {
  const id = num(formData.get("id"));
  if (id == null) return;
  await db.progressPhoto.delete({ where: { id } });
  revalidatePath("/progress");
}

// ---------- Weekly review ----------

export async function requestWeeklyReview() {
  const profile = await db.profile.findFirst();
  if (!profile) return;

  const stats = await getWeeklyStats(profile);
  const aiText = await generateWeeklyReview(statsToPayload(profile, stats));
  const summary = aiText ?? fallbackReview(stats);

  await db.weeklyReview.upsert({
    where: { weekStart: stats.weekStart },
    create: { weekStart: stats.weekStart, summary, stats: JSON.stringify(stats) },
    update: { summary, stats: JSON.stringify(stats) },
  });
  revalidatePath("/analytics");
}

export async function completeWorkout(formData: FormData) {
  const id = num(formData.get("id"));
  const durationMin = num(formData.get("durationMin"));
  const notes = str(formData.get("notes"));
  if (id == null) return;
  await db.workoutSession.update({
    where: { id },
    data: { completed: true, durationMin, notes },
  });
  await checkAchievements();
  revalidatePath("/workout");
  revalidatePath("/");
}
