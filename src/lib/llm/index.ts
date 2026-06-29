import "server-only";
import { generateObject, generateText, type LanguageModel } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";
import { db } from "@/lib/db";
import type { MealMacros } from "@/lib/types";

export { PROVIDERS, type ProviderId } from "@/lib/llm/providers";

export interface LLMSettings {
  llmProvider: string;
  llmModel: string;
  llmApiKey: string;
}

/** Load settings, creating the singleton row on first use. */
export async function getSettings() {
  const existing = await db.settings.findFirst();
  if (existing) return existing;
  return db.settings.create({ data: {} });
}

export async function isLLMConfigured(): Promise<boolean> {
  const s = await getSettings();
  return Boolean(s.llmApiKey && s.llmApiKey.trim());
}

function resolveModel(s: LLMSettings): LanguageModel | null {
  if (!s.llmApiKey || !s.llmApiKey.trim()) return null;
  const apiKey = s.llmApiKey.trim();
  switch (s.llmProvider) {
    case "openai":
      return createOpenAI({ apiKey })(s.llmModel);
    case "google":
      return createGoogleGenerativeAI({ apiKey })(s.llmModel);
    case "anthropic":
    default:
      return createAnthropic({ apiKey })(s.llmModel);
  }
}

const mealSchema = z.object({
  kcal: z.number().describe("total calories for the whole meal as described"),
  proteinG: z.number().describe("grams of protein"),
  carbG: z.number().describe("grams of carbohydrate"),
  fatG: z.number().describe("grams of fat"),
  fiberG: z.number().describe("grams of dietary fiber"),
});

/**
 * Estimate macros for a free-text meal. Returns null if no API key is set or
 * the call fails — callers fall back to rules-only behaviour.
 */
export async function estimateMealMacros(description: string): Promise<MealMacros | null> {
  const s = await getSettings();
  const model = resolveModel(s);
  if (!model) return null;
  try {
    const { object } = await generateObject({
      model,
      schema: mealSchema,
      system:
        "You are a precise nutrition estimator. Meals are often Indian/vegetarian with units like roti, katori, bowl, cup. Estimate macros for the entire meal as eaten. Return realistic numbers; never zero everything out.",
      prompt: `Estimate the macros for this meal: ${description}`,
    });
    return object;
  } catch (err) {
    console.error("estimateMealMacros failed:", err);
    return null;
  }
}

/** Generate the narrative weekly review. Returns null on failure / no key. */
export async function generateWeeklyReview(payload: string): Promise<string | null> {
  const s = await getSettings();
  const model = resolveModel(s);
  if (!model) return null;
  try {
    const { text } = await generateText({
      model,
      system:
        "You are an encouraging but honest personal fitness and nutrition coach. The user is losing fat while trying to retain muscle, focused on belly fat. Given a week of their data, write a short, motivating review (120-180 words): celebrate concrete wins, name the single biggest thing to fix, and give 2-3 specific, actionable adjustments. Use a warm, direct tone. Avoid medical claims. Refer to waist and strength, not just scale weight.",
      prompt: payload,
    });
    return text.trim();
  } catch (err) {
    console.error("generateWeeklyReview failed:", err);
    return null;
  }
}
