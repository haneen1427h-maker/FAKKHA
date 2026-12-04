const STORAGE_KEY = "fakkha_progress_v1";

function readProgressStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("خطأ في قراءة localStorage:", err);
    return [];
  }
}

function writeProgressStore(records) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (err) {
    console.error("خطأ في حفظ localStorage:", err);
  }
}

export function saveConceptSessionToStorage(sessionPayload) {
  if (!sessionPayload || !sessionPayload.id) return;

  const records = readProgressStore();
  const existingIndex = records.findIndex((item) => item.id === sessionPayload.id);

  const normalizedRecord = {
    id: sessionPayload.id,
    subject: sessionPayload.subject || "other",
    subjectLabel: sessionPayload.subjectLabel || "مادة دراسية",
    concept: sessionPayload.concept || "مفهوم دراسي",
    level: sessionPayload.level || "beginner",
    style: sessionPayload.style || "simple",
    language: sessionPayload.language || "ar",
    explanation: sessionPayload.explanation || "",
    examples: Array.isArray(sessionPayload.examples) ? sessionPayload.examples : [],
    summary: sessionPayload.summary || "",
    quiz: Array.isArray(sessionPayload.quiz) ? sessionPayload.quiz : [],
    userAnswers: sessionPayload.userAnswers || {},
    score: sessionPayload.score || {
      correct: 0,
      total: Array.isArray(sessionPayload.quiz) ? sessionPayload.quiz.length : 0,
      percentage: 0
    },
    updatedAt: new Date().toISOString()
  };

  if (existingIndex >= 0) {
    records[existingIndex] = {
      ...records[existingIndex],
      ...normalizedRecord,
      userAnswers:
        sessionPayload.userAnswers !== undefined
          ? sessionPayload.userAnswers
          : records[existingIndex].userAnswers,
      score:
        sessionPayload.score !== undefined
          ? sessionPayload.score
          : records[existingIndex].score,
      updatedAt: new Date().toISOString()
    };
  } else {
    records.unshift(normalizedRecord);
  }

  writeProgressStore(records);
  return normalizedRecord;
}

function calculateScore(quizList, userAnswers) {
  const total = Array.isArray(quizList) ? quizList.length : 0;
  let correct = 0;

  quizList.forEach((q, idx) => {
    const chosen = userAnswers[idx];
    if (chosen !== undefined && String(chosen).trim() === String(q.answer).trim()) {
      correct += 1;
    }
  });

  const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
  return { correct, total, percentage };
}

