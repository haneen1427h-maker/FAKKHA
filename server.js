import { GoogleGenAI } from "@google/genai";
import { getSystemPrompt, buildUserPrompt } from "./prompts.js";

const MODELS_TO_TRY = [
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-3.8-flash"
];

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    const err = new Error("مفتاح GEMINI_API_KEY غير موجود في ملف .env");
    err.statusCode = 500;
    throw err;
  }
  return new GoogleGenAI({ apiKey: apiKey.trim() });
}

function canTryNextModel(error) {
  const msg = String(error?.cause?.message || error?.message || "").toLowerCase();
  const status = error?.statusCode || error?.status;
  return (
    [404, 429, 503].includes(status) ||
    /404|429|503|not_found|no longer available|unavailable|high demand|overloaded|rate limit/.test(msg)
  );
}

async function generateWithFallback(ai, params) {
  let lastError;

  for (const modelName of MODELS_TO_TRY) {
    try {
      return await ai.models.generateContent({ ...params, model: modelName });
    } catch (error) {
      lastError = error;
      if (!canTryNextModel(error)) throw error;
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
        responseMimeType: "application/json"
      }
    });

    const text = response.text;
    if (!text) {
      const err = new Error("لم يتم استلام نص من خدمة الذكاء الاصطناعي");
      err.statusCode = 502;
      throw err;
    }

    return { ok: true, data: JSON.parse(text) };
  } catch (error) {
    const err = new Error(error?.message || "تعذر الاتصال بخدمة الذكاء الاصطناعي");
    err.statusCode = error?.statusCode || error?.status || 500;
    err.cause = error;
    throw err;
  }
}
