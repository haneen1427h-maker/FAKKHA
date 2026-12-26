import dotenv from "dotenv";
dotenv.config();

import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { generateConceptBreakdown } from "./ai.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

function isBusy(error) {
  const text = String(error.cause?.message || error.message || "");
  return error.statusCode === 503 || error.status === 503 ||
    /503|UNAVAILABLE|overloaded|high demand/i.test(text);
}

async function generateWithRetry(data, attempts = 3) {
  for (let i = 1; ; i++) {
    try {
      return await generateConceptBreakdown(data);
    } catch (error) {
      if (!isBusy(error) || i >= attempts) throw error;
      await new Promise(resolve => setTimeout(resolve, i * 1500));
    }
  }
}

app.post("/api/explain", async (req, res) => {
  const { subject, concept, level, style, extra, language } = req.body || {};
  const en = language === "en";

  try {
    if (!concept || typeof concept !== "string" || !concept.trim()) {
      return res.status(400).json({
        ok: false,
        error: en ? "Concept is required." : "يرجى إدخال المفهوم أولًا."
      });
    }

    const result = await generateWithRetry({
      subject,
      concept: concept.trim(),
      level,
      style,
      extra,
      language
    });

    return res.status(200).json(result);
  } catch (error) {
    console.error("API Error:", error.cause?.message || error.message);

    const busy = isBusy(error);
    const message = busy
      ? (en ? "The service is busy right now. Please try again shortly."
            : "الخدمة مشغولة حاليًا، حاولي بعد قليل.")
      : (en ? "Something went wrong. Please try again."
            : "صار خطأ غير متوقع، حاولي مرة ثانية.");

    return res.status(busy ? 503 : 500).json({ ok: false, error: message });
  }
});

app.use((req, res) => {
  res.status(404).json({ ok: false, error: "المسار غير موجود." });
});

app.listen(PORT, () => {
  console.log("FAKKHA server running at http://localhost:" + PORT);
});