export function renderInteractiveQuiz({
  container,
  quizData = [],
  sessionId,
  initialAnswers = {},
  language = "ar",
  onBackToExplanation = null
}) {
  if (!container) return;

  const isEn = language === "en";
  const questions = Array.isArray(quizData) ? quizData.filter((q) => q && q.question) : [];

  if (questions.length === 0) {
    container.innerHTML = "";
    return;
  }

  let userAnswers = { ...initialAnswers };

  const labels = isEn
    ? {
        title: "Test Your Understanding",
        score: (c, t, p) => `Score: ${c}/${t} (${p}%)`,
        answered: (a, t) => `Answered ${a} of ${t} questions`,
        correctBadge: "Correct answer!",
        wrongBadge: "Not quite — here is why:",
        correctAnswerIs: "Correct answer:",
        retry: "Retry Quiz",
        backToExplanation: "Back to Explanation",
        finalMsgHigh: "Awesome job! You have a strong grasp of this concept.",
        finalMsgMid: "Good progress! Review the tips above and try again to boost your score.",
        finalMsgLow: "Keep going! Re-read the explanation or retry the quiz."
      }
    : {
        title: "اختبر فهمك",
        score: (c, t, p) => `النتيجة: ${c} من ${t} (${p}%)`,
        answered: (a, t) => `تمت الإجابة على ${a} من أصل ${t} أسئلة`,
        correctBadge: "إجابة صحيحة! أحسنت.",
        wrongBadge: "إجابة غير دقيقة — إليك التوضيح:",
        correctAnswerIs: "الإجابة الصحيحة:",
        retry: "إعادة المحاولة",
        backToExplanation: "العودة للشرح",
        finalMsgHigh: "ممتاز جدًا! فهمك للمفهوم واضح وقوي.",
        finalMsgMid: "تقدم جيد! راجع التوضيحات وأعد المحاولة لرفع درجتك.",
        finalMsgLow: "لا تقلق! راجع الشرح أو أعد محاولة الاختبار خطوة بخطوة."
      };

  function persistQuizState(scoreObj) {
    if (!sessionId) return;
    const records = readProgressStore();
    const idx = records.findIndex((item) => item.id === sessionId);
    if (idx >= 0) {
      records[idx] = {
        ...records[idx],
        userAnswers: { ...userAnswers },
        score: scoreObj,
        updatedAt: new Date().toISOString()
      };
      writeProgressStore(records);
    }
  }

  function render() {
    const scoreObj = calculateScore(questions, userAnswers);
    const answeredCount = Object.keys(userAnswers).length;
    const allAnswered = answeredCount === questions.length;

    container.innerHTML = "";

    const wrapper = document.createElement("section");
    wrapper.className = "fakkha-quiz-wrapper";

    // الهيدر والنتيجة الحالية
    const header = document.createElement("div");
    header.className = "fakkha-quiz-header";

    const titleEl = document.createElement("h3");
    titleEl.className = "fakkha-quiz-title";
    titleEl.textContent = labels.title;

    const badgeEl = document.createElement("span");
    badgeEl.className = "fakkha-score-badge";
    badgeEl.textContent = labels.score(scoreObj.correct, scoreObj.total, scoreObj.percentage);

    header.append(titleEl, badgeEl);
    wrapper.appendChild(header);

    // بطاقات الأسئلة
    questions.forEach((q, qIndex) => {
      const card = document.createElement("div");
      card.className = "fakkha-question-card";

      const qText = document.createElement("p");
      qText.className = "fakkha-question-text";
      qText.textContent = `${qIndex + 1}. ${q.question}`;
      card.appendChild(qText);

      const optionsList = document.createElement("div");
      optionsList.className = "fakkha-options-list";

      const selectedOption = userAnswers[qIndex];
      const hasAnswered = selectedOption !== undefined;
      const isCorrectChoice =
        hasAnswered && String(selectedOption).trim() === String(q.answer).trim();

      const options = Array.isArray(q.options) ? q.options : [];
      options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "fakkha-option-btn";
        btn.textContent = opt;
        btn.disabled = hasAnswered;

        if (hasAnswered) {
          const isThisOptionCorrect = String(opt).trim() === String(q.answer).trim();
          const isThisOptionSelected = String(opt).trim() === String(selectedOption).trim();

          if (isThisOptionCorrect) {
            btn.classList.add("is-correct");
          } else if (isThisOptionSelected && !isThisOptionCorrect) {
            btn.classList.add("is-wrong");
          }
        }

        btn.addEventListener("click", () => {
          if (userAnswers[qIndex] !== undefined) return;
          userAnswers[qIndex] = opt;
          const updatedScore = calculateScore(questions, userAnswers);
          persistQuizState(updatedScore);
          render();
        });

        optionsList.appendChild(btn);
      });

      card.appendChild(optionsList);

      // التغذية الراجعة الفورية بعد اختيار الإجابة
      if (hasAnswered) {
        const feedback = document.createElement("div");
        feedback.className = `fakkha-feedback-box ${isCorrectChoice ? "correct" : "wrong"}`;

        const statusLine = document.createElement("div");
        statusLine.style.fontWeight = "700";
        statusLine.textContent = isCorrectChoice ? labels.correctBadge : labels.wrongBadge;
        feedback.appendChild(statusLine);

        if (!isCorrectChoice && q.answer) {
          const correctAnsLine = document.createElement("div");
          correctAnsLine.style.marginTop = "4px";
          correctAnsLine.textContent = `${labels.correctAnswerIs} ${q.answer}`;
          feedback.appendChild(correctAnsLine);
        }

        if (q.tip) {
          const tipLine = document.createElement("div");
          tipLine.style.marginTop = "6px";
          tipLine.textContent = q.tip;
          feedback.appendChild(tipLine);
        }

        card.appendChild(feedback);
      }

      wrapper.appendChild(card);
    });

    // ملخص النتيجة والأزرار
    const summaryBox = document.createElement("div");
    summaryBox.className = "fakkha-quiz-summary";

    const progressLine = document.createElement("div");
    progressLine.style.fontWeight = "700";
    progressLine.textContent = `${labels.answered(answeredCount, questions.length)} — ${labels.score(
      scoreObj.correct,
      scoreObj.total,
      scoreObj.percentage
    )}`;
    summaryBox.appendChild(progressLine);

    if (allAnswered) {
      const msgLine = document.createElement("p");
      msgLine.style.margin = "8px 0 0";
      msgLine.textContent =
        scoreObj.percentage >= 70
          ? labels.finalMsgHigh
          : scoreObj.percentage >= 40
            ? labels.finalMsgMid
            : labels.finalMsgLow;
      summaryBox.appendChild(msgLine);
    }

    const actionsRow = document.createElement("div");
    actionsRow.className = "fakkha-actions-row";

    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "fakkha-btn fakkha-btn-primary";
    retryBtn.textContent = labels.retry;
    retryBtn.addEventListener("click", () => {
      userAnswers = {};
      const resetScore = calculateScore(questions, userAnswers);
      persistQuizState(resetScore);
      render();
      wrapper.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    actionsRow.appendChild(retryBtn);

    if (typeof onBackToExplanation === "function") {
      const backBtn = document.createElement("button");
      backBtn.type = "button";
      backBtn.className = "fakkha-btn fakkha-btn-secondary";
      backBtn.textContent = labels.backToExplanation;
      backBtn.addEventListener("click", onBackToExplanation);
      actionsRow.appendChild(backBtn);
    }

    summaryBox.appendChild(actionsRow);
    wrapper.appendChild(summaryBox);
    container.appendChild(wrapper);
  }

  render();
}