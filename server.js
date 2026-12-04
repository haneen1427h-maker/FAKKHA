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

app.post("/api/explain", async (req, res) => {
  try {
    const { subject, concept, level, style, extra, language } = req.body || {};

    if (!concept || typeof concept !== "string" || !concept.trim()) {
      return res.status(400).json({
        ok: false,
        error: language === "en" ? "Concept is required." : "يرجى إدخال المفهوم أولًا."
      });
    }

    const result = await generateConceptBreakdown({
      subject,
      concept: concept.trim(),
      level,
      style,
      extra,
      language
    });

    return res.status(200).json(result);
  } catch (error) {
    const status = error.statusCode || 500;
    const realMessage =
      error.cause?.message || error.message || "حدث خطأ غير متوقع في الخادم.";
    console.error("API Error:", realMessage);
    return res.status(status).json({
      ok: false,
      error: realMessage
    });
  }
});

app.use((req, res) => {
  res.status(404).json({ ok: false, error: "المسار غير موجود." });
});

app.listen(PORT, () => {
  console.log(`FAKKHA server running at http://localhost:${PORT}`);
});
