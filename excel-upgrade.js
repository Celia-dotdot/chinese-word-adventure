
const oldShowHome = showHome;
const oldStart = start;

const availableLevels = () =>
  [...new Set(bank.map(q => q.level))]
  .sort((a,b) => a-b);

showHome = function() {
  oldShowHome();
  const available = availableLevels();
  const done = completed.filter(n => available.includes(n));

  el("status").textContent =
    `⭐ ${done.length} / ${available.length}　💎 ${done.length * 10}`;

  [...el("map").children].forEach((card,i) => {
    const n = i+1;
    const count = bank.filter(q => q.level === n).length;
    const prev = available[available.indexOf(n)-1];

    const unlocked = count >= 5 &&
      (!prev || completed.includes(prev) || completed.includes(n));

    card.classList.toggle("locked", !unlocked);

    const b = card.querySelector("button");
    b.disabled = !unlocked;

    b.textContent = count < 5
      ? `題庫不足（${count}/5）`
      : !unlocked
      ? "🔒 尚未解鎖"
      : completed.includes(n)
      ? "⭐ 再次挑戰"
      : "開始冒險";

    card.querySelector("p").textContent =
      levels[i].type + `｜題庫 ${count} 題`;
  });
};

start = function(n) {
  if(n === 0) {
    oldStart(0);
    return;
  }

  const available = availableLevels();
  const prev = available[available.indexOf(n)-1];

  if(prev && !completed.includes(prev) &&
    !completed.includes(n)) return;

  const pool = bank.filter(q => q.level === n);

  if(pool.length < 5) {
    alert("此關至少需要五道啟用題目。");
    return;
  }

  for(let i=pool.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [pool[i],pool[j]] = [pool[j],pool[i]];
  }

  active = n;
  queue = pool.slice(0,5);
  pos = 0;
  score = 0;

  el("home").classList.add("hidden");
  el("game").classList.remove("hidden");
  el("levelTitle").textContent = levels[n-1].name;

  renderQuestion();
};

const fileInput = el("file");
fileInput.accept = ".xlsx,.json";

const hint = document.createElement("p");

hint.textContent =
  "Excel：題庫總表；啟用狀態填「是」。每關至少五題。選擇檔案後再按儲存新題庫。";

fileInput.before(hint);

let importReady = true;

fileInput.onchange = async e => {
  const file = e.target.files[0];
  if(!file) return;

  importReady = false;
  el("adminMessage").textContent = "讀取中…";

  try {
    if(/\.json$/i.test(file.name)) {
      el("editor").value = await file.text();
    } else {
      if(!window.XLSX) {
        throw Error("Excel 讀取元件未載入，請確認網路後重新整理。");
      }

      const wb = XLSX.read(
        await file.arrayBuffer(),
        {type:"array"}
      );

      const sheet = wb.Sheets["題庫總表"];

      if(!sheet) {
        throw Error("找不到「題庫總表」工作表");
      }

      const rows = XLSX.utils.sheet_to_json(
        sheet,
        {header:1, defval:""}
      );

      const headers = (rows.shift() || [])
        .map(v => String(v).replace(/\s/g,""));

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

      for(const h of required) {
        if(!headers.includes(h)) {
          throw Error("缺少欄位：" + h);
        }
      }

      const result = [];
      const ids = new Set();
      const questions = new Set();

      rows.forEach((r,i) => {
        const get = h =>
          String(r[headers.indexOf(h)] ?? "").trim();

        if(!r.some(v => String(v).trim())) return;

        const enabled = get("啟用狀態");

        if(enabled === "否") return;

        if(enabled !== "是") {
          throw Error(
            `第 ${i+2} 列啟用狀態須為是或否`
          );
        }

        const id = get("題目編號");
        const level = Number(get("關卡"));
        const question = get("題目");

        const options = ["A","B","C","D"]
          .map(a => get("選項"+a));

        const answer = ["A","B","C","D"]
          .indexOf(get("正確答案").toUpperCase());

        const explanation = get("答案解析");

        if(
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
            `第 ${i+2} 列資料不完整、重複或格式錯誤`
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

      if(!result.length) {
        throw Error(
          "沒有啟用題目，請將 Excel 啟用狀態改為「是」"
        );
      }

      el("editor").value =
        JSON.stringify(result,null,2);
    }

    importReady = true;

    el("adminMessage").textContent =
      "讀取成功，請按儲存新題庫。";

  } catch(err) {
    el("adminMessage").textContent =
      "匯入失敗：" + err.message;
  }
};

const oldSaveBank = saveBank;

saveBank = function() {
  if(!importReady) {
    el("adminMessage").textContent =
      "請先成功讀取檔案。";
    return;
  }

  oldSaveBank();
};

const oldOpenAdmin = openAdmin;

openAdmin = function() {
  oldOpenAdmin();
  importReady = true;
  fileInput.value = "";
  el("adminMessage").textContent = "";
};

showHome();
