import { saveConceptSessionToStorage, renderInteractiveQuiz } from "./quiz.js";

function escapeHtml(text = "") {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * يعرض نتيجة الشرح والأمثلة والملخص ويُفعّل الاختبار التفاعلي وحفظ السجل في localStorage.
 *
 * @param {Object} options
 * @param {HTMLElement} options.container - العنصر الذي ستُعرض فيه النتيجة
 * @param {Object} options.data - كائن الرد القادم من /api/explain ({ explanation, examples, summary, quiz })
 * @param {Object} options.meta - بيانات المفهوم ({ subject, subjectLabel, concept, level, style, language, id })
 * @param {Function} [options.onBackToExplanation] - دالة اختيارية عند الضغط على زر العودة للشرح
 */
export function renderExplanationWorkspace({
  container,
  data = {},
  meta = {},
  onBackToExplanation = null
}) {
  if (!container) return;

  const language = meta.language === "en" ? "en" : "ar";
  const isEn = language === "en";
  const sessionId = meta.id || `concept_${Date.now()}`;

  const examplesList = Array.isArray(data.examples) ? data.examples : [];
  const quizList = Array.isArray(data.quiz) ? data.quiz : [];

  const savedRecord = saveConceptSessionToStorage({
    id: sessionId,
    subject: meta.subject || "other",
    subjectLabel: meta.subjectLabel || (isEn ? "Study Topic" : "مادة دراسية"),
    concept: meta.concept || (isEn ? "Concept" : "مفهوم دراسي"),
    level: meta.level || "beginner",
    style: meta.style || "simple",
    language,
    explanation: data.explanation || "",
    examples: examplesList,
    summary: data.summary || "",
    quiz: quizList,
    userAnswers: meta.userAnswers || {},
    score: meta.score || {
      correct: 0,
      total: quizList.length,
      percentage: 0
    }
  });

  const labels = isEn
    ? {
        explanationTitle: "Explanation",
        examplesTitle: "Examples",
        summaryTitle: "Quick Summary",
        backToTop: "Back to Explanation",
        copyBtn: "Copy Explanation",
        copiedBtn: "Copied!",
        progressLink: "View Progress"
      }
    : {
        explanationTitle: "الشرح",
        examplesTitle: "أمثلة توضيحية",
        summaryTitle: "ملخص سريع",
        backToTop: "العودة للشرح",
        copyBtn: "نسخ الشرح",
        copiedBtn: "تم النسخ!",
        progressLink: "سجل التقدم"
      };

  const examplesHtml = examplesList.length
    ? `<ul class="fakkha-examples-list">${examplesList
        .map((ex) => `<li>${escapeHtml(ex)}</li>`)
        .join("")}</ul>`
    : "";

  container.innerHTML = `
    <article class="fakkha-explanation-card" id="fakkha-explanation-top">
      <div class="fakkha-explanation-header">
        <div>
          <span class="fakkha-concept-tag">${escapeHtml(savedRecord.subjectLabel)}</span>
          <h2 class="fakkha-concept-heading">${escapeHtml(savedRecord.concept)}</h2>
        </div>
        <div class="fakkha-actions-row">
          <button type="button" class="fakkha-btn fakkha-btn-secondary" id="fakkha-copy-btn">
            ${labels.copyBtn}
          </button>
          <a href="/progress.html" class="fakkha-btn fakkha-btn-secondary">
            ${labels.progressLink}
          </a>
        </div>
      </div>

      <section class="fakkha-section-block">
        <h3>${labels.explanationTitle}</h3>
        <p class="fakkha-explanation-text">${escapeHtml(data.explanation || "")}</p>
      </section>

      ${
        examplesHtml
          ? `<section class="fakkha-section-block">
              <h3>${labels.examplesTitle}</h3>
              ${examplesHtml}
            </section>`
          : ""
      }

      ${
        data.summary
          ? `<section class="fakkha-section-block fakkha-summary-box">
              <h3>${labels.summaryTitle}</h3>
              <p>${escapeHtml(data.summary)}</p>
            </section>`
          : ""
      }
    </article>
    <div id="fakkha-quiz-mount"></div>
  `;

  // زر نسخ الشرح
  const copyBtn = container.querySelector("#fakkha-copy-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const fullText = [
        `${labels.explanationTitle}:\n${data.explanation || ""}`,
        examplesList.length ? `${labels.examplesTitle}:\n- ${examplesList.join("\n- ")}` : "",
        data.summary ? `${labels.summaryTitle}:\n${data.summary}` : ""
      ]
        .filter(Boolean)
        .join("\n\n");

      try {
        await navigator.clipboard.writeText(fullText);
        copyBtn.textContent = labels.copiedBtn;
        setTimeout(() => {
          copyBtn.textContent = labels.copyBtn;
        }, 1800);
      } catch {
        // تجاهل في حال عدم توفر صلاحية الحافظة
      }
    });
  }

  // تشغيل الاختبار التفاعلي وربط زر العودة للشرح
  const quizMount = container.querySelector("#fakkha-quiz-mount");
  const handleBack =
    typeof onBackToExplanation === "function"
      ? onBackToExplanation
      : () => {
          const topEl = container.querySelector("#fakkha-explanation-top");
          if (topEl) {
            topEl.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        };

  renderInteractiveQuiz({
    container: quizMount,
    quizData: quizList,
    sessionId: savedRecord.id,
    initialAnswers: savedRecord.userAnswers || {},
    language,
    onBackToExplanation: handleBack
  });
}