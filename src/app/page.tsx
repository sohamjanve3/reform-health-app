import Link from "next/link";
import { redirect } from "next/navigation";
import { Dumbbell, Flame, ChevronRight, Footprints, Droplets } from "lucide-react";
import { getProfile, getTargets, getDayData, getTimeline, programDayForDate } from "@/lib/queries";
import { getMotivationState } from "@/lib/motivation/engine";
import { evaluateDay, type Flag } from "@/lib/coaching/flags";
import { Card, ProgressBar, Stat, Badge, buttonClass } from "@/components/ui";
import { prettyDate, todayISO, round } from "@/lib/utils";

export const dynamic = "force-dynamic";

const flagTone = { good: "good", warn: "warn", bad: "bad" } as const;

export default async function DashboardPage() {
  const profile = await getProfile();
  if (!profile) redirect("/onboarding");

  const today = todayISO();
  const [targets, day, motivation, timeline] = await Promise.all([
    getTargets(profile),
    getDayData(today),
    getMotivationState(profile),
    getTimeline(profile),
  ]);
  const programDay = programDayForDate(today);

  const flags: Flag[] = evaluateDay(targets, {
    consumed: day.consumed,
    sleepHours: day.log?.sleepHours ?? null,
    steps: day.log?.steps ?? null,
    waterMl: day.log?.waterMl ?? null,
    workoutDone: day.session?.completed ?? false,
    scheduledLift: programDay.kind === "lift",
  });

  const macros = [
    { label: "Calories", value: day.consumed.kcal, target: targets.kcal, unit: "kcal", tone: "accent" as const },
    { label: "Protein", value: day.consumed.proteinG, target: targets.proteinG, unit: "g", tone: "good" as const },
    { label: "Carbs", value: day.consumed.carbG, target: targets.carbG, unit: "g", tone: "warn" as const },
    { label: "Fat", value: day.consumed.fatG, target: targets.fatG, unit: "g", tone: "warn" as const },
    { label: "Fiber", value: day.consumed.fiberG, target: targets.fiberG, unit: "g", tone: "good" as const },
  ];

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted">{prettyDate(today)}</p>
          <h1 className="text-2xl font-bold">
            {profile.name ? `Hi ${profile.name.split(" ")[0]}` : "Today"}
          </h1>
        </div>
        <Badge tone="accent">
          <Flame className="h-3.5 w-3.5" /> {motivation.logStreak}-day streak
        </Badge>
      </header>

      {/* Goal progress */}
      <Card className="bg-gradient-to-br from-accent/10 to-transparent">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-muted">Progress to {profile.targetWeightKg} kg</div>
            <div className="text-2xl font-bold">
              {timeline.current.toFixed(1)} <span className="text-base font-medium text-muted">kg now</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-accent">{motivation.pctToGoal}%</div>
            <div className="text-xs text-muted">{motivation.kgToGo.toFixed(1)} kg to go</div>
          </div>
        </div>
        <div className="mt-3">
          <ProgressBar value={motivation.pctToGoal} max={100} />
        </div>
        <p className="mt-2 text-xs text-muted">
          {motivation.kgLost > 0 ? `Down ${motivation.kgLost} kg so far. ` : ""}
          {timeline.weeks > 0
            ? `At ~${timeline.kgPerWeek} kg/week you're on track in about ${timeline.weeks} weeks.`
            : "You've reached your target — set a new one in Settings."}
        </p>
      </Card>

      {/* Macro targets */}
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold">Nutrition today</h2>
          <Link href="/log" className="flex items-center text-sm font-medium text-accent">
            Log food <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="space-y-3">
          {macros.map((m) => (
            <div key={m.label}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-medium">{m.label}</span>
                <span className="text-muted">
                  {round(m.value)} / {m.target} {m.unit}
                </span>
              </div>
              <ProgressBar value={m.value} max={m.target} tone={m.tone} />
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Stat
            label="Steps"
            value={(day.log?.steps ?? 0).toLocaleString()}
            sub={`Goal ${targets.steps.toLocaleString()}`}
          />
          <Stat
            label="Water"
            value={((day.log?.waterMl ?? 0) / 1000).toFixed(1)}
            unit="L"
            sub={`Goal ${(targets.waterMl / 1000).toFixed(1)} L`}
          />
        </div>
      </Card>

      {/* Today's workout */}
      <Link href="/workout">
        <Card className="flex items-center justify-between transition hover:border-accent">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10">
              <Dumbbell className="h-5 w-5 text-accent" />
            </div>
            <div>
              <div className="font-semibold">{programDay.title}</div>
              <div className="text-xs text-muted">
                {day.session?.completed ? "Completed ✓" : programDay.focus}
              </div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-muted" />
        </Card>
      </Link>

      {/* Coaching flags */}
      <div>
        <h2 className="mb-3 text-base font-semibold">Coach&apos;s read on today</h2>
        <div className="space-y-2">
          {flags.length === 0 && (
            <Card className="text-sm text-muted">
              Start logging your meals and metrics — your coaching feedback will appear here.
            </Card>
          )}
          {flags.map((f, i) => (
            <Card key={i} className="flex items-start gap-3 py-3">
              <span
                className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                  f.level === "good" ? "bg-good" : f.level === "warn" ? "bg-warn" : "bg-bad"
                }`}
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{f.title}</span>
                  <Badge tone={flagTone[f.level]}>{f.level}</Badge>
                </div>
                <p className="text-sm text-muted">{f.detail}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/log" className={`${buttonClass} w-full`}>
          <Footprints className="h-4 w-4" /> Log day
        </Link>
        <Link href="/analytics" className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold">
          <Droplets className="h-4 w-4" /> View stats
        </Link>
      </div>
    </div>
  );
}
