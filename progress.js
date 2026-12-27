const STORAGE_KEY = "fakkha_progress_v1";
const LANG_KEY = "fakkha-language";

let language = localStorage.getItem(LANG_KEY) || "ar";
const t = (ar, en) => (language === "en" ? en : ar);

const SUBJECTS = {
  programming: ["برمجة", "Programming"],
  math: ["رياضيات", "Math"],
  networks: ["شبكات", "Networks"],
  other: ["مادة أخرى", "Other"]
};

function subjectName(item) {
  const names = SUBJECTS[item.subject];
  return names ? t(names[0], names[1]) : item.subjectLabel || t("مادة", "Subject");
}

function loadRecords() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error(err);
    return [];
  }
}

function saveRecords(records) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (err) {
    console.error(err);
  }
}

function escapeText(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDate(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(t("ar-SA", "en-US"), {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function applyLanguage() {
  document.documentElement.lang = language;
  document.documentElement.dir = t("rtl", "ltr");
  document.title = t("سجل تقدم الطالب | فكّها", "Student Progress | FAKKHA");
  document.querySelectorAll("[data-ar][data-en]").forEach((el) => {
    el.textContent = el.dataset[language];
  });
  document.getElementById("lang-btn").textContent = t("English", "العربية");
}

function renderProgressPage() {
  applyLanguage();

  const records = loadRecords();
  const withQuiz = records.filter((r) => r.score && r.score.total > 0);
  const average = withQuiz.length
    ? Math.round(withQuiz.reduce((sum, r) => sum + Number(r.score.percentage || 0), 0) / withQuiz.length)
    : 0;
  const correct = records.reduce((sum, r) => sum + Number(r.score?.correct || 0), 0);

  const stat = (label, value) => `
    <div class="stat-card">
      <div>${label}</div>
      <div class="stat-value">${value}</div>
    </div>`;

  document.getElementById("progress-stats").innerHTML =
    stat(t("عدد المفاهيم المشروحة", "Concepts explained"), records.length) +
    stat(t("متوسط درجات الاختبارات", "Average quiz score"), average + "%") +
    stat(t("إجمالي الإجابات الصحيحة", "Total correct answers"), correct);

  const history = document.getElementById("progress-history");

  if (records.length === 0) {
    history.innerHTML = `
      <div class="history-card">
        <div>
          <strong>${t("لا توجد مفاهيم محفوظة بعد", "No saved concepts yet")}</strong>
          <p style="margin: 6px 0 0; color: #6b7280;">
            ${t("ابدأ بشرح مفهوم جديد وحل اختباره ليظهر سجلك ونتائجك هنا تلقائيًا.",
                "Explain a new concept and take its quiz to see your history and results here.")}
          </p>
        </div>
        <a href="./input.html" class="fakkha-btn fakkha-btn-primary">${t("ابدأ الآن", "Start now")}</a>
      </div>`;
    return;
  }

  history.innerHTML = records
    .map((item) => {
      const score = item.score || { correct: 0, total: 0, percentage: 0 };
      const date = formatDate(item.updatedAt);
      return `
        <article class="history-card">
          <div>
            <span class="fakkha-concept-tag">${escapeText(subjectName(item))}</span>
            <h3 style="margin: 6px 0 4px;">${escapeText(item.concept || t("مفهوم", "Concept"))}</h3>
            <div style="color: #6b7280; font-size: 0.9rem;">
              ${date ? t("آخر تحديث: ", "Last updated: ") + escapeText(date) : ""}
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            <span class="fakkha-score-badge">
              ${t("الدرجة", "Score")}: ${score.correct}/${score.total} (${score.percentage}%)
            </span>
            <button type="button" class="fakkha-btn fakkha-btn-danger delete-item-btn"
                    data-delete-id="${escapeText(item.id)}">
              ${t("حذف", "Delete")}
            </button>
          </div>
        </article>`;
    })
    .join("");

  history.querySelectorAll(".delete-item-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-delete-id");
      saveRecords(loadRecords().filter((r) => r.id !== id));
      renderProgressPage();
    });
  });
}

document.getElementById("lang-btn").addEventListener("click", () => {
  language = t("en", "ar");
  localStorage.setItem(LANG_KEY, language);
  renderProgressPage();
});

document.getElementById("clear-progress-btn").addEventListener("click", () => {
  saveRecords([]);
  renderProgressPage();
});

renderProgressPage();
