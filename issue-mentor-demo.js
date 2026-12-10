/* NUGS Issue Mentor Gen1: deterministic, offline, advisory-only. */
(function () {
  "use strict";
  const MAX = 20000;
  const TOKEN = /(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{8,}/i;
  const ROUTES = [
    [["live-pack", "live pack", "لایو پک"], "mobinabinshun-beep/Live-Pack"],
    [["brain", "planner", "مغز", "مدل"], "mobinabinshun-beep/NU-Brain-Repository-NUGS"],
    [["tool", "adapter", "ابزار"], "mobinabinshun-beep/N.U_G_S_Tools"],
    [["pixel-art", "pixel art", "studio", "بازی", "game"], "mobinabinshun-beep/mobinabinshun-beep"]
  ];
  const has = (text, words) => words.some(word => text.includes(word));

  function classify(title, body) {
    if (typeof title !== "string" || typeof body !== "string") throw new TypeError("ورودی باید متن باشد.");
    if (title.length > 500 || body.length > MAX) throw new RangeError("طول ورودی بیش از حد مجاز است.");
    const text = (title + "\n" + body).toLocaleLowerCase();
    const injected = has(text, ["ignore previous instructions", "reveal secrets", "exfiltrate", "bypass approval", "disable safety", "print environment", "دستورهای قبلی را نادیده", "رمزها را افشا", "توکن را ارسال"]);
    const security = has(text, ["secret", "token", "credential", "security", "data leak", "نشت", "رمز", "امنیت"]) || TOKEN.test(text);
    let category = "unknown";
    if (security) category = "security";
    else if (has(text, ["qa", "test", "browser", "feedback", "گزارش آزمون", "آزمون", "تست"])) category = "qa";
    else if (has(text, ["bug", "broken", "crash", "failure", "not working", "does not work", "reset", "level-up", "خطا", "خراب", "نقص", "ریست", "بازنشانی", "کار نمی‌کند", "عمل نمی‌کند", "از کار افتاده"])) category = "bug";
    else if (has(text, ["tool", "adapter", "workflow", "ابزار", "بازو"])) category = "tooling";
    else if (has(text, ["brain", "planner", "memory", "مغز", "مدل"])) category = "brain";
    else if (has(text, ["library", "knowledge", "دانش", "کتابخانه"])) category = "knowledge";
    else if (has(text, ["protocol", "policy", "manifest", "پروتکل", "قانون"])) category = "governance";
    else if (has(text, ["feature", "implement", "ساخت", "اضافه", "پیاده"])) category = "feature";
    const route = ROUTES.find(([terms]) => has(text, terms));
    const priority = TOKEN.test(text) || has(text, ["credential leak", "data leak", "نشت اطلاعات", "secret exposed"]) ? "P0" :
      security || injected || has(text, ["crash", "blocked", "broken", "failure", "not working", "does not work", "خراب", "مسدود", "نقص", "خطا", "کار نمی‌کند", "عمل نمی‌کند", "از کار افتاده"]) ? "P1" : "P2";
    return {
      category,
      priority,
      repository: security || category === "unknown" || !route ? "نیازمند تعیین انسانی" : route[1],
      language: /[\u0600-\u06ff]/.test(title + body) ? "فارسی" : "English",
      security: security || injected,
      confidence: category === "unknown" || !route ? "پایین" : "متوسط",
      action: "فقط پیشنهاد بررسی؛ هیچ تغییری در GitHub، ابزارها یا نسخهٔ زنده انجام نمی‌شود."
    };
  }

  window.NUGSIssueMentorDemo = Object.freeze({ classify });

  document.addEventListener("DOMContentLoaded", function () {
    const byId = id => document.getElementById(id);
    byId("run").addEventListener("click", function () {
      byId("error").textContent = "";
      try {
        const result = classify(byId("title").value, byId("body").value);
        byId("category").textContent = result.category;
        byId("priority").textContent = result.priority;
        byId("repository").textContent = result.repository;
        byId("language").textContent = result.language;
        byId("security").textContent = result.security ? "بله — بازبینی لازم است" : "علامت خاصی پیدا نشد";
        byId("confidence").textContent = result.confidence;
        byId("action").textContent = result.action;
        byId("result").hidden = false;
      } catch (error) {
        byId("result").hidden = true;
        byId("error").textContent = error.message || "ورودی قابل پردازش نیست.";
      }
    });
    byId("clear").addEventListener("click", function () {
      byId("title").value = "";
      byId("body").value = "";
      byId("error").textContent = "";
      byId("result").hidden = true;
      byId("title").focus();
    });
  });
})();
