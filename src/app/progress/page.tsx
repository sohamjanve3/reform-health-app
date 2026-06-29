import { redirect } from "next/navigation";
import Image from "next/image";
import {
  Flame,
  Dumbbell,
  TrendingDown,
  Ruler,
  Medal,
  Trophy,
  Utensils,
  Trash2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getProfile } from "@/lib/queries";
import { getMotivationState } from "@/lib/motivation/engine";
import { db } from "@/lib/db";
import { savePhoto, deletePhoto } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { Card, SectionHeader, Stat, ProgressBar, inputClass, labelClass } from "@/components/ui";
import { prettyDate, todayISO } from "@/lib/utils";

export const dynamic = "force-dynamic";

const ICONS: Record<string, LucideIcon> = {
  flame: Flame,
  dumbbell: Dumbbell,
  "trending-down": TrendingDown,
  ruler: Ruler,
  medal: Medal,
  trophy: Trophy,
  utensils: Utensils,
};

export default async function ProgressPage() {
  const profile = await getProfile();
  if (!profile) redirect("/onboarding");

  const [state, achievements, photos] = await Promise.all([
    getMotivationState(profile),
    db.achievement.findMany({ orderBy: { earnedAt: "desc" } }),
    db.progressPhoto.findMany({ orderBy: { date: "asc" } }),
  ]);

  const first = photos[0];
  const latest = photos[photos.length - 1];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Progress</h1>

      {/* Hero */}
      <Card className="bg-gradient-to-br from-accent/10 to-transparent">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-muted">You&apos;re</div>
            <div className="text-3xl font-bold text-accent">{state.pctToGoal}%</div>
            <div className="text-sm text-muted">of the way to {profile.targetWeightKg} kg</div>
          </div>
          <Flame className="h-12 w-12 text-accent/30" />
        </div>
        <div className="mt-3">
          <ProgressBar value={state.pctToGoal} max={100} />
        </div>
        {state.nextMilestone && <p className="mt-2 text-xs text-muted">{state.nextMilestone}</p>}
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Streak" value={state.logStreak} unit="days" />
        <Stat label="Weight lost" value={state.kgLost} unit="kg" accent />
        <Stat label="Waist lost" value={state.waistLostCm} unit="cm" accent />
        <Stat label="Workouts" value={state.workoutsCompleted} />
      </div>

      {/* Achievements */}
      <section>
        <SectionHeader title="Badges" subtitle={`${achievements.length} earned`} />
        {achievements.length === 0 ? (
          <Card className="text-sm text-muted">
            No badges yet. Log a meal, finish a workout, or drop a kg to start earning them.
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {achievements.map((b) => {
              const Icon = ICONS[b.icon] ?? Trophy;
              return (
                <Card key={b.id} className="flex flex-col items-center gap-1 py-4 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent/15">
                    <Icon className="h-5 w-5 text-accent" />
                  </div>
                  <div className="text-sm font-semibold">{b.title}</div>
                  <div className="text-[11px] leading-tight text-muted">{b.description}</div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Photo compare */}
      {photos.length >= 2 && (
        <section>
          <SectionHeader title="Before / now" subtitle="The mirror tells the real story" />
          <div className="grid grid-cols-2 gap-3">
            {[first, latest].map((p, i) => (
              <Card key={p.id} className="p-2">
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-background">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <Image src={p.dataUrl} alt={i === 0 ? "Before" : "Now"} fill className="object-cover" unoptimized />
                </div>
                <div className="mt-1 text-center text-xs text-muted">
                  {i === 0 ? "Start" : "Latest"} · {prettyDate(p.date)} {p.weightKg ? `· ${p.weightKg}kg` : ""}
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Photo upload + gallery */}
      <section>
        <SectionHeader title="Progress photos" subtitle="Add one weekly, same lighting & pose" />
        <Card className="mb-3">
          <form action={savePhoto} className="space-y-3">
            <input type="hidden" name="date" value={todayISO()} />
            <input
              type="file"
              name="photo"
              accept="image/*"
              required
              className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-accent/10 file:px-3 file:py-2 file:text-sm file:font-medium file:text-accent"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Weight (kg)</label>
                <input name="weightKg" type="number" step="0.1" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Note</label>
                <input name="note" className={inputClass} placeholder="optional" />
              </div>
            </div>
            <SubmitButton className="w-full" pendingText="Uploading...">
              Add photo
            </SubmitButton>
          </form>
        </Card>

        {photos.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {photos
              .slice()
              .reverse()
              .map((p) => (
                <Card key={p.id} className="group relative p-1.5">
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-background">
                    <Image src={p.dataUrl} alt={p.date} fill className="object-cover" unoptimized />
                  </div>
                  <div className="mt-1 text-center text-[10px] text-muted">{prettyDate(p.date)}</div>
                  <form action={deletePhoto} className="absolute right-2 top-2">
                    <input type="hidden" name="id" value={p.id} />
                    <button
                      type="submit"
                      aria-label="Delete photo"
                      className="rounded-full bg-black/50 p-1 text-white opacity-0 transition group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </Card>
              ))}
          </div>
        )}
      </section>
    </div>
  );
}
