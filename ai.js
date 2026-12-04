import { GoogleGenAI } from "@google/genai";
import { getSystemPrompt, buildUserPrompt } from "./prompts.js";

const MODELS_TO_TRY = [
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-3.5-flash"
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    const err = new Error("مفتاح GEMINI_API_KEY غير موجود في ملف .env");
    err.statusCode = 500;
    throw err;
  }
  return new GoogleGenAI({ apiKey: apiKey.trim() });
}

function isRetryableError(error) {
  const msg = String(error?.cause?.message || error?.message || "").toLowerCase();
  const status = error?.statusCode || error?.status;
  return (
    status === 503 ||
    status === 429 ||
    msg.includes("503") ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("overloaded") ||
    msg.includes("rate limit")
  );
}

function isModelNotFoundError(error) {
  const msg = String(error?.cause?.message || error?.message || "").toLowerCase();
  const status = error?.statusCode || error?.status;
  return (
    status === 404 ||
    msg.includes("404") ||
    msg.includes("not_found") ||
    msg.includes("no longer available")
  );
}

async function generateWithFallback(ai, params, maxRetriesPerModel = 2) {
  let lastError;

  for (const modelName of MODELS_TO_TRY) {
    for (let attempt = 1; attempt <= maxRetriesPerModel; attempt++) {
      try {
        return await ai.models.generateContent({
          ...params,
          model: modelName
        });
      } catch (error) {
        lastError = error;

        if (isModelNotFoundError(error)) {
          break;
        }

        if (isRetryableError(error) && attempt < maxRetriesPerModel) {
          await sleep(attempt * 1500);
          continue;
        }

        if (isRetryableError(error)) {
          break;
        }

        throw error;
      }
    }
  }

  throw lastError;
}

export async function generateConceptBreakdown(payload) {
  const ai = getAiClient();
  const language = payload.language === "en" ? "en" : "ar";
  const systemInstruction = getSystemPrompt(language);
  const prompt = buildUserPrompt({ ...payload, language });

  try {
    const response = await generateWithFallback(ai, {
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.5
      }
    });

    const text = response.text;
    if (!text) {
      const err = new Error("لم يتم استلام نص من خدمة الذكاء الاصطناعي");
      err.statusCode = 502;
      throw err;
    }

    const parsed = JSON.parse(text);
    return {
      ok: true,
      data: parsed
    };
  } catch (error) {
    const message =
      error?.cause?.message ||
      error?.message ||
      "تعذر الاتصال بخدمة الذكاء الاصطناعي أو معالجة الرد";
    const err = new Error(message);
    err.statusCode = error?.statusCode || 500;
    err.cause = error;
    throw err;
  }
}