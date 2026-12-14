/* Load after the original game script. */
const oldShowHome = showHome;
const oldStart = start;
const availableLevels = () => [...new Set(bank.map(q=>q.level))].sort((a,b)=>a-b);
showHome = function(){
 oldShowHome();
 const available=availableLevels();
 el('status').textContent=`⭐ ${completed.filter(n=>available.includes(n)).length} / ${available.length}　💎 ${completed.filter(n=>available.includes(n)).length*10}`;
 [...el('map').children].forEach((card,i)=>{
  const n=i+1, count=bank.filter(q=>q.level===n).length;
  const prev=available[available.indexOf(n)-1];
  const unlocked=count>=5 && (!prev || completed.includes(prev) || completed.includes(n));
  card.classList.toggle('locked',!unlocked);
  const b=card.querySelector('button'); b.disabled=!unlocked;
  b.textContent=count<5?`題庫不足（${count}/5）`:!unlocked?'🔒 尚未解鎖':completed.includes(n)?'⭐ 再次挑戰':'開始冒險';
  card.querySelector('p').textContent=levels[i].type+`｜題庫 ${count} 題`;
 });
};
start=function(n){
 if(n===0){oldStart(0);return;}
 const available=availableLevels(), prev=available[available.indexOf(n)-1];
 if(prev && !completed.includes(prev) && !completed.includes(n))return;
 const pool=bank.filter(q=>q.level===n);
 if(pool.length<5){alert('此關至少需要五道啟用題目。');return;}
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 active=n;queue=pool.slice(0,5);pos=0;score=0;
 el('home').classList.add('hidden');el('game').classList.remove('hidden');el('levelTitle').textContent=levels[n-1].name;renderQuestion();
};
const fileInput=el('file');fileInput.accept='.xlsx,.json';
const hint=document.createElement('p');hint.textContent='Excel：題庫總表；啟用狀態填「是」。每關至少五題。選擇檔案後再按儲存新題庫。';fileInput.before(hint);
let importReady=true;
fileInput.onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 importReady=false;el('adminMessage').textContent='讀取中…';
 try{
  if(/\.json$/i.test(file.name)){el('editor').value=await file.text();}
  else{
   if(!window.XLSX)throw Error('Excel 讀取元件未載入，請確認網路後重新整理。');
   const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});
   const sheet=wb.Sheets['題庫總表'];if(!sheet)throw Error('找不到「題庫總表」工作表');
   const rows=XLSX.utils.sheet_to_json(sheet,{header:1,defval:''});
   const headers=(rows.shift()||[]).map(v=>String(v).replace(/\s/g,''));
   const required=['題目編號','關卡','題目','選項A','選項B','選項C','選項D','正確答案','答案解析','啟用狀態'];
   for(const h of required)if(!headers.includes(h))throw Error('缺少欄位：'+h);
   const result=[],ids=new Set(),questions=new Set();
   rows.forEach((r,i)=>{
    const get=h=>String(r[headers.indexOf(h)]??'').trim();
    if(!r.some(v=>String(v).trim()))return;
    const enabled=get('啟用狀態');if(enabled==='否')return;if(enabled!=='是')throw Error(`第 ${i+2} 列啟用狀態須為是或否`);
    const id=get('題目編號'),level=Number(get('關卡')),question=get('題目'),options=['A','B','C','D'].map(a=>get('選項'+a)),answer=['A','B','C','D'].indexOf(get('正確答案').toUpperCase()),explanation=get('答案解析');
    if(!id||ids.has(id)||!Number.isInteger(level)||level<1||level>5||!question||questions.has(question)||options.some(o=>!o)||new Set(options).size!==4||answer<0||!explanation)throw Error(`第 ${i+2} 列資料不完整、重複或格式錯誤`);
    ids.add(id);questions.add(question);result.push({id,level,question,options,answer,explanation});
   });
   if(!result.length)throw Error('沒有啟用題目，請將 Excel 啟用狀態改為「是」');
   el('editor').value=JSON.stringify(result,null,2);
  }
  importReady=true;el('adminMessage').textContent='讀取成功，請按儲存新題庫。';
 }catch(err){el('adminMessage').textContent='匯入失敗：'+err.message;}
};
const oldSaveBank=saveBank;
saveBank=function(){if(!importReady){el('adminMessage').textContent='請先成功讀取檔案。';return;}oldSaveBank();};
const oldOpenAdmin=openAdmin;
openAdmin=function(){oldOpenAdmin();importReady=true;fileInput.value='';el('adminMessage').textContent='';};
showHome();

/* V4 - Shared Question Bank Adventure */

