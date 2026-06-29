import Link from "next/link";
import { User, ChevronRight, Download } from "lucide-react";
import { getSettings } from "@/lib/llm";
import { getProfile } from "@/lib/queries";
import { SettingsForm } from "@/components/settings-form";
import { Card } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [settings, profile] = await Promise.all([getSettings(), getProfile()]);

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <h1 className="text-2xl font-bold">Settings</h1>

      <SettingsForm
        provider={settings.llmProvider}
        model={settings.llmModel}
        hasKey={Boolean(settings.llmApiKey)}
      />

      <Link href="/onboarding">
        <Card className="flex items-center justify-between transition hover:border-accent">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10">
              <User className="h-5 w-5 text-accent" />
            </div>
            <div>
              <div className="font-semibold">Profile & goals</div>
              <div className="text-xs text-muted">
                {profile
                  ? `${profile.startWeightKg} kg → ${profile.targetWeightKg} kg · ${profile.dietPrefs}`
                  : "Set up your profile"}
              </div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-muted" />
        </Card>
      </Link>

      <a href="/api/export">
        <Card className="flex items-center justify-between transition hover:border-accent">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10">
              <Download className="h-5 w-5 text-accent" />
            </div>
            <div>
              <div className="font-semibold">Export my data</div>
              <div className="text-xs text-muted">Download a full JSON backup</div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-muted" />
        </Card>
      </a>

      <p className="px-1 text-center text-xs text-muted">
        Reform is a personal tool and offers general fitness guidance, not medical advice.
      </p>
    </div>
  );
}
