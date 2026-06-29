// Client-safe provider metadata (no server-only imports).

export const PROVIDERS = {
  anthropic: {
    label: "Claude (Anthropic)",
    models: ["claude-opus-4-8", "claude-sonnet-4-6", "claude-haiku-4-5-20251001"],
    keyHint: "sk-ant-...",
    getKeyUrl: "https://console.anthropic.com/settings/keys",
  },
  openai: {
    label: "OpenAI",
    models: ["gpt-4.1", "gpt-4.1-mini", "gpt-4o", "gpt-4o-mini"],
    keyHint: "sk-...",
    getKeyUrl: "https://platform.openai.com/api-keys",
  },
  google: {
    label: "Google Gemini",
    models: ["gemini-2.5-pro", "gemini-2.5-flash"],
    keyHint: "AIza...",
    getKeyUrl: "https://aistudio.google.com/apikey",
  },
} as const;

export type ProviderId = keyof typeof PROVIDERS;
