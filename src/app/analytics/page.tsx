import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import { getProfile } from "@/lib/queries";
import { getAnalytics } from "@/lib/analytics";
import { isLLMConfigured } from "@/lib/llm";
import { requestWeeklyReview } from "@/app/actions";
import { db } from "@/lib/db";
import { SubmitButton } from "@/components/submit-button";
import { Card, SectionHeader, Stat } from "@/components/ui";
import {
  WeightChart,
  WaistChart,
  NutritionChart,
  ProteinChart,
  TonnageChart,
  SleepEnergyChart,
} from "@/components/charts";
import { prettyDate, todayISO, weekStartISO } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const profile = await getProfile();
  if (!profile) redirect("/onboarding");

  const [a, aiEnabled, review] = await Promise.all([
    getAnalytics(profile),
    isLLMConfigured(),
    db.weeklyReview.findUnique({ where: { weekStart: weekStartISO(todayISO()) } }),
  ]);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Analytics</h1>

      {/* Adherence summary */}
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Calorie adherence" value={`${a.adherence.calorie}%`} accent sub={`${a.adherence.days} days`} />
        <Stat label="Protein adherence" value={`${a.adherence.protein}%`} accent sub="≥90% of goal" />
        <Stat label="Workouts logged" value={a.tonnage.length} sub="with volume" />
      </div>

      {/* Weekly review */}
      <section>
        <SectionHeader
          title="Weekly review"
          subtitle={aiEnabled ? "AI-generated from your week" : "Rules-based (add an API key for AI)"}
        />
        <Card className="space-y-3">
          {review ? (
            <>
              <p className="whitespace-pre-line text-sm">{review.summary}</p>
              <p className="text-xs text-muted">Week of {prettyDate(review.weekStart)}</p>
            </>
          ) : (
            <p className="text-sm text-muted">
              No review yet. Generate one to get a summary of your week and what to focus on next.
            </p>
          )}
          <form action={requestWeeklyReview}>
            <SubmitButton pendingText={aiEnabled ? "Asking your coach..." : "Crunching your week..."}>
              <Sparkles className="h-4 w-4" /> {review ? "Refresh review" : "Generate review"}
            </SubmitButton>
          </form>
        </Card>
      </section>

      {/* Weight */}
      <section>
        <SectionHeader title="Weight" subtitle="Bold line = 7-day average (ignore daily noise)" />
        <Card>
          <WeightChart data={a.weight} target={profile.targetWeightKg} />
        </Card>
      </section>

      {/* Waist */}
      <section>
        <SectionHeader title="Waist — belly-fat KPI" subtitle="The number that matters most" />
        <Card>
          <WaistChart data={a.waist} />
        </Card>
      </section>

      {/* Calories + protein */}
      <div className="grid gap-5 sm:grid-cols-2">
        <section>
          <SectionHeader title="Calories" subtitle={`Target ${a.targets.kcal} kcal`} />
          <Card>
            <NutritionChart data={a.nutrition} target={a.targets.kcal} />
          </Card>
        </section>
        <section>
          <SectionHeader title="Protein" subtitle={`Goal ${a.targets.protein} g`} />
          <Card>
            <ProteinChart data={a.nutrition} target={a.targets.protein} />
          </Card>
        </section>
      </div>

      {/* Training + sleep */}
      <div className="grid gap-5 sm:grid-cols-2">
        <section>
          <SectionHeader title="Training volume" subtitle="Total kg lifted per session" />
          <Card>
            <TonnageChart data={a.tonnage} />
          </Card>
        </section>
        <section>
          <SectionHeader title="Sleep & energy" subtitle="Spot how rest drives your energy" />
          <Card>
            <SleepEnergyChart data={a.sleepEnergy} />
          </Card>
        </section>
      </div>
    </div>
  );
}
