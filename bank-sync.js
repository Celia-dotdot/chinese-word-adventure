
(async function () {
  "use strict";

  try {
    const response = await fetch(
      "./question-bank.json?t=" + Date.now(),
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error("中央題庫讀取失敗");
    }

    const newBank = await response.json();

    const valid =
      Array.isArray(newBank) &&
      newBank.length >= 5 &&
      newBank.every(q =>
        Number.isInteger(q.level) &&
        q.level >= 1 &&
        q.level <= 5 &&
        typeof q.question === "string" &&
        Array.isArray(q.options) &&
        q.options.length >= 2 &&
        q.options.every(o => typeof o === "string") &&
        Number.isInteger(q.answer) &&
        q.answer >= 0 &&
        q.answer < q.options.length &&
        typeof q.explanation === "string"
      );

    if (!valid) {
      throw new Error("中央題庫格式錯誤");
    }

    const changed =
      JSON.stringify(bank) !== JSON.stringify(newBank);

    if (changed) {
      bank = newBank;
      completed = [];
      mistakes = [];

      localStorage.setItem("adventureSeenV4", "[]");

      persist();
    }

    showHome();

    const label = document.createElement("div");

    label.textContent =
      "V5.0｜中央題庫同步成功｜共 " +
      bank.length + " 題";

    label.style.cssText =
      "font-size:13px;color:#90EE90;margin-top:8px;";

    document.querySelector("header").appendChild(label);

  } catch (error) {

    console.error("題庫同步失敗：", error);

    const label = document.createElement("div");

    label.textContent =
      "中央題庫同步失敗，目前使用本機題庫";

    label.style.cssText =
      "font-size:13px;color:#ffcc66;margin-top:8px;";

    document.querySelector("header").appendChild(label);
  }
})();
