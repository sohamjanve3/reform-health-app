import { saveProfile } from "@/app/actions";
import { getProfile } from "@/lib/queries";
import { Card, buttonClass, inputClass, labelClass } from "@/components/ui";
import { ACTIVITY_LABELS } from "@/lib/types";

export const dynamic = "force-dynamic";

const DIET_OPTIONS = [
  { value: "veg", label: "Vegetarian" },
  { value: "egg", label: "Egg" },
  { value: "chicken", label: "Chicken" },
  { value: "fish", label: "Fish" },
];

export default async function OnboardingPage() {
  const profile = await getProfile();
  const prefs = (profile?.dietPrefs ?? "veg,egg,chicken").split(",");

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{profile ? "Edit your profile" : "Let's set you up"}</h1>
        <p className="text-sm text-muted">
          These numbers let the app compute your exact calorie and protein targets and tailor your plan.
        </p>
      </div>

      <form action={saveProfile} className="space-y-4">
        <Card className="space-y-4">
          <div>
            <label className={labelClass}>Name</label>
            <input name="name" defaultValue={profile?.name ?? ""} placeholder="Your name" className={inputClass} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Sex</label>
              <select name="sex" defaultValue={profile?.sex ?? "male"} className={inputClass}>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Age</label>
              <input name="age" type="number" defaultValue={profile?.age ?? ""} placeholder="28" className={inputClass} required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Height (cm)</label>
              <input name="heightCm" type="number" step="0.1" defaultValue={profile?.heightCm ?? ""} placeholder="172" className={inputClass} required />
            </div>
            <div>
              <label className={labelClass}>Activity level</label>
              <select name="activityLevel" defaultValue={profile?.activityLevel ?? "moderate"} className={inputClass}>
                {Object.entries(ACTIVITY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Current weight (kg)</label>
              <input name="startWeightKg" type="number" step="0.1" defaultValue={profile?.startWeightKg ?? "74.4"} className={inputClass} required />
            </div>
            <div>
              <label className={labelClass}>Target weight (kg)</label>
              <input name="targetWeightKg" type="number" step="0.1" defaultValue={profile?.targetWeightKg ?? "67"} className={inputClass} required />
            </div>
          </div>

          <div>
            <label className={labelClass}>Dietary preferences</label>
            <div className="flex flex-wrap gap-2">
              {DIET_OPTIONS.map((o) => (
                <label
                  key={o.value}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm has-[:checked]:border-accent has-[:checked]:bg-accent/10"
                >
                  <input type="checkbox" name="dietPrefs" value={o.value} defaultChecked={prefs.includes(o.value)} className="accent-[var(--accent)]" />
                  {o.label}
                </label>
              ))}
            </div>
          </div>

          <input type="hidden" name="equipment" value="full_gym" />
        </Card>

        <button type="submit" className={`${buttonClass} w-full`}>
          {profile ? "Save changes" : "Create my plan"}
        </button>
      </form>
    </div>
  );
}