const V4_KEY = "adventureV4";
const BANK_KEY = "adventureBankV4";
const SEEN_KEY = "adventureSeenV4";

function bankSignature() {
  return JSON.stringify(bank);
}

// Reset old level-based progress once,
// or whenever the question bank changes.
function syncAdventure() {
  const signature = bankSignature();

  if (
    localStorage.getItem(V4_KEY) !== "1" ||
    localStorage.getItem(BANK_KEY) !== signature
  ) {
    completed = [];
    localStorage.setItem(SEEN_KEY, "[]");
    localStorage.setItem(V4_KEY, "1");
    localStorage.setItem(BANK_KEY, signature);
    persist();
  }
}

function questionKey(q) {
  return q.id || q.question;
}

function shuffleQuestions(items) {
  const result = [...items];

  for(let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

showHome = function() {
  syncAdventure();

  el("home").classList.remove("hidden");
  el("game").classList.add("hidden");
  el("admin").classList.add("hidden");

  const seen = load(SEEN_KEY, []);
  const practiced = bank.filter(
    q => seen.includes(questionKey(q))
  ).length;

  el("status").textContent =
    `⭐ ${completed.length} / 5　` +
    `💎 ${completed.length * 10}　` +
    `📚 已練習 ${practiced} / ${bank.length} 題`;

  el("map").replaceChildren();

  levels.forEach((l, i) => {
    const n = i + 1;

    const unlocked =
      bank.length >= 5 &&
      (i === 0 || completed.includes(i) ||
       completed.includes(n));

    const card = document.createElement("div");

    card.className =
      "level" + (unlocked ? "" : " locked");

    card.innerHTML =
      `<div class="emoji">${l.icon}</div>
       <h2>第 ${n} 關｜${l.name}</h2>
       <p>共用題庫 ${bank.length} 題｜每關 5 題</p>`;

    const b = document.createElement("button");

    b.textContent =
      bank.length < 5
        ? `題庫不足（${bank.length}/5）`
        : completed.includes(n)
        ? "⭐ 再次挑戰"
        : unlocked
        ? "開始冒險"
        : "🔒 尚未解鎖";

    b.disabled = !unlocked;
    b.onclick = () => start(n);

    card.appendChild(b);
    el("map").appendChild(card);
  });
};

start = function(n) {
  if(n === 0) {
    oldStart(0);
    return;
  }

  syncAdventure();

  if(n < 1 || n > 5) return;

  if(n > 1 &&
     !completed.includes(n - 1) &&
     !completed.includes(n)) {
    alert("請先完成前一個關卡！");
    return;
  }

  if(bank.length < 5) {
    alert("題庫至少需要五道題目。");
    return;
  }

  const seen = new Set(load(SEEN_KEY, []));

  const fresh = shuffleQuestions(
    bank.filter(q => !seen.has(questionKey(q)))
  );

  const practiced = shuffleQuestions(
    bank.filter(q => seen.has(questionKey(q)))
  );

  queue = [...fresh, ...practiced].slice(0, 5);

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

const v4RenderQuestion = renderQuestion;

renderQuestion = function() {
  v4RenderQuestion();

  if(active === 0) return;

  const q = queue[pos];

  el("answers").querySelectorAll("button")
    .forEach(button => {
      button.addEventListener("click", () => {
        if(!answered) return;

        const seen = new Set(load(SEEN_KEY, []));
        seen.add(questionKey(q));

        localStorage.setItem(
          SEEN_KEY,
          JSON.stringify([...seen])
        );
      }, {once: true});
    });
};

nextQuestion = function() {
  if(!answered) return;

  pos++;

  if(pos < queue.length) {
    renderQuestion();
    return;
  }

  const passed = score / queue.length >= 0.8;

  if(active === 0) {
    persist();
    alert(`複習完成！答對 ${score}/${queue.length} 題。`);
    showHome();
    return;
  }

  if(passed) {
    const firstClear = !completed.includes(active);

    if(firstClear) {
      completed.push(active);
    }

    persist();

    let message =
      `🎉 挑戰成功！答對 ${score}/5 題！`;

    if(firstClear) {
      message += "\n獲得 ⭐ 1 顆星星及 💎 10 顆鑽石！";
    }

    if(active < 5) {
      message += "\n下一關已解鎖！";
    } else {
      message += "\n🏆 恭喜完成終極魔王挑戰！";
    }

    alert(message);

  } else {
    persist();
    alert(
      `答對 ${score}/5 題。\n` +
      "需要答對四題才能過關，再挑戰一次吧！"
    );
  }

  showHome();
};

syncAdventure();
showHome();
