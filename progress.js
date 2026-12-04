const STORAGE_KEY = "fakkha_progress_v1";

function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("خطأ في قراءة سجل التقدم:", err);
    return [];
  }
}

function saveRecords(records) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (err) {
    console.error("خطأ في تحديث سجل التقدم:", err);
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
  return date.toLocaleString("ar-SA", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function renderProgressPage() {
  const statsContainer = document.getElementById("progress-stats");
  const historyContainer = document.getElementById("progress-history");
  const clearBtn = document.getElementById("clear-progress-btn");

  const records = loadRecords();

  const totalConcepts = records.length;
  const recordsWithQuiz = records.filter((r) => r.score && r.score.total > 0);
  const avgPercentage =
    recordsWithQuiz.length > 0
      ? Math.round(
          recordsWithQuiz.reduce((sum, r) => sum + Number(r.score.percentage || 0), 0) /
            recordsWithQuiz.length
        )
      : 0;
  const totalCorrect = records.reduce((sum, r) => sum + Number(r.score?.correct || 0), 0);

  if (statsContainer) {
    statsContainer.innerHTML = `
      <div class="stat-card">
        <div>عدد المفاهيم المشروحة</div>
        <div class="stat-value">${totalConcepts}</div>
      </div>
      <div class="stat-card">
        <div>متوسط درجات الاختبارات</div>
        <div class="stat-value">${avgPercentage}%</div>
      </div>
      <div class="stat-card">
        <div>إجمالي الإجابات الصحيحة</div>
        <div class="stat-value">${totalCorrect}</div>
      </div>
    `;
  }

  if (historyContainer) {
    if (records.length === 0) {
      historyContainer.innerHTML = `
        <div class="history-card">
          <div>
            <strong>لا توجد مفاهيم محفوظة بعد</strong>
            <p style="margin: 6px 0 0; color: #6b7280;">
              ابدأ بشرح مفهوم جديد وحل اختباره ليظهر سجلك ونتائجك هنا تلقائيًا.
            </p>
          </div>
          <a href="./input.html" class="fakkha-btn fakkha-btn-primary">ابدأ الآن</a>
        </div>
      `;
    } else {
      historyContainer.innerHTML = records
        .map((item) => {
          const score = item.score || { correct: 0, total: 0, percentage: 0 };
          const dateLabel = formatDate(item.updatedAt);
          return `
            <article class="history-card" data-id="${escapeText(item.id)}">
              <div>
                <span class="fakkha-concept-tag">${escapeText(item.subjectLabel || "مادة")}</span>
                <h3 style="margin: 6px 0 4px;">${escapeText(item.concept || "مفهوم")}</h3>
                <div style="color: #6b7280; font-size: 0.9rem;">
                  ${dateLabel ? `آخر تحديث: ${escapeText(dateLabel)}` : ""}
                </div>
              </div>
              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <span class="fakkha-score-badge">
                  الدرجة: ${score.correct}/${score.total} (${score.percentage}%)
                </span>
                <button
                  type="button"
                  class="fakkha-btn fakkha-btn-danger delete-item-btn"
                  data-delete-id="${escapeText(item.id)}"
                >
                  حذف
                </button>
              </div>
            </article>
          `;
        })
        .join("");

      historyContainer.querySelectorAll(".delete-item-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const targetId = btn.getAttribute("data-delete-id");
          const updated = loadRecords().filter((r) => r.id !== targetId);
          saveRecords(updated);
          renderProgressPage();
        });
      });
    }
  }

  if (clearBtn) {
    clearBtn.onclick = () => {
      if (loadRecords().length === 0) return;
      saveRecords([]);
      renderProgressPage();
    };
  }
}

document.addEventListener("DOMContentLoaded", renderProgressPage);