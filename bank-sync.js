
(async function () {
  "use strict";

  const label = document.createElement("div");
  label.style.cssText =
    "font-size:13px;margin-top:8px;";
  label.textContent = "中央 Excel 題庫讀取中...";
  document.querySelector("header").appendChild(label);

  try {
    if (!window.XLSX) {
      throw new Error("Excel 元件未載入");
    }

    const response = await fetch(
      "./question-bank.xlsx?t=" + Date.now(),
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error("找不到中央 Excel 題庫");
    }

    const buffer = await response.arrayBuffer();

    const workbook = XLSX.read(buffer, {
      type: "array"
    });

    const sheet = workbook.Sheets["題庫總表"];

    if (!sheet) {
      throw new Error("找不到「題庫總表」工作表");
    }

    const rows = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      defval: ""
    });

    const headers = (rows.shift() || []).map(
      v => String(v).replace(/\s/g, "")
    );

    const required = [
      "題目編號",
      "關卡",
      "題目",
      "選項A",
      "選項B",
      "選項C",
      "選項D",
      "正確答案",
      "答案解析",
      "啟用狀態"
    ];

    for (const h of required) {
      if (!headers.includes(h)) {
        throw new Error("缺少欄位：" + h);
      }
    }

    const newBank = [];
    const ids = new Set();
    const questions = new Set();

    rows.forEach((r, i) => {
      if (!r.some(v => String(v).trim())) return;

      const get = h =>
        String(r[headers.indexOf(h)] ?? "").trim();

      const enabled = get("啟用狀態");

      if (enabled === "否") return;

      if (enabled !== "是") {
        throw new Error(
          `第 ${i + 2} 列啟用狀態錯誤`
        );
      }

      const id = get("題目編號");
      const level = Number(get("關卡"));
      const question = get("題目");

      const options = ["A", "B", "C", "D"].map(
        a => get("選項" + a)
      );

      const answer = ["A", "B", "C", "D"].indexOf(
        get("正確答案").toUpperCase()
      );

      const explanation = get("答案解析");

      if (
        !id ||
        ids.has(id) ||
        !Number.isInteger(level) ||
        level < 1 ||
        level > 5 ||
        !question ||
        questions.has(question) ||
        options.some(o => !o) ||
        new Set(options).size !== 4 ||
        answer < 0 ||
        !explanation
      ) {
        throw new Error(
          `第 ${i + 2} 列資料不完整、重複或格式錯誤`
        );
      }

      ids.add(id);
      questions.add(question);

      newBank.push({
        id,
        level,
        question,
        options,
        answer,
        explanation
      });
    });

    if (newBank.length < 5) {
      throw new Error("至少需要五道啟用題目");
    }

    const changed =
      JSON.stringify(bank) !== JSON.stringify(newBank);

    if (changed) {
      bank = newBank;
      completed = [];
      mistakes = [];

      localStorage.setItem(
        "adventureSeenV4", "[]"
      );

      persist();
    }

    if (
      !el("home").classList.contains("hidden")
    ) {
      showHome();
    }

    label.style.color = "#90EE90";

    label.textContent =
      "V5.1｜中央 Excel 題庫同步成功｜共 " +
      bank.length + " 題";

  } catch (error) {
    console.error("中央題庫同步失敗：", error);

    label.style.color = "#ffcc66";

    label.textContent =
      "V5.1｜同步失敗：" +
      error.message +
      "｜目前使用本機題庫";
  }
})();
