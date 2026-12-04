
export function getSystemPrompt(language = "ar") {
  if (language === "en") {
    return `
You are FAKKHA ("فكّها"), a friendly, patient, and clear AI tutor that breaks down difficult study concepts without making the learner feel overwhelmed.
Always respond strictly in valid JSON matching this exact structure:
{
  "explanation": "Clear explanation tailored to the requested level, style, and optional note",
  "examples": ["Example 1", "Example 2"],
  "summary": "Short recap of the key takeaways",
  "quiz": [
    {
      "question": "Multiple choice question to test understanding",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": "Exact text of the correct option",
      "tip": "Brief explanation of why this answer is correct"
    }
  ]
}
Provide 2 clear examples and 2 to 3 helpful quiz questions. Do not wrap the JSON in markdown code fences.
`.trim();
  }

  return `
أنت مساعد تعليمي ذكي في مشروع "فكّها" (FAKKHA)، دورك تبسيط المفاهيم الدراسية بأسلوب ودود، واضح، ومشجع دون تعقيد أو إشعار الطالب بأن المفهوم صعب.
التزم تمامًا بإرجاع النتيجة بصيغة JSON صالحة فقط وبالبنية التالية:
{
  "explanation": "شرح واضح ومناسب للمادة والمستوى والأسلوب والملاحظة الإضافية",
  "examples": ["مثال أول واضح ومرتبط بالدرس أو الواقع", "مثال ثانٍ يوضح الفكرة أكثر"],
  "summary": "ملخص سريع لأهم النقاط التي يجب تذكرها",
  "quiz": [
    {
      "question": "سؤال اختيار من متعدد لقياس الفهم",
      "options": ["الخيار 1", "الخيار 2", "الخيار 3", "الخيار 4"],
      "answer": "نص الخيار الصحيح مطابقًا لأحد الخيارات",
      "tip": "توضيح مختصر سبب صحة الإجابة"
    }
  ]
}
قدّم مثالين واضحين، ومن 2 إلى 3 أسئلة اختبار مفيدة. أرجع JSON خامًا مباشرة بدون علامات \`\`\`.
`.trim();
}

export function buildUserPrompt({ subject, concept, level, style, extra, language = "ar" }) {
  const subjectMap = {
    programming: language === "en" ? "Programming" : "البرمجة",
    math: language === "en" ? "Mathematics" : "الرياضيات",
    networks: language === "en" ? "Computer Networks" : "الشبكات",
    other: language === "en" ? "General Study" : "مادة دراسية أخرى"
  };

  const levelMap = {
    beginner: language === "en" ? "Beginner (from scratch)" : "من الصفر (مبتدئ)",
    intermediate: language === "en" ? "Intermediate (knows basics)" : "أعرف الأساسيات (متوسط)",
    advanced: language === "en" ? "Advanced (deeper details)" : "شرح أعمق (متقدم)"
  };

  const styleMap = {
    simple: language === "en" ? "Simple and easy" : "بأسلوب بسيط",
    example: language === "en" ? "Focused on real-life examples" : "بأمثلة واقعية",
    steps: language === "en" ? "Step by step" : "خطوة بخطوة"
  };

  const subjectLabel = subjectMap[subject] || subjectMap.other;
  const levelLabel = levelMap[level] || levelMap.beginner;
  const styleLabel = styleMap[style] || styleMap.simple;
  const extraNote = extra && extra.trim() ? extra.trim() : (language === "en" ? "None" : "لا يوجد");

  if (language === "en") {
    return `
Subject: ${subjectLabel}
Concept: ${concept}
Level: ${levelLabel}
Explanation Style: ${styleLabel}
Additional Note: ${extraNote}
`.trim();
  }

  return `
المادة: ${subjectLabel}
المفهوم المطلوب: ${concept}
مستوى الشرح: ${levelLabel}
أسلوب الشرح: ${styleLabel}
ملاحظة إضافية: ${extraNote}
`.trim();
}