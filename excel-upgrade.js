
/* V4.1 - Shared Question Bank Adventure */

(() => {
  "use strict";

  const VERSION = "V4.1";
  const QUESTION_COUNT = 5;
  const PASS_RATE = 0.8;

  const VERSION_KEY = "adventureVersion";
  const BANK_KEY = "adventureBankV4";
  const SEEN_KEY = "adventureSeenV4";

  const originalStart = start;
  const originalRender = renderQuestion;
  const originalOpenAdmin = openAdmin;
  const originalSaveBank = saveBank;

  function questionKey(q) {
    return q.id || q.question;
  }

  function shuffle(items) {
    const result = [...items];

    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] =
        [result[j], result[i]];
    }

    return result;
  }

  function syncAdventure() {
    const signature = JSON.stringify(bank);

    if (
      localStorage.getItem(VERSION_KEY) !== VERSION ||
      localStorage.getItem(BANK_KEY) !== signature
    ) {
      completed = [];

      localStorage.setItem(SEEN_KEY, "[]");
      localStorage.setItem(VERSION_KEY, VERSION);
      localStorage.setItem(BANK_KEY, signature);

      persist();
    }
  }

  function isUnlocked(n) {
    return bank.length >= QUESTION_COUNT &&
      (
        n === 1 ||
        completed.includes(n - 1) ||
        completed.includes(n)
      );
  }

  /* =========================
     HOME AND MAP
  ========================= */

  showHome = function () {
    syncAdventure();

    el("home").classList.remove("hidden");
    el("game").classList.add("hidden");
    el("admin").classList.add("hidden");

    const seen = new Set(load(SEEN_KEY, []));

    const practiced = bank.filter(
      q => seen.has(questionKey(q))
    ).length;

    el("status").textContent =
      `⭐ ${completed.length} / 5　` +
      `💎 ${completed.length * 10}　` +
      `📚 已練習 ${practiced} / ${bank.length} 題`;

    el("map").replaceChildren();

    levels.forEach((l, i) => {
      const n = i + 1;
      const unlocked = isUnlocked(n);

      const card = document.createElement("div");

      card.className =
        "level" + (unlocked ? "" : " locked");

      card.innerHTML = `
        <div class="emoji">${l.icon}</div>
        <h2>第 ${n} 關｜${l.name}</h2>
        <p>共用題庫 ${bank.length} 題</p>
        <p>每關 ${QUESTION_COUNT} 題</p>
      `;

      const b = document.createElement("button");

      b.disabled = !unlocked;

      if (bank.length < QUESTION_COUNT) {
        b.textContent =
          `題庫不足（${bank.length}/5）`;
      } else if (completed.includes(n)) {
        b.textContent = "⭐ 再次挑戰";
      } else if (unlocked) {
        b.textContent = "開始冒險";
      } else {
        b.textContent = "🔒 尚未解鎖";
      }

      b.onclick = () => start(n);

      card.appendChild(b);
      el("map").appendChild(card);
    });
  };

  /* =========================
     START GAME
  ========================= */

  start = function (n) {

    if (n === 0) {
      originalStart(0);
      return;
    }

    syncAdventure();

    if (n < 1 || n > 5) return;

    if (bank.length < QUESTION_COUNT) {
      alert("共用題庫至少需要五道題目。");
      return;
    }

    if (!isUnlocked(n)) {
      alert("請先完成前一關！");
      return;
    }

    const seen = new Set(load(SEEN_KEY, []));

    const fresh = shuffle(
      bank.filter(q => !seen.has(questionKey(q)))
    );

    const practiced = shuffle(
      bank.filter(q => seen.has(questionKey(q)))
    );

    queue = [...fresh, ...practiced]
      .slice(0, QUESTION_COUNT);

    active = n;
    pos = 0;
    score = 0;

    el("home").classList.add("hidden");
    el("admin").classList.add("hidden");
    el("game").classList.remove("hidden");

    el("levelTitle").textContent =
      `第 ${n} 關｜${levels[n - 1].name}`;

    renderQuestion();
  };

  /* =========================
     QUESTION TRACKING
  ========================= */

  renderQuestion = function () {

    originalRender();

    if (active === 0) return;

    const q = queue[pos];

    el("answers")
      .querySelectorAll("button")
      .forEach(button => {

        button.addEventListener("click", () => {

          if (!answered) return;

          const seen = new Set(
            load(SEEN_KEY, [])
          );

          seen.add(questionKey(q));

          localStorage.setItem(
            SEEN_KEY,
            JSON.stringify([...seen])
          );

        }, { once: true });

      });
  };

  /* =========================
     COMPLETE LEVEL
  ========================= */

  nextQuestion = function () {

    if (!answered) return;

    pos++;

    if (pos < queue.length) {
      renderQuestion();
      return;
    }

    const passed =
      score / queue.length >= PASS_RATE;

    if (active === 0) {
      persist();

      alert(
        `複習完成！答對 ${score}/${queue.length} 題。`
      );

      showHome();
      return;
    }

    if (passed) {

      const firstClear =
        !completed.includes(active);

      if (firstClear) {
        completed.push(active);
      }

      persist();

      let message =
        `🎉 挑戰成功！答對 ${score}/5 題！`;

      if (firstClear) {
        message +=
          "\n獲得 ⭐ 1 顆星星及 💎 10 顆鑽石！";
      }

      if (active < 5) {
        message += "\n下一關已解鎖！";
      } else {
        message += "\n🏆 恭喜完成全部五關！";
      }

      alert(message);

    } else {

      persist();

      alert(
        `答對 ${score}/5 題。\n` +
        "答對四題即可過關，再挑戰一次吧！"
      );
    }

    showHome();
  };

  /* =========================
     EXCEL IMPORT
  ========================= */

  const fileInput = el("file");

  fileInput.accept = ".xlsx,.json";

  const hint = document.createElement("p");

  hint.textContent =
    "請匯入 Excel 題庫總表。" +
    "五個關卡共用所有啟用題目，" +
    "不再依 Excel 關卡欄位限制出題。";

  fileInput.before(hint);

  let importReady = true;

  fileInput.onchange = async e => {

    const file = e.target.files[0];

    if (!file) return;

    importReady = false;

    el("adminMessage").textContent = "讀取中…";

    try {

      if (/\.json$/i.test(file.name)) {

        el("editor").value = await file.text();

      } else {

        if (!window.XLSX) {
          throw Error(
            "Excel 元件未載入，請重新整理網站。"
          );
        }

        const wb = XLSX.read(
          await file.arrayBuffer(),
          { type: "array" }
        );

        const sheet = wb.Sheets["題庫總表"];

        if (!sheet) {
          throw Error("找不到「題庫總表」工作表");
        }

        const rows = XLSX.utils.sheet_to_json(
          sheet,
          { header: 1, defval: "" }
        );

        const headers = (rows.shift() || [])
          .map(v => String(v).replace(/\s/g, ""));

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
            throw Error("缺少欄位：" + h);
          }
        }

        const result = [];
        const ids = new Set();
        const questions = new Set();

        rows.forEach((r, i) => {

          const get = h =>
            String(
              r[headers.indexOf(h)] ?? ""
            ).trim();

          if (!r.some(v => String(v).trim())) {
            return;
          }

          const enabled = get("啟用狀態");

          if (enabled === "否") return;

          if (enabled !== "是") {
            throw Error(
              `第 ${i + 2} 列啟用狀態須為是或否`
            );
          }

          const id = get("題目編號");

          const level = Number(get("關卡"));

          const question = get("題目");

          const options = ["A", "B", "C", "D"]
            .map(a => get("選項" + a));

          const answer = ["A", "B", "C", "D"]
            .indexOf(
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
            throw Error(
              `第 ${i + 2} 列資料不完整、重複或格式錯誤`
            );
          }

          ids.add(id);
          questions.add(question);

          result.push({
            id,
            level,
            question,
            options,
            answer,
            explanation
          });

        });

        if (result.length < QUESTION_COUNT) {
          throw Error(
            "至少需要五道啟用題目。"
          );
        }

        el("editor").value =
          JSON.stringify(result, null, 2);

      }

      importReady = true;

      el("adminMessage").textContent =
        "讀取成功，請按儲存新題庫。";

    } catch (err) {

      el("adminMessage").textContent =
        "匯入失敗：" + err.message;

    }
  };

  saveBank = function () {

    if (!importReady) {
      el("adminMessage").textContent =
        "請先成功讀取檔案。";
      return;
    }

    originalSaveBank();
    syncAdventure();
  };

  openAdmin = function () {

    originalOpenAdmin();

    importReady = true;
    fileInput.value = "";

    el("adminMessage").textContent = "";
  };

  /* =========================
     VERSION LABEL
  ========================= */

  const versionLabel =
    document.createElement("div");

  versionLabel.textContent =
    VERSION + "｜五關共用題庫";

  versionLabel.style.cssText =
    "font-size:12px;" +
    "color:#b7cba8;" +
    "margin-top:12px;";

  document.querySelector("header")
    .appendChild(versionLabel);

  syncAdventure();
  showHome();

  console.log(
    "Adventure " + VERSION + " loaded"
  );

})();
