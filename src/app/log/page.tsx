import { redirect } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteMeal, saveDailyLog, saveBodyMetric } from "@/app/actions";
import { getProfile, getDayData, getTargets } from "@/lib/queries";
import { isLLMConfigured } from "@/lib/llm";
import { MealForm } from "@/components/meal-form";
import { SubmitButton } from "@/components/submit-button";
import { Card, SectionHeader, inputClass, labelClass, Badge } from "@/components/ui";
import { prettyDate, todayISO, round } from "@/lib/utils";

export const dynamic = "force-dynamic";

const MEAL_LABEL: Record<string, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
};

export default async function LogPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const profile = await getProfile();
  if (!profile) redirect("/onboarding");

  const { date: dateParam } = await searchParams;
  const date = dateParam || todayISO();
  const [day, targets, aiEnabled] = await Promise.all([
    getDayData(date),
    getTargets(profile),
    isLLMConfigured(),
  ]);
  const log = day.log;
  const bm = day.bodyMetric;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Log</h1>
        <p className="text-sm text-muted">{prettyDate(date)}</p>
      </div>

      {/* Meals */}
      <section className="space-y-3">
        <SectionHeader
          title="Meals"
          subtitle={`${round(day.consumed.kcal)} kcal · ${round(day.consumed.proteinG)} g protein so far`}
        />
        <MealForm date={date} aiEnabled={aiEnabled} />

        <div className="space-y-2">
          {day.meals.length === 0 && (
            <p className="px-1 text-sm text-muted">No meals logged yet.</p>
          )}
          {day.meals.map((m) => (
            <Card key={m.id} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase text-muted">
                    {MEAL_LABEL[m.mealType] ?? m.mealType}
                  </span>
                  {m.estimated && <Badge tone="accent">AI</Badge>}
                </div>
                <div className="truncate text-sm font-medium">{m.description}</div>
                <div className="mt-0.5 text-xs text-muted">
                  {m.kcal != null
                    ? `${round(m.kcal)} kcal · P ${round(m.proteinG ?? 0)} · C ${round(m.carbG ?? 0)} · F ${round(m.fatG ?? 0)}`
                    : "No macros — add a key or enter manually"}
                </div>
              </div>
              <form action={deleteMeal}>
                <input type="hidden" name="id" value={m.id} />
                <button type="submit" aria-label="Delete meal" className="text-muted hover:text-bad">
                  <Trash2 className="h-4 w-4" />
                </button>
              </form>
            </Card>
          ))}
        </div>
      </section>

      {/* Daily metrics */}
      <section>
        <SectionHeader title="Daily check-in" subtitle="Weight, sleep, energy, movement" />
        <Card>
          <form action={saveDailyLog} className="space-y-4">
            <input type="hidden" name="date" value={date} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Weight (kg)</label>
                <input name="weightKg" type="number" step="0.1" defaultValue={log?.weightKg ?? ""} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Sleep (hrs)</label>
                <input name="sleepHours" type="number" step="0.1" defaultValue={log?.sleepHours ?? ""} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Steps</label>
                <input name="steps" type="number" defaultValue={log?.steps ?? ""} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Water (ml)</label>
                <input name="waterMl" type="number" defaultValue={log?.waterMl ?? ""} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Energy (1-5)</label>
                <input name="energy" type="number" min="1" max="5" defaultValue={log?.energy ?? ""} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Burnout (1-5)</label>
                <input name="burnout" type="number" min="1" max="5" defaultValue={log?.burnout ?? ""} className={inputClass} />
              </div>
            </div>
            <div>
              <label className={labelClass}>Notes</label>
              <textarea name="notes" rows={2} defaultValue={log?.notes ?? ""} placeholder="How did today feel?" className={inputClass} />
            </div>
            <SubmitButton className="w-full">Save check-in</SubmitButton>
          </form>
        </Card>
      </section>

      {/* Body metrics */}
      <section>
        <SectionHeader title="Measurements" subtitle="Waist is your belly-fat KPI — log it weekly" />
        <Card>
          <form action={saveBodyMetric} className="space-y-4">
            <input type="hidden" name="date" value={date} />
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className={labelClass}>Waist (cm)</label>
                <input name="waistCm" type="number" step="0.1" defaultValue={bm?.waistCm ?? ""} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Hips (cm)</label>
                <input name="hipsCm" type="number" step="0.1" defaultValue={bm?.hipsCm ?? ""} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Chest (cm)</label>
                <input name="chestCm" type="number" step="0.1" defaultValue={bm?.chestCm ?? ""} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Arm (cm)</label>
                <input name="armCm" type="number" step="0.1" defaultValue={bm?.armCm ?? ""} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Thigh (cm)</label>
                <input name="thighCm" type="number" step="0.1" defaultValue={bm?.thighCm ?? ""} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Body fat (%)</label>
                <input name="bodyFatPct" type="number" step="0.1" defaultValue={bm?.bodyFatPct ?? ""} className={inputClass} />
              </div>
            </div>
            <SubmitButton className="w-full">Save measurements</SubmitButton>
          </form>
        </Card>
      </section>
    </div>
  );
}
