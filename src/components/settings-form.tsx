"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Check, KeyRound } from "lucide-react";
import { PROVIDERS, type ProviderId } from "@/lib/llm/providers";
import { saveSettings } from "@/app/actions";
import { Card, buttonClass, inputClass, labelClass, Badge } from "@/components/ui";

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={buttonClass} disabled={pending}>
      <Check className="h-4 w-4" /> {pending ? "Saving..." : "Save"}
    </button>
  );
}

export function SettingsForm({
  provider,
  model,
  hasKey,
}: {
  provider: string;
  model: string;
  hasKey: boolean;
}) {
  const [selected, setSelected] = useState<ProviderId>(
    (provider in PROVIDERS ? provider : "anthropic") as ProviderId,
  );
  const meta = PROVIDERS[selected];

  return (
    <form action={saveSettings}>
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-accent" />
            <h2 className="font-semibold">AI coach</h2>
          </div>
          {hasKey ? <Badge tone="good">Connected</Badge> : <Badge tone="warn">Rules-only</Badge>}
        </div>
        <p className="text-sm text-muted">
          Add any provider&apos;s API key to unlock AI macro estimation and weekly reviews. Without a key,
          the app still works fully on its built-in rules. Your key is stored locally and only used server-side.
        </p>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Provider</label>
            <select
              name="llmProvider"
              value={selected}
              onChange={(e) => setSelected(e.target.value as ProviderId)}
              className={inputClass}
            >
              {Object.entries(PROVIDERS).map(([id, p]) => (
                <option key={id} value={id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Model</label>
            <select name="llmModel" defaultValue={model} key={selected} className={inputClass}>
              {meta.models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass}>API key</label>
          <input
            name="llmApiKey"
            type="password"
            placeholder={hasKey ? "•••••••• (leave blank to keep current)" : meta.keyHint}
            className={inputClass}
            autoComplete="off"
          />
          <a
            href={meta.getKeyUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-block text-xs font-medium text-accent"
          >
            Get a {meta.label} key →
          </a>
        </div>

        <SaveButton />
      </Card>
    </form>
  );
}
