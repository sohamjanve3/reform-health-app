import { redirect } from "next/navigation";
import { Check, Dumbbell, Info } from "lucide-react";
import { startWorkout, updateSet, completeWorkout } from "@/app/actions";
import { getProfile, getDayData, programDayForDate } from "@/lib/queries";
import { getProgramDay, PROGRAM_PRINCIPLES } from "@/lib/program/data";
import { SubmitButton } from "@/components/submit-button";
import { Card, SectionHeader, inputClass, labelClass, Badge } from "@/components/ui";
import { cn, prettyDate, todayISO } from "@/lib/utils";
import type { ExerciseSet } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function WorkoutPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const profile = await getProfile();
  if (!profile) redirect("/onboarding");

  const { date: dateParam } = await searchParams;
  const date = dateParam || todayISO();
  const day = await getDayData(date);
  const session = day.session;
  const programDay = session?.programDayKey
    ? getProgramDay(session.programDayKey) ?? programDayForDate(date)
    : programDayForDate(date);

  // Group logged sets by exercise, preserving order.
  const grouped: { exercise: string; sets: ExerciseSet[] }[] = [];
  for (const s of (session?.sets ?? []) as ExerciseSet[]) {
    let g = grouped.find((x) => x.exercise === s.exercise);
    if (!g) {
      g = { exercise: s.exercise, sets: [] };
      grouped.push(g);
    }
    g.sets.push(s);
  }
  grouped.forEach((g) => g.sets.sort((a, b) => a.setNumber - b.setNumber));

  const doneCount = (session?.sets ?? []).filter((s) => s.done).length;
  const totalSets = session?.sets?.length ?? 0;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{programDay.title}</h1>
        <p className="text-sm text-muted">
          {prettyDate(date)} · {programDay.focus}
        </p>
      </div>

      {programDay.kind === "rest" && (
        <Card className="text-sm text-muted">
          Rest day. Recovery is when the muscle is kept and fat is burned. A light walk and good sleep is all you need.
        </Card>
      )}

      {programDay.kind === "cardio" && (
        <Card>
          <div className="flex items-center gap-2 font-semibold">
            <Dumbbell className="h-5 w-5 text-accent" /> {programDay.exercises[0]?.name}
          </div>
          <p className="mt-1 text-sm text-muted">
            Target: {programDay.exercises[0]?.reps}. Keep it conversational (Zone 2) unless it&apos;s an interval day.
          </p>
        </Card>
      )}

      {programDay.kind === "lift" && !session && (
        <Card className="space-y-3">
          <SectionHeader title="Today's plan" subtitle="Start the session to log your sets" />
          <ul className="space-y-2">
            {programDay.exercises.map((ex) => (
              <li key={ex.name} className="flex items-center justify-between text-sm">
                <span className="font-medium">{ex.name}</span>
                <span className="text-muted">
                  {ex.sets} × {ex.reps}
                </span>
              </li>
            ))}
          </ul>
          <form action={startWorkout}>
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="programDayKey" value={programDay.key} />
            <SubmitButton className="w-full">Start session</SubmitButton>
          </form>
        </Card>
      )}

      {programDay.kind === "lift" && session && (
        <>
          <div className="flex items-center justify-between">
            <Badge tone={session.completed ? "good" : "accent"}>
              {session.completed ? "Completed" : `${doneCount}/${totalSets} sets done`}
            </Badge>
          </div>

          <div className="space-y-3">
            {grouped.map((g) => (
              <Card key={g.exercise} className="space-y-2">
                <div className="font-semibold">{g.exercise}</div>
                <div className="space-y-1.5">
                  {g.sets.map((s) => (
                    <form
                      key={s.id}
                      action={updateSet}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border border-border p-2",
                        s.done && "border-good/40 bg-good/5",
                      )}
                    >
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="done" value="true" />
                      <span className="w-14 shrink-0 text-xs text-muted">
                        Set {s.setNumber}
                        <span className="block text-[10px]">{s.targetReps}</span>
                      </span>
                      <input
                        name="weightKg"
                        type="number"
                        step="0.5"
                        defaultValue={s.weightKg ?? ""}
                        placeholder="kg"
                        className={`${inputClass} px-2 py-1.5 text-sm`}
                      />
                      <input
                        name="reps"
                        type="number"
                        defaultValue={s.reps ?? ""}
                        placeholder="reps"
                        className={`${inputClass} px-2 py-1.5 text-sm`}
                      />
                      <button
                        type="submit"
                        aria-label="Save set"
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                          s.done ? "bg-good text-white" : "bg-border text-muted",
                        )}
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    </form>
                  ))}
                </div>
              </Card>
            ))}
          </div>

          {!session.completed && (
            <Card>
              <form action={completeWorkout} className="space-y-3">
                <input type="hidden" name="id" value={session.id} />
                <div>
                  <label className={labelClass}>Duration (min)</label>
                  <input name="durationMin" type="number" defaultValue={session.durationMin ?? ""} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Session notes</label>
                  <input name="notes" defaultValue={session.notes} placeholder="Felt strong, bumped bench +2.5kg" className={inputClass} />
                </div>
                <SubmitButton className="w-full">Finish workout</SubmitButton>
              </form>
            </Card>
          )}
        </>
      )}

      {/* Principles */}
      <Card className="bg-background/40">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <Info className="h-4 w-4 text-accent" /> Training principles
        </div>
        <ul className="space-y-1.5">
          {PROGRAM_PRINCIPLES.map((p) => (
            <li key={p} className="flex gap-2 text-xs text-muted">
              <span className="text-accent">•</span>
              {p}
            </li>
          ))}
        </ul>
      </Card>

      <p className="px-1 text-center text-xs text-muted">
        Full-gym Upper/Lower split · 4 lifting days + steps &amp; cardio
      </p>
    </div>
  );
}
