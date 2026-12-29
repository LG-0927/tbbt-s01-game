(() => {
  const SEASON = window.TBBT_SEASON_DATA;
  const CURATED = window.TBBT_CURATED;
  const AUDIO = window.TBBT_AUDIO;

  const STORAGE_KEY = "tbbt_s01_season_v2";
  const LEGACY_V1_KEY = "tbbt_s01e01_game_v1";

  // 索引全季 17 集 & 全部 257 条黄色高频词条
  const epMap = new Map();
  const itemMap = new Map();
  const allItems = [];
  for (const ep of SEASON.episodes) {
    epMap.set(ep.code, ep);
    for (const it of ep.items) {
      itemMap.set(it.uid, it);
      allItems.push(it);
    }
  }

  const defaultState = {
    version: 3,
    currentEp: "S01E01",
    xp: 0,
    bestCombo: 0,
    completedRounds: 0,
    studyDays: [],
    mastery: {},
    starred: [],
    mistakeRecords: {},
    prefs: { slow: false, sfx: true }
  };

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function sanitizeYellowOnly(st) {
    // 仅保留 257 条黄色高频词条对应的进度、收藏和错题，自动清理非高亮旧记录
    const cleanMastery = {};
    for (const [uid, val] of Object.entries(st.mastery || {})) {
      if (itemMap.has(uid)) cleanMastery[uid] = val;
    }
    st.mastery = cleanMastery;
    st.starred = (st.starred || []).filter(uid => itemMap.has(uid));

    const cleanMistakes = {};
    for (const [k, rec] of Object.entries(st.mistakeRecords || {})) {
      if (rec && rec.itemUid && itemMap.has(rec.itemUid) && rec.type !== "radar") {
        cleanMistakes[k] = rec;
      }
    }
    st.mistakeRecords = cleanMistakes;
    if (!epMap.has(st.currentEp)) st.currentEp = "S01E01";
    return st;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return sanitizeYellowOnly({
          ...structuredClone(defaultState),
          ...parsed,
          prefs: { ...defaultState.prefs, ...(parsed.prefs || {}) },
          mastery: parsed.mastery || {},
          mistakeRecords: parsed.mistakeRecords || {},
          starred: Array.isArray(parsed.starred) ? parsed.starred : [],
          studyDays: Array.isArray(parsed.studyDays) ? parsed.studyDays : []
        });
      }
      const oldRaw = localStorage.getItem(LEGACY_V1_KEY);
      if (oldRaw) {
        const old = JSON.parse(oldRaw);
        const migrated = structuredClone(defaultState);
        migrated.xp = old.xp || 0;
        migrated.bestCombo = old.bestCombo || 0;
        migrated.completedRounds = old.completedRounds || 0;
        for (const [k, v] of Object.entries(old.mastery || {})) {
          migrated.mastery[`S01E01-${String(k).padStart(2, "0")}`] = v;
        }
        migrated.starred = (old.starred || []).map(k => `S01E01-${String(k).padStart(2, "0")}`);
        return sanitizeYellowOnly(migrated);
      }
    } catch {}
    return structuredClone(defaultState);
  }

  let state = loadState();
  AUDIO.setSlowMode(!!state.prefs.slow);
  AUDIO.setSfx(state.prefs.sfx !== false);

  function touchStudyDay() {
    const t = todayStr();
    if (!state.studyDays.includes(t)) state.studyDays.push(t);
  }

  function saveState() {
    touchStudyDay();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
    updateHUD();
  }

  // ==================== 工具函数 ====================
  const root = document.getElementById("appRoot");
  const toastEl = document.getElementById("toast");
  const epSelector = document.getElementById("epSelector");
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2300);
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function seededHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function formatTime(ts) {
    if (!ts) return "未记录";
    const d = new Date(ts);
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mi = String(d.getMinutes()).padStart(2, "0");
    return `${mm}-${dd} ${hh}:${mi}`;
  }

  function getCurrentEp() { return epMap.get(state.currentEp) || SEASON.episodes[0]; }
  function getMastery(uid) { return state.mastery[uid] || 0; }
  function getRank() {
    let r = CURATED.ranks[0];
    for (const cand of CURATED.ranks) if (state.xp >= cand.minXp) r = cand;
    return r;
  }
  function getSeasonMasteredCount() { return allItems.filter(it => getMastery(it.uid) >= 2).length; }
  function getEpMasteredCount(ep) { return ep.items.filter(it => getMastery(it.uid) >= 2).length; }
  function getAllMistakeList() { return Object.values(state.mistakeRecords || {}); }
  function getActiveMistakesCount(epCode = null) {
    return getAllMistakeList().filter(m => m.status === "active" && (!epCode || m.epCode === epCode)).length;
  }

  // ==================== 错题记录与挑战计数核心 ====================
  function recordMistakeOrResult({ key, type, epCode, itemUid, prompt, answer, isCorrect, isRetryMode = false, xpGain = 15 }) {
    const it = itemUid ? itemMap.get(itemUid) : null;
    const now = Date.now();
    const existing = state.mistakeRecords[key];

    if (isCorrect) {
      state.xp += xpGain;
      if (itemUid) state.mastery[itemUid] = Math.min(3, (state.mastery[itemUid] || 0) + 1);
      if (existing) {
        if (isRetryMode) {
          existing.retryAttempts = (existing.retryAttempts || 0) + 1;
          existing.retrySuccessCount = (existing.retrySuccessCount || 0) + 1;
        }
        existing.status = "conquered";
        existing.lastTriedAt = now;
        existing.lastResult = "correct";
        existing.history = [...(existing.history || []), "correct"].slice(-8);
      }
    } else {
      if (existing) {
        existing.wrongCount = (existing.wrongCount || 1) + 1;
        if (isRetryMode) existing.retryAttempts = (existing.retryAttempts || 0) + 1;
        existing.status = "active";
        existing.lastWrongAt = now;
        existing.lastTriedAt = now;
        existing.lastResult = "wrong";
        existing.prompt = prompt || existing.prompt;
        existing.answer = answer || existing.answer;
        existing.history = [...(existing.history || []), "wrong"].slice(-8);
      } else {
        state.mistakeRecords[key] = {
          key,
          type,
          epCode: epCode || (it ? it.epCode : state.currentEp),
          itemUid: itemUid || "",
          phrase: it ? it.phrase : "",
          meaning: it ? it.meaning : "",
          prompt: prompt || (it ? `${it.phrase}（${it.meaning}）` : ""),
          answer: answer || (it ? it.phrase : ""),
          wrongCount: 1,
          retryAttempts: isRetryMode ? 1 : 0,
          retrySuccessCount: 0,
          status: "active",
          lastWrongAt: now,
          lastTriedAt: now,
          lastResult: "wrong",
          history: ["wrong"]
        };
      }
    }
    saveState();
    return state.mistakeRecords[key] || null;
  }

  // ==================== 智能题库生成（纯 257 条黄色高频） ====================
  const IRREG = {
    be: ["am", "is", "are", "was", "were", "been", "being"],
    have: ["has", "had", "having"],
    get: ["gets", "got", "gotten", "getting"],
    take: ["takes", "took", "taken", "taking"],
    make: ["makes", "made", "making"],
    give: ["gives", "gave", "given", "giving"],
    go: ["goes", "went", "gone", "going"],
    break: ["breaks", "broke", "broken", "breaking"],
    keep: ["keeps", "kept", "keeping"],
    mean: ["means", "meant", "meaning"],
    blow: ["blows", "blew", "blown", "blowing"],
    put: ["puts", "putting"],
    let: ["lets", "letting"],
    set: ["sets", "setting"],
    run: ["runs", "ran", "running"],
    come: ["comes", "came", "coming"],
    bring: ["brings", "brought", "bringing"],
    find: ["finds", "found", "finding"],
    feel: ["feels", "felt", "feeling"],
    hold: ["holds", "held", "holding"],
    hang: ["hangs", "hung", "hanging"],
    wind: ["winds", "wound", "winding"],
    hit: ["hits", "hitting"],
    cut: ["cuts", "cutting"],
    fall: ["falls", "fell", "fallen", "falling"],
    lose: ["loses", "lost", "losing"],
    leave: ["leaves", "left", "leaving"],
    pay: ["pays", "paid", "paying"],
    say: ["says", "said", "saying"],
    see: ["sees", "saw", "seen", "seeing"],
    tell: ["tells", "told", "telling"],
    think: ["thinks", "thought", "thinking"],
    throw: ["throws", "threw", "thrown", "throwing"],
    hear: ["hears", "heard", "hearing"],
    speak: ["speaks", "spoke", "spoken", "speaking"],
    stand: ["stands", "stood", "standing"],
    win: ["wins", "won", "winning"],
    catch: ["catches", "caught", "catching"],
    draw: ["draws", "drew", "drawn", "drawing"],
    drive: ["drives", "drove", "driven", "driving"],
    eat: ["eats", "ate", "eaten", "eating"],
    grow: ["grows", "grew", "grown", "growing"],
    know: ["knows", "knew", "known", "knowing"],
    meet: ["meets", "met", "meeting"],
    read: ["reads", "reading"],
    ride: ["rides", "rode", "ridden", "riding"],
    sell: ["sells", "sold", "selling"],
    send: ["sends", "sent", "sending"],
    show: ["shows", "showed", "shown", "showing"],
    sit: ["sits", "sat", "sitting"],
    sleep: ["sleeps", "slept", "sleeping"],
    spend: ["spends", "spent", "spending"],
    stick: ["sticks", "stuck", "sticking"],
    wear: ["wears", "wore", "worn", "wearing"],
    write: ["writes", "wrote", "written", "writing"]
  };

  function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  function wordPattern(w) {
    const low = w.toLowerCase();
    if (low === "someone" || low === "someone’s" || low === "someone's") {
      return "(?:me|you|him|her|us|them|my\\s+\\w+|your\\s+\\w+|his\\s+\\w+|her\\s+\\w+|our\\s+\\w+|their\\s+\\w+|the\\s+\\w+|\\w+['’]s|\\w+)";
    }
    if (low === "something") {
      return "(?:it|this|that|these|those|them|the\\s+\\w+(?:\\s+\\w+)?|my\\s+\\w+|your\\s+\\w+|\\w+)";
    }
    if (low === "your" || low === "my" || low === "his" || low === "her") return "(?:my|your|his|her|our|their)";
    if (low === "him" || low === "her") return "(?:me|you|him|her|us|them)";
    if (IRREG[low]) return `(?:${[low, ...IRREG[low]].map(escapeRegex).join("|")})`;
    if (low.length >= 3 && /^[a-z]+$/.test(low)) {
      const stem = low.endsWith("e") ? low.slice(0, -1) : low;
      return `(?:${escapeRegex(low)}(?:s|es|ed|d|ing)?|${escapeRegex(stem)}(?:ed|ing|ies|ied))`;
    }
    return escapeRegex(w);
  }

  function tryMakeCloze(item) {
    const ex = item.example || "";
    const phraseClean = item.phrase.replace(/…|\.\.\.|[.!?]+$/g, "").trim();
    const words = phraseClean.split(/\s+/).filter(Boolean);
    if (!ex || words.length === 0 || words.length > 6) return null;
    if (phraseClean.length >= ex.length * 0.72) return null;
    const patternStr = words.map(wordPattern).join("\\s+");
    try {
      const re = new RegExp(`\\b${patternStr}\\b`, "i");
      const m = ex.match(re);
      if (m && m[0].length < ex.length * 0.78 && m[0].length >= 3) {
        return { blanked: ex.slice(0, m.index) + "______" + ex.slice(m.index + m[0].length), answer: m[0] };
      }
    } catch {}
    return null;
  }

  function inferSpeaker(item) {
    const n = item.note || "";
    if (/Sheldon/i.test(n)) return "sheldon";
    if (/Penny/i.test(n)) return "penny";
    if (/Howard/i.test(n)) return "howard";
    if (/Raj/i.test(n)) return "raj";
    if (/Leonard/i.test(n)) return "leonard";
    if (/前台/.test(n)) return "receptionist";
    const keys = ["leonard", "penny", "sheldon", "howard", "raj"];
    return keys[seededHash(item.uid) % keys.length];
  }

  function buildStoryQuestionForItem(item) {
    const curated = CURATED.e01Story.find(q => q.itemUid === item.uid);
    if (curated) return curated;

    const ep = epMap.get(item.epCode);
    const others = ep.items.filter(x => x.uid !== item.uid);
    const pickedOthers = [...others].sort((a, b) => seededHash(a.uid + item.uid) - seededHash(b.uid + item.uid)).slice(0, 3);
    const cloze = tryMakeCloze(item);
    const speaker = inferSpeaker(item);
    const sc = ep.scenes.find(s => s.id === item.scene) || ep.scenes[0];

    if (cloze) {
      return {
        key: `story:${item.epCode}:${String(item.id).padStart(2, "0")}`,
        epCode: item.epCode,
        scene: item.scene,
        itemUid: item.uid,
        speaker,
        setting: `${ep.code} · 场景${item.scene}（${sc.shortTitle}）· ${item.time}`,
        context: `${item.note} 请补全例句表达「${item.exampleCn}」：`,
        promptLine: cloze.blanked,
        options: [
          { text: cloze.answer, correct: true },
          ...pickedOthers.map(o => ({
            text: o.phrase.replace(/…|\.\.\.$/g, "").trim(),
            correct: false,
            why: `「${o.phrase}」意思是“${o.meaning}”，这里应填 ${cloze.answer}（${item.meaning}）。`
          }))
        ]
      };
    }

    return {
      key: `story:${item.epCode}:${String(item.id).padStart(2, "0")}`,
      epCode: item.epCode,
      scene: item.scene,
      itemUid: item.uid,
      speaker,
      setting: `${ep.code} · 场景${item.scene}（${sc.shortTitle}）· ${item.time}`,
      context: item.note,
      promptLine: `想地道表达「${item.meaning}」，该说哪一句？`,
      options: [
        { text: item.phrase, correct: true },
        ...pickedOthers.map(o => ({
          text: o.phrase,
          correct: false,
          why: `「${o.phrase}」意思是“${o.meaning}”，本题「${item.meaning}」应选 ${item.phrase}。`
        }))
      ]
    };
  }

  function getStoryPoolForEpisode(epCode, sceneId = 0) {
    const ep = epMap.get(epCode);
    if (!ep) return [];
    let items = ep.items;
    if (sceneId > 0) items = items.filter(it => it.scene === sceneId);
    return items.map(buildStoryQuestionForItem);
  }

  function chunkSentence(sentence) {
    const words = sentence.trim().split(/\s+/);
    if (words.length <= 4) return words;
    const chunks = [];
    let i = 0;
    const targetChunkSize = words.length > 9 ? 3 : 2;
    while (i < words.length) {
      const rem = words.length - i;
      if (rem <= 3 && chunks.length >= 2) {
        chunks.push(words.slice(i).join(" "));
        break;
      }
      let take = 1;
      while (take < targetChunkSize && i + take < words.length) {
        if (/[.!?,;:]$/.test(words[i + take - 1])) break;
        take++;
      }
      chunks.push(words.slice(i, i + take).join(" "));
      i += take;
    }
    return chunks;
  }

  function pickBuilderDistractor(ep, st) {
    const answerLow = st.answer.toLowerCase();
    if (/\bto\s+\w+ing\b/i.test(st.answer)) {
      const m = st.answer.match(/\bto\s+(\w+)ing\b/i);
      if (m && m[1].length >= 2) return m[1];
    }
    if (/\bwound up\b/i.test(st.answer)) return "winded up";
    if (/\bNo,\b/.test(st.answer)) return "Yes,";
    if (/\bit up\b/i.test(st.answer)) return "up it";
    if (/\bit out\b/i.test(st.answer)) return "out it";
    if (/\bask you a favor\b/i.test(st.answer)) return "do you a favor";
    if (/\bdelivered\b/i.test(st.answer)) return "deliver";

    const cand = ep.items.find(it => {
      const first = it.phrase.split(/\s+/).slice(0, 2).join(" ");
      return first.length >= 3 && !answerLow.includes(first.toLowerCase());
    });
    return cand ? cand.phrase.split(/\s+/).slice(0, 2).join(" ") : "actually";
  }

  function buildBuilderQuestion(ep, st) {
    const chunks = chunkSentence(st.answer);
    const dist = pickBuilderDistractor(ep, st);
    return {
      key: `builder:${ep.code}:st${st.num}`,
      epCode: ep.code,
      num: st.num,
      itemUid: st.itemUid,
      time: st.time,
      prompt: `【${ep.code} 口语自测 #${st.num}】${st.prompt}`,
      answer: st.answer,
      chunks,
      distractors: dist && !chunks.includes(dist) ? [dist] : [],
      tip: st.tip
    };
  }

  function getBuilderPoolForEpisode(epCode) {
    const ep = epMap.get(epCode);
    return ep ? ep.selfTests.map(st => buildBuilderQuestion(ep, st)) : [];
  }

  function buildListenQuestionForItem(item) {
    const ep = epMap.get(item.epCode);
    const pool = ep.items.length >= 4 ? ep.items : allItems;
    const others = pool.filter(x => x.uid !== item.uid);
    const pickedOthers = [...others].sort((a, b) => seededHash(a.uid + item.uid + "L") - seededHash(b.uid + item.uid + "L")).slice(0, 3);
    return {
      key: `listen:${item.epCode}:${String(item.id).padStart(2, "0")}`,
      epCode: item.epCode,
      itemUid: item.uid,
      phrase: item.phrase,
      example: item.example,
      meaning: item.meaning,
      options: [
        { text: item.meaning, correct: true },
        ...pickedOthers.map(o => ({
          text: o.meaning,
          correct: false,
          why: `那是「${o.phrase}」的意思，刚才读的是「${item.phrase}」（${item.meaning}）。`
        }))
      ]
    };
  }

  function reconstructMistakeQuestion(rec) {
    const it = itemMap.get(rec.itemUid);
    if (!it) return null;
    const ep = epMap.get(rec.epCode) || epMap.get(it.epCode);
    if (rec.type === "story") {
      return { kind: "story", rec, data: buildStoryQuestionForItem(it) };
    }
    if (rec.type === "builder") {
      const m = rec.key.match(/:st(\d+)$/);
      const stNum = m ? Number(m[1]) : 1;
      const st = ep.selfTests.find(x => x.num === stNum) || ep.selfTests.find(x => x.itemUid === it.uid);
      if (st) return { kind: "builder", rec, data: buildBuilderQuestion(ep, st) };
    }
    if (rec.type === "listen") {
      return { kind: "listen", rec, data: buildListenQuestionForItem(it), peeked: false };
    }
    // match 错题转 4 选 1 词义速测
    const others = ep.items.filter(x => x.uid !== it.uid);
    const picks = shuffle(others.length >= 3 ? others : allItems.filter(x => x.uid !== it.uid)).slice(0, 3);
    return {
      kind: "match_quiz",
      rec,
      data: {
        key: rec.key,
        epCode: it.epCode,
        itemUid: it.uid,
        phrase: it.phrase,
        meaning: it.meaning,
        options: shuffle([
          { text: it.meaning, correct: true },
          ...picks.map(o => ({ text: o.meaning, correct: false, why: `那是「${o.phrase}」的意思，${it.phrase} 意思是“${it.meaning}”。` }))
        ])
      }
    };
  }

  // ==================== 纸屑特效 ====================
  const canvas = document.getElementById("confettiCanvas");
  const ctx2d = canvas.getContext("2d");
  let particles = [];
  let animId = null;

  function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function fireConfetti(count = 40) {
    const colors = ["#E84A3C", "#FFF19C", "#0D9488", "#2563EB", "#F59E0B", "#EC4899"];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: window.innerWidth * (0.2 + Math.random() * 0.6),
        y: window.innerHeight * 0.32,
        vx: (Math.random() - 0.5) * 11,
        vy: -Math.random() * 10 - 3,
        size: 6 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.25,
        life: 70 + Math.random() * 35
      });
    }
    if (!animId) tickConfetti();
  }

  function tickConfetti() {
    ctx2d.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter(p => p.life > 0);
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.28; p.rot += p.vrot; p.life -= 1;
      ctx2d.save(); ctx2d.translate(p.x, p.y); ctx2d.rotate(p.rot);
      ctx2d.fillStyle = p.color;
      ctx2d.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      ctx2d.restore();
    }
    animId = particles.length ? requestAnimationFrame(tickConfetti) : null;
  }

  // ==================== HUD & 选择器 ====================
  function populateEpSelector() {
    epSelector.innerHTML = SEASON.episodes.map(ep => {
      const done = getEpMasteredCount(ep);
      return `<option value="${ep.code}" ${ep.code === state.currentEp ? "selected" : ""}>${ep.code} (${done}/${ep.items.length})</option>`;
    }).join("");
  }

  function updateHUD() {
    const rank = getRank();
    document.getElementById("rankIcon").textContent = rank.icon;
    document.getElementById("rankTitle").textContent = rank.title;
    document.getElementById("xpValue").textContent = `${state.xp} XP`;
    document.getElementById("masteryCount").textContent = `${getSeasonMasteredCount()} / ${SEASON.totalItems}`;

    const activeM = getActiveMistakesCount();
    const badge = document.getElementById("navMistakeBadge");
    badge.textContent = activeM;
    badge.classList.toggle("zero", activeM === 0);

    const btnSlow = document.getElementById("btnSlowSpeech");
    btnSlow.classList.toggle("active", AUDIO.isSlowMode());
    btnSlow.querySelector("span").textContent = AUDIO.isSlowMode() ? "0.7x 慢速" : "正常";

    const btnSfx = document.getElementById("btnToggleSfx");
    btnSfx.innerHTML = AUDIO.isSfx() ? "🔊 <span>音效</span>" : "🔇 <span>静音</span>";

    populateEpSelector();
  }

  // ==================== 视图状态 ====================
  let currentView = "home";
  let storyState = null;
  let matchState = null;
  let builderState = null;
  let listenState = null;
  let mistakeFilter = { status: "all", ep: "all", type: "all", sort: "wrongDesc" };
  let arenaState = null;
  let codexFilter = { ep: "current", tab: "all", scene: 0, query: "", maskMode: "none" };

  function selectEpisode(epCode, keepView = false) {
    if (!epMap.has(epCode)) return;
    state.currentEp = epCode;
    saveState();
    storyState = null;
    matchState = null;
    builderState = null;
    listenState = null;
    codexFilter.scene = 0;
    if (keepView) {
      if (currentView === "story") initStory(0);
      else if (currentView === "match") initMatch(0, "episode");
      else if (currentView === "builder") initBuilder();
      else if (currentView === "listen") initListen("episode");
    }
  }

  function setView(view, opts = {}) {
    if (opts.ep) selectEpisode(opts.ep, false);
    currentView = view;
    if (view !== "mistakes") arenaState = null;
    document.querySelectorAll(".nav-tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.view === view);
    });
    if (view === "story") initStory(opts.scene || 0);
    else if (view === "match") initMatch(opts.scene || 0, opts.mode || (opts.scene ? "scene" : "episode"));
    else if (view === "builder") initBuilder();
    else if (view === "listen") initListen(opts.scope || "episode");
    else if (view === "mistakes" && opts.startArenaKeys) startMistakeArena(opts.startArenaKeys);
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ==================== 1. 全季 17 集大厅 (HOME) ====================
  function renderHome() {
    const curEp = getCurrentEp();
    const seasonDone = getSeasonMasteredCount();
    const pct = Math.round((seasonDone / SEASON.totalItems) * 100);
    const activeMistakes = getActiveMistakesCount();
    const totalMistakes = getAllMistakeList().length;
    const totalRetries = getAllMistakeList().reduce((sum, m) => sum + (m.retryAttempts || 0), 0);
    const rank = getRank();
    const nextRank = CURATED.ranks.find(r => r.minXp > state.xp);

    const epCardsHtml = SEASON.episodes.map(ep => {
      const done = getEpMasteredCount(ep);
      const epPct = Math.round((done / ep.items.length) * 100);
      const epActiveM = getActiveMistakesCount(ep.code);
      const isCur = ep.code === state.currentEp;
      return `
        <article class="episode-card ${isCur ? "current" : ""}">
          <div class="ep-card-top">
            <span class="ep-code-pill">${ep.code} · 第${ep.ep}集</span>
            <div style="display:flex;gap:4px;align-items:center">
              ${epActiveM > 0 ? `<span class="badge badge-caution">🔥 ${epActiveM} 错题</span>` : ""}
              ${done === ep.items.length ? `<span class="badge badge-ok">✅ 通关</span>` : `<span class="badge badge-daily">🌟 ${done}/${ep.items.length}</span>`}
            </div>
          </div>
          <div class="ep-card-title">${esc(ep.scenes.map(s => s.shortTitle).slice(0, 2).join(" · "))}</div>
          <div class="ep-card-sub">🌟 ${ep.items.length} 条黄色高频 · 🧩 ${ep.selfTests.length} 道官方自测</div>
          <div class="scene-bar"><div class="scene-bar-fill" style="width:${epPct}%"></div></div>
          <div class="ep-card-actions">
            <button class="btn btn-yellow" data-ep-go="story" data-ep="${ep.code}">🎬 闯关</button>
            <button class="btn btn-teal" data-ep-go="match" data-ep="${ep.code}">⚡ 消消乐</button>
            <button class="btn" data-ep-go="builder" data-ep="${ep.code}">🧩 拼句</button>
            <button class="btn" data-ep-go="listen" data-ep="${ep.code}">🎧 听音</button>
          </div>
        </article>
      `;
    }).join("");

    const sceneCards = curEp.scenes.map(sc => {
      const scItems = curEp.items.filter(it => it.scene === sc.id);
      const scDone = scItems.filter(it => getMastery(it.uid) >= 2).length;
      const scPct = Math.round((scDone / scItems.length) * 100);
      return `
        <div class="scene-card">
          <div class="scene-head">
            <div class="scene-emoji" style="background:${sc.color}22">${sc.icon}</div>
            <div>
              <h4>场景 ${sc.id} · ${esc(sc.title)}</h4>
              <div class="scene-sub">🌟 ${scItems.length} 条黄色高频表达</div>
            </div>
          </div>
          <div class="scene-bar"><div class="scene-bar-fill" style="width:${scPct}%"></div></div>
          <div style="font-size:0.78rem;color:var(--ink-muted)">掌握进度：<b>${scDone}/${scItems.length}</b></div>
          <div class="scene-actions">
            <button class="btn btn-yellow" data-action="go-story" data-scene="${sc.id}">🎬 闯关</button>
            <button class="btn btn-teal" data-action="go-match" data-scene="${sc.id}">⚡ 消消乐</button>
            <button class="btn" data-action="go-codex" data-scene="${sc.id}">📒 词条</button>
          </div>
        </div>
      `;
    }).join("");

    return `
      <section class="card hero-banner">
        <div>
          <div class="hero-eyebrow">🌟 纯净黄色高频版 · 第一季 17 集 · 共 257 条日常口语</div>
          <h2>只刷最值得开口的 257 条黄色高频，无痛拿下第一季！</h2>
          <p class="lead">
            已按你笔记的黄色高亮精准筛选出全部 <b>257 条日常高频表达</b> 与 <b>150 道口语自测</b>（剔除冷僻重话与俚语）。当前正在学习：<b>${curEp.code} 第 ${curEp.ep} 集（${curEp.items.length} 条）</b>。
          </p>
          <div class="hero-actions">
            <button class="btn btn-primary" data-jump="story">🚀 ${curEp.code} 情境闯关</button>
            <button class="btn btn-teal" data-jump="match">⚡ ${curEp.code} 消消乐</button>
            <button class="btn btn-yellow" data-jump="builder">🧩 ${curEp.code} 官方拼句</button>
            <button class="btn" data-jump="listen">🎧 ${curEp.code} 听音秒选</button>
            ${totalMistakes > 0 ? `<button class="btn btn-purple" data-jump="mistakes">🔁 错题挑战馆 (${activeMistakes} 待攻克)</button>` : ""}
          </div>
        </div>

        <div class="progress-board">
          <div class="progress-row">
            <span>${rank.icon} ${rank.title}</span>
            <span>高频进度 ${pct}% (${seasonDone}/${SEASON.totalItems})</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          <div style="font-size:0.77rem;color:var(--ink-muted);margin-bottom:10px">
            ${nextRank ? `距「${nextRank.icon} ${nextRank.title}」还差 <b>${nextRank.minXp - state.xp} XP</b>` : "🎉 已登顶第一季最高头衔！"}
          </div>
          <div class="mini-stats-grid">
            <div class="mini-stat"><span class="num">${state.studyDays.length || 1}</span><span class="lbl">📅 打卡天数</span></div>
            <div class="mini-stat"><span class="num">${activeMistakes}</span><span class="lbl">🔥 待攻克错题</span></div>
            <div class="mini-stat"><span class="num">${totalRetries}</span><span class="lbl">⚔️ 错题挑战次</span></div>
            <div class="mini-stat"><span class="num">${state.completedRounds}</span><span class="lbl">🏆 通关局数</span></div>
          </div>
        </div>
      </section>

      <div class="section-title">
        <h3>📺 第一季全 17 集 · 黄色高频选集大厅</h3>
        <span style="font-size:0.8rem;color:var(--ink-muted)">全季共 257 条日常高频表达，进度自动保存</span>
      </div>
      <section class="episode-grid">${epCardsHtml}</section>

      <div class="section-title">
        <h3>🗺️ 当前集（${curEp.code}）剧情场景</h3>
        <span style="font-size:0.8rem;color:var(--ink-muted)">${esc(curEp.intro || "")}</span>
      </div>
      <section class="scene-grid">${sceneCards}</section>
    `;
  }

  // ==================== 2. 情境闯关 (STORY) ====================
  function initStory(sceneId = 0) {
    const curEp = getCurrentEp();
    const pool = getStoryPoolForEpisode(curEp.code, sceneId);
    const count = sceneId > 0 ? pool.length : Math.min(8, pool.length);
    storyState = {
      epCode: curEp.code,
      sceneId,
      questions: shuffle(pool).slice(0, count).map(q => ({ ...q, shuffledOptions: shuffle(q.options) })),
      index: 0,
      score: 0,
      combo: 0,
      answered: null,
      finished: false
    };
  }

  function renderStory() {
    const curEp = getCurrentEp();
    if (!storyState || storyState.epCode !== curEp.code) initStory(0);
    const s = storyState;

    const filterChips = `
      <div class="filter-bar">
        <span class="ep-code-pill">${curEp.code}</span>
        <button class="chip ${s.sceneId === 0 ? "active" : ""}" data-story-scene="0">🎲 本集高频随机 ${Math.min(8, curEp.items.length)} 题</button>
        ${curEp.scenes.map(sc => `
          <button class="chip ${s.sceneId === sc.id ? "active" : ""}" data-story-scene="${sc.id}">${sc.icon} 场景${sc.id}</button>
        `).join("")}
      </div>
    `;

    if (s.finished) {
      const acc = Math.round((s.score / s.questions.length) * 100);
      const epActiveM = getActiveMistakesCount(curEp.code);
      return `
        <div class="game-shell">
          ${filterChips}
          <div class="card victory-card">
            <div class="victory-emoji">${acc >= 80 ? "⚛️" : "👏"}</div>
            <h3>${curEp.code} 情境闯关完成！</h3>
            <p style="color:var(--ink-muted);margin-bottom:16px">
              本轮答对 <b>${s.score} / ${s.questions.length}</b> 题（正确率 ${acc}%）。答错的题已自动录入「错题本」并累计错误次数！
            </p>
            <div class="hero-actions" style="justify-content:center">
              <button class="btn btn-primary" data-story-scene="${s.sceneId}">🔄 再刷一轮</button>
              ${epActiveM > 0 ? `<button class="btn btn-purple" data-arena-ep="${curEp.code}">⚔️ 重刷本集 ${epActiveM} 道错题</button>` : ""}
              <button class="btn btn-teal" data-jump="match">⚡ 去气泡消消乐</button>
            </div>
          </div>
        </div>
      `;
    }

    const q = s.questions[s.index];
    const ch = CURATED.characters[q.speaker] || CURATED.characters.leonard;
    const item = itemMap.get(q.itemUid);
    const rec = state.mistakeRecords[q.key];

    let feedbackHtml = "";
    if (s.answered) {
      const ok = s.answered.correct;
      const latestRec = state.mistakeRecords[q.key];
      feedbackHtml = `
        <div class="feedback-panel ${ok ? "ok" : "err"}">
          <div class="feedback-head">
            <span class="feedback-title">${ok ? (s.combo >= 3 ? `🔥 Bazinga! ${s.combo} 连击！+20 XP` : "✅ 地道！拿捏住了！+15 XP") : "💡 已存入错题本！白板解析："}</span>
            <div style="display:flex;gap:5px;flex-wrap:wrap">
              <span class="badge badge-daily">🌟 黄色高频</span>
              ${latestRec ? `<span class="counter-pill counter-wrong">❌ 累计错 ${latestRec.wrongCount} 次</span>` : ""}
            </div>
          </div>
          ${!ok && s.answered.why ? `<p style="font-weight:700;color:#9F1239;margin-bottom:8px">${esc(s.answered.why)}</p>` : ""}
          <div class="whiteboard-tip">
            <b>#${String(item.id).padStart(2, "0")} ${esc(item.phrase)}</b>（${esc(item.meaning)}）· ⏱ ${item.time}<br/>
            ${esc(item.note)}
          </div>
          <div class="example-box">
            <button class="speak-btn" data-speak="${esc(item.example)}">🔊 听例句</button>
            <span><b>${esc(item.example)}</b> — ${esc(item.exampleCn)}</span>
          </div>
          <button class="btn btn-dark" id="btnStoryNext">${s.index + 1 < s.questions.length ? "下一题 (Enter) →" : "查看战绩 →"}</button>
        </div>
      `;
    }

    return `
      <div class="game-shell">
        ${filterChips}
        <div class="card">
          <div class="stage-header">
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <span class="badge badge-time">第 ${s.index + 1} / ${s.questions.length} 题</span>
              ${rec ? `<span class="counter-pill counter-wrong">历史错 ${rec.wrongCount} 次 · 挑战 ${rec.retryAttempts} 次</span>` : ""}
            </div>
            <div class="combo-badge ${s.combo >= 3 ? "hot" : ""}">🔥 连击 x${s.combo}</div>
          </div>

          <div class="dialogue-box">
            <div class="speaker-row">
              <div class="avatar-circle" style="background:${ch.bg}">${ch.emoji}</div>
              <div class="speaker-meta">
                <strong>${ch.name} · ${ch.role}</strong>
                <span>📍 ${esc(q.setting)}</span>
              </div>
            </div>
            <p class="context-text">${esc(q.context)}</p>
            <div class="prompt-line">${esc(q.promptLine)}</div>
          </div>

          <div class="options-grid">
            ${q.shuffledOptions.map((opt, idx) => {
              let cls = "option-btn";
              if (s.answered) {
                if (opt.correct) cls += " correct";
                else if (s.answered.idx === idx) cls += " wrong";
              }
              return `
                <button class="${cls}" data-story-opt="${idx}" ${s.answered ? "disabled" : ""}>
                  <span class="opt-key">${idx + 1}</span>
                  <span>${esc(opt.text)}</span>
                </button>
              `;
            }).join("")}
          </div>

          ${feedbackHtml}
        </div>
      </div>
    `;
  }

  function handleStoryAnswer(idx) {
    const s = storyState;
    if (!s || s.answered || s.finished) return;
    const q = s.questions[s.index];
    const opt = q.shuffledOptions[idx];
    const item = itemMap.get(q.itemUid);
    const correctOpt = q.options.find(o => o.correct);

    s.answered = { idx, correct: opt.correct, why: opt.why || "" };
    if (opt.correct) {
      s.score += 1;
      s.combo += 1;
      if (s.combo > state.bestCombo) state.bestCombo = s.combo;
      AUDIO.playCorrect(s.combo);
      if (s.combo % 4 === 0) fireConfetti(26);
    } else {
      s.combo = 0;
      AUDIO.playWrong();
    }
    recordMistakeOrResult({
      key: q.key,
      type: "story",
      epCode: q.epCode,
      itemUid: q.itemUid,
      prompt: `${q.context}  ${q.promptLine}`,
      answer: correctOpt ? correctOpt.text : item.phrase,
      isCorrect: opt.correct,
      isRetryMode: false,
      xpGain: s.combo >= 3 ? 20 : 15
    });
    AUDIO.speak(item.phrase);
    render();
  }

  function nextStory() {
    const s = storyState;
    if (!s) return;
    AUDIO.playClick();
    if (s.index + 1 < s.questions.length) { s.index += 1; s.answered = null; }
    else { s.finished = true; state.completedRounds += 1; saveState(); AUDIO.playVictory(); fireConfetti(48); }
    render();
  }

  // ==================== 3. 气泡消消乐 (MATCH BLITZ) ====================
  function initMatch(sceneId = 0, mode = "episode") {
    const curEp = getCurrentEp();
    let pool = curEp.items;
    if (mode === "season") pool = allItems;
    else if (mode === "scene" && sceneId > 0) pool = curEp.items.filter(it => it.scene === sceneId);
    const chosen = shuffle(pool).slice(0, Math.min(6, pool.length));
    matchState = {
      epCode: curEp.code,
      sceneId,
      mode,
      pairs: chosen,
      leftTiles: shuffle(chosen),
      rightTiles: shuffle(chosen),
      selectedLeft: null,
      selectedRight: null,
      matchedUids: new Set(),
      wrongPair: null,
      combo: 0,
      mistakesInRound: 0,
      startTime: Date.now(),
      elapsedSec: 0,
      finished: false
    };
  }

  function renderMatch() {
    const curEp = getCurrentEp();
    if (!matchState || (matchState.mode !== "season" && matchState.epCode !== curEp.code)) initMatch(0, "episode");
    const m = matchState;

    const modeBar = `
      <div class="filter-bar">
        <span class="ep-code-pill">${m.mode === "season" ? "全季257条" : curEp.code}</span>
        <button class="chip ${m.mode === "episode" ? "active" : ""}" data-match-mode="episode">🌟 本集高频随机 6 组</button>
        <button class="chip ${m.mode === "season" ? "active" : ""}" data-match-mode="season">🌍 全季 257 条大混战</button>
        ${curEp.scenes.map(sc => `
          <button class="chip ${m.mode === "scene" && m.sceneId === sc.id ? "active" : ""}" data-match-scene="${sc.id}">${sc.icon} 场景${sc.id}</button>
        `).join("")}
      </div>
    `;

    if (m.finished) {
      return `
        <div class="game-shell">
          ${modeBar}
          <div class="card victory-card">
            <div class="victory-emoji">⚡</div>
            <h3>清屏成功！用时 ${m.elapsedSec} 秒！</h3>
            <p style="color:var(--ink-muted);margin-bottom:14px">
              ${m.mistakesInRound === 0 ? "完美零失误！+40 XP 奖励已入账！" : `本局配错 ${m.mistakesInRound} 次，配错词条已记录到错题本。`}
            </p>
            <div style="text-align:left;max-width:580px;margin:0 auto 16px;display:grid;gap:7px">
              ${m.pairs.map(it => `
                <div style="background:#fff;border:1.8px solid var(--ink);border-radius:10px;padding:7px 11px;display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <div><span class="badge badge-time">${it.epCode}</span> <b>${esc(it.phrase)}</b> <span style="color:var(--teal);font-weight:700">· ${esc(it.meaning)}</span></div>
                  <button class="speak-btn" data-speak="${esc(it.phrase)}">🔊</button>
                </div>
              `).join("")}
            </div>
            <div class="hero-actions" style="justify-content:center">
              <button class="btn btn-teal" id="btnMatchAgain">⚡ 再来一局</button>
              <button class="btn btn-primary" data-jump="listen">🎧 去听音秒选</button>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="game-shell">
        ${modeBar}
        <div class="card">
          <div class="stage-header">
            <div>
              <span class="badge badge-daily">已消除 ${m.matchedUids.size} / ${m.pairs.length}</span>
              <span style="font-size:0.82rem;color:var(--ink-muted);margin-left:6px">点左侧英文自动播美音，再点右侧中文配对</span>
            </div>
            <div class="combo-badge ${m.combo >= 3 ? "hot" : ""}">🔥 连击 x${m.combo}</div>
          </div>

          <div class="match-board">
            <div class="match-col">
              <div class="match-col-title">🔊 英文高频表达</div>
              ${m.leftTiles.map(it => {
                const matched = m.matchedUids.has(it.uid);
                const selected = m.selectedLeft === it.uid;
                const wrong = m.wrongPair && m.wrongPair.left === it.uid;
                return `
                  <button class="bubble-tile en ${matched ? "matched" : ""} ${selected ? "selected" : ""} ${wrong ? "wrong" : ""}"
                    data-match-left="${it.uid}" ${matched ? "disabled" : ""}>
                    <span>${esc(it.phrase)}</span>
                    <span style="font-size:0.78rem">🌟</span>
                  </button>
                `;
              }).join("")}
            </div>

            <div class="match-col">
              <div class="match-col-title">🇨🇳 中文释义</div>
              ${m.rightTiles.map(it => {
                const matched = m.matchedUids.has(it.uid);
                const selected = m.selectedRight === it.uid;
                const wrong = m.wrongPair && m.wrongPair.right === it.uid;
                return `
                  <button class="bubble-tile ${matched ? "matched" : ""} ${selected ? "selected" : ""} ${wrong ? "wrong" : ""}"
                    data-match-right="${it.uid}" ${matched ? "disabled" : ""}>
                    <span>${esc(it.meaning)}</span>
                    <span class="badge badge-cat" style="font-size:0.68rem">${esc(it.category)}</span>
                  </button>
                `;
              }).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function handleMatchSelect(side, uid) {
    const m = matchState;
    if (!m || m.finished || m.matchedUids.has(uid)) return;
    m.wrongPair = null;

    if (side === "left") {
      m.selectedLeft = m.selectedLeft === uid ? null : uid;
      const it = itemMap.get(uid);
      if (it) AUDIO.speak(it.phrase);
    } else {
      m.selectedRight = m.selectedRight === uid ? null : uid;
      AUDIO.playClick();
    }

    if (m.selectedLeft && m.selectedRight) {
      if (m.selectedLeft === m.selectedRight) {
        const it = itemMap.get(uid);
        m.matchedUids.add(uid);
        m.combo += 1;
        if (m.combo > state.bestCombo) state.bestCombo = m.combo;
        recordMistakeOrResult({
          key: `match:${it.epCode}:${String(it.id).padStart(2, "0")}`,
          type: "match",
          epCode: it.epCode,
          itemUid: it.uid,
          prompt: `英文「${it.phrase}」对应的中文含义是？`,
          answer: it.meaning,
          isCorrect: true,
          isRetryMode: false,
          xpGain: 10
        });
        AUDIO.playPop();
        m.selectedLeft = null; m.selectedRight = null;
        if (m.matchedUids.size === m.pairs.length) {
          m.finished = true;
          m.elapsedSec = Math.max(1, Math.round((Date.now() - m.startTime) / 1000));
          state.completedRounds += 1;
          if (m.mistakesInRound === 0) state.xp += 40;
          saveState();
          AUDIO.playVictory();
          fireConfetti(45);
        }
      } else {
        const leftItem = itemMap.get(m.selectedLeft);
        m.wrongPair = { left: m.selectedLeft, right: m.selectedRight };
        m.combo = 0;
        m.mistakesInRound += 1;
        if (leftItem) {
          recordMistakeOrResult({
            key: `match:${leftItem.epCode}:${String(leftItem.id).padStart(2, "0")}`,
            type: "match",
            epCode: leftItem.epCode,
            itemUid: leftItem.uid,
            prompt: `英文「${leftItem.phrase}」对应的中文含义是？`,
            answer: leftItem.meaning,
            isCorrect: false,
            isRetryMode: false
          });
        }
        AUDIO.playWrong();
        const l = m.selectedLeft, r = m.selectedRight;
        m.selectedLeft = null; m.selectedRight = null;
        render();
        setTimeout(() => {
          if (matchState && matchState.wrongPair && matchState.wrongPair.left === l && matchState.wrongPair.right === r) {
            matchState.wrongPair = null;
            render();
          }
        }, 420);
        return;
      }
    }
    render();
  }

  // ==================== 4. 造句拼拼乐 (PHRASE BUILDER) ====================
  function initBuilder() {
    const curEp = getCurrentEp();
    builderState = {
      epCode: curEp.code,
      list: getBuilderPoolForEpisode(curEp.code),
      index: 0,
      bank: [],
      picked: [],
      checked: null,
      score: 0,
      finished: false
    };
    setupBuilderQuestion(builderState);
  }

  function setupBuilderQuestion(b) {
    const q = b.list[b.index];
    if (!q) return;
    const allTokens = [...q.chunks, ...(q.distractors || [])];
    b.bank = shuffle(allTokens.map((text, i) => ({ id: i, text })));
    b.picked = [];
    b.checked = null;
  }

  function renderBuilder() {
    const curEp = getCurrentEp();
    if (!builderState || builderState.epCode !== curEp.code) initBuilder();
    const b = builderState;

    const speakingCard = curEp.speakingPrompt && curEp.speakingPrompt.phrases && curEp.speakingPrompt.phrases.length ? `
      <div class="speaking-bonus">
        <h4>🗣️ ${curEp.code} 进阶口语彩蛋：换个场景再说一次</h4>
        <p style="font-size:0.84rem;color:var(--ink-muted);margin:6px 0 9px">${esc(curEp.speakingPrompt.instruction)}</p>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          ${curEp.speakingPrompt.phrases.map(p => `<button class="speak-btn" data-speak="${esc(p)}">🔊 ${esc(p)}</button>`).join("")}
        </div>
      </div>
    ` : "";

    if (b.finished) {
      return `
        <div class="game-shell">
          <div class="card victory-card">
            <div class="victory-emoji">🧩</div>
            <h3>${curEp.code} 全部 ${b.list.length} 道高频自测通关！</h3>
            <p style="color:var(--ink-muted);margin-bottom:16px">一次拼对 <b>${b.score} / ${b.list.length}</b> 题，进度已自动存档！</p>
            <div class="hero-actions" style="justify-content:center">
              <button class="btn btn-yellow" id="btnBuilderRestart">🔄 再拼一遍</button>
              <button class="btn btn-primary" data-jump="listen">🎧 去听音秒选</button>
              ${curEp.ep < 17 ? `<button class="btn btn-teal" data-ep-go="builder" data-ep="S01E${String(curEp.ep + 1).padStart(2, "0")}">➡️ 挑战下一集 (S01E${String(curEp.ep + 1).padStart(2, "0")})</button>` : ""}
            </div>
          </div>
          ${speakingCard}
        </div>
      `;
    }

    const q = b.list[b.index];
    const pickedTokens = b.picked.map(bankIdx => b.bank[bankIdx]);
    const rec = state.mistakeRecords[q.key];

    return `
      <div class="game-shell">
        <div class="card">
          <div class="stage-header">
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <span class="ep-code-pill">${curEp.code}</span>
              <span class="badge badge-daily">⭐ 高频自测 第 ${b.index + 1} / ${b.list.length} 题</span>
              ${q.time ? `<span class="badge badge-time">⏱ ${q.time}</span>` : ""}
              ${rec ? `<span class="counter-pill counter-wrong">错 ${rec.wrongCount} 次 · 挑战 ${rec.retryAttempts} 次</span>` : ""}
            </div>
            ${q.distractors.length ? `<span class="badge badge-caution">⚠️ 含 1 个干扰词</span>` : ""}
          </div>

          <div class="builder-prompt">${esc(q.prompt)}</div>

          <div class="answer-tray">
            ${pickedTokens.length
              ? pickedTokens.map((tok, pos) => `<button class="chunk-pill in-tray" data-builder-remove="${pos}">${esc(tok.text)}</button>`).join("")
              : `<span class="tray-placeholder">👇 点击下方英文词块，按正确语序拼出整句（点击已选词块可撤回）</span>`}
          </div>

          <div class="chunk-bank">
            ${b.bank.map((tok, bankIdx) => {
              const used = b.picked.includes(bankIdx);
              return `<button class="chunk-pill" data-builder-pick="${bankIdx}" ${used || (b.checked && b.checked.ok) ? "disabled" : ""}>${esc(tok.text)}</button>`;
            }).join("")}
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:9px">
            <button class="btn btn-teal" id="btnBuilderCheck" ${!b.picked.length || (b.checked && b.checked.ok) ? "disabled" : ""}>✅ 检查语序</button>
            <button class="btn btn-yellow" id="btnBuilderHint" ${b.checked && b.checked.ok ? "disabled" : ""}>💡 提示下一词</button>
            <button class="btn" id="btnBuilderClear" ${!b.picked.length || (b.checked && b.checked.ok) ? "disabled" : ""}>↩️ 清空重拼</button>
          </div>

          ${b.checked ? `
            <div class="feedback-panel ${b.checked.ok ? "ok" : "err"}">
              <div class="feedback-head">
                <span class="feedback-title">${b.checked.ok ? "🎉 完美拼出！+20 XP" : "🤔 语序或干扰词有点小偏差（已记入错题本）"}</span>
                <button class="speak-btn" data-speak="${esc(q.answer)}">🔊 听标准发音</button>
              </div>
              <div class="whiteboard-tip">
                ${b.checked.ok ? `<b>标准说法：</b>${esc(q.answer)}<br/>` : ""}
                <b>💡 笔记解析：</b>${esc(q.tip)}
              </div>
              ${b.checked.ok ? `<button class="btn btn-dark" id="btnBuilderNext">${b.index + 1 < b.list.length ? "下一题 (Enter) →" : "完成本集自测 →"}</button>` : ""}
            </div>
          ` : ""}
        </div>
        ${speakingCard}
      </div>
    `;
  }

  function applyBuilderHint(b) {
    const q = b.list[b.index];
    let prefixLen = 0;
    while (prefixLen < b.picked.length && prefixLen < q.chunks.length) {
      if (b.bank[b.picked[prefixLen]].text === q.chunks[prefixLen]) prefixLen++;
      else break;
    }
    b.picked = b.picked.slice(0, prefixLen);
    if (prefixLen < q.chunks.length) {
      const targetText = q.chunks[prefixLen];
      const idx = b.bank.findIndex((tok, i) => tok.text === targetText && !b.picked.includes(i));
      if (idx !== -1) { b.picked.push(idx); AUDIO.playClick(); }
    }
    b.checked = null;
  }

  function handleBuilderCheck() {
    const b = builderState;
    const q = b.list[b.index];
    const userStr = b.picked.map(i => b.bank[i].text).join(" ").trim();
    const ok = userStr === q.answer;
    b.checked = { ok };
    if (ok) { b.score += 1; AUDIO.playCorrect(3); AUDIO.speak(q.answer); }
    else AUDIO.playWrong();
    recordMistakeOrResult({
      key: q.key, type: "builder", epCode: q.epCode, itemUid: q.itemUid,
      prompt: q.prompt, answer: q.answer, isCorrect: ok, isRetryMode: false, xpGain: 20
    });
    render();
  }

  function nextBuilder() {
    const b = builderState;
    AUDIO.playClick();
    if (b.index + 1 < b.list.length) { b.index += 1; setupBuilderQuestion(b); }
    else { b.finished = true; state.completedRounds += 1; saveState(); AUDIO.playVictory(); fireConfetti(45); }
    render();
  }

  // ==================== 5. 🎧 听音秒选 (LISTEN BLITZ) ====================
  function initListen(scope = "episode") {
    const curEp = getCurrentEp();
    const pool = scope === "season" ? allItems : curEp.items;
    const chosen = shuffle(pool).slice(0, Math.min(10, pool.length));
    listenState = {
      scope,
      epCode: curEp.code,
      questions: chosen.map(it => {
        const q = buildListenQuestionForItem(it);
        return { ...q, shuffledOptions: shuffle(q.options) };
      }),
      index: 0,
      score: 0,
      combo: 0,
      peeked: false,
      answered: null,
      finished: false
    };
    if (listenState.questions.length) {
      setTimeout(() => AUDIO.speak(listenState.questions[0].phrase), 120);
    }
  }

  function renderListen() {
    const curEp = getCurrentEp();
    if (!listenState || (listenState.scope === "episode" && listenState.epCode !== curEp.code)) initListen("episode");
    const l = listenState;

    const filterBar = `
      <div class="filter-bar">
        <button class="chip ${l.scope === "episode" ? "active" : ""}" data-listen-scope="episode">📺 本集 (${curEp.code}) 听音秒选</button>
        <button class="chip ${l.scope === "season" ? "active" : ""}" data-listen-scope="season">🌍 全季 257 条随机磨耳朵</button>
      </div>
    `;

    if (l.finished) {
      const acc = Math.round((l.score / l.questions.length) * 100);
      return `
        <div class="game-shell">
          ${filterBar}
          <div class="card victory-card">
            <div class="victory-emoji">🎧</div>
            <h3>磨耳朵通关！听力反应越来越快啦！</h3>
            <p style="color:var(--ink-muted);margin-bottom:16px">
              本轮听对 <b>${l.score} / ${l.questions.length}</b> 题（正确率 ${acc}%），没听出来的已自动存进错题本！
            </p>
            <div class="hero-actions" style="justify-content:center">
              <button class="btn btn-primary" data-listen-scope="${l.scope}">🔄 再听一轮</button>
              <button class="btn btn-purple" data-jump="mistakes">🔁 去错题挑战馆</button>
            </div>
          </div>
        </div>
      `;
    }

    const q = l.questions[l.index];
    const item = itemMap.get(q.itemUid);
    const rec = state.mistakeRecords[q.key];

    return `
      <div class="game-shell">
        ${filterBar}
        <div class="card">
          <div class="stage-header">
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <span class="ep-code-pill">${q.epCode}</span>
              <span class="badge badge-daily">🎧 第 ${l.index + 1} / ${l.questions.length} 题</span>
              ${rec ? `<span class="counter-pill counter-wrong">错 ${rec.wrongCount} 次 · 挑战 ${rec.retryAttempts} 次</span>` : ""}
            </div>
            <div class="combo-badge ${l.combo >= 3 ? "hot" : ""}">🔥 连击 x${l.combo}</div>
          </div>

          <div class="listen-card">
            <div style="font-size:0.86rem;color:var(--ink-muted);font-weight:700">听美音读出的高频表达，选出正确中文意思</div>
            <button class="listen-big-btn" data-speak="${esc(q.phrase)}">🔊 点击听发音</button>
            <div class="listen-sub-actions">
              <button class="btn btn-sm" data-speak-slow="${esc(q.phrase)}">🐢 0.7x 慢速听</button>
              <button class="btn btn-sm btn-yellow" data-speak="${esc(q.example)}">💬 听整句例句</button>
              <button class="btn btn-sm" id="btnListenPeek">${l.peeked || l.answered ? "👀 已显示英文" : "👀 偷看英文"}</button>
            </div>
            ${l.peeked || l.answered ? `<div class="listen-peek">${esc(q.phrase)}</div>` : ""}
          </div>

          <div class="options-grid">
            ${q.shuffledOptions.map((opt, idx) => {
              let cls = "option-btn";
              if (l.answered) {
                if (opt.correct) cls += " correct";
                else if (l.answered.idx === idx) cls += " wrong";
              }
              return `
                <button class="${cls}" data-listen-opt="${idx}" ${l.answered ? "disabled" : ""}>
                  <span class="opt-key">${idx + 1}</span>
                  <span>${esc(opt.text)}</span>
                </button>
              `;
            }).join("")}
          </div>

          ${l.answered ? `
            <div class="feedback-panel ${l.answered.ok ? "ok" : "err"}">
              <div class="feedback-head">
                <span class="feedback-title">${l.answered.ok ? "✅ 听力秒杀！+15 XP" : "💡 没关系，已记入错题本！"}</span>
                <span class="badge badge-time">⏱ ${item.time}</span>
              </div>
              ${!l.answered.ok && l.answered.why ? `<p style="font-weight:700;color:#9F1239;margin-bottom:8px">${esc(l.answered.why)}</p>` : ""}
              <div class="whiteboard-tip">
                <b>${esc(item.phrase)}</b>（${esc(item.meaning)}）<br/>
                ${esc(item.note)}
              </div>
              <div class="example-box">
                <button class="speak-btn" data-speak="${esc(item.example)}">🔊 听例句</button>
                <span><b>${esc(item.example)}</b> — ${esc(item.exampleCn)}</span>
              </div>
              <button class="btn btn-dark" id="btnListenNext">${l.index + 1 < l.questions.length ? "下一题 (Enter) →" : "查看战绩 →"}</button>
            </div>
          ` : ""}
        </div>
      </div>
    `;
  }

  function handleListenAnswer(idx) {
    const l = listenState;
    if (!l || l.answered || l.finished) return;
    const q = l.questions[l.index];
    const opt = q.shuffledOptions[idx];
    l.answered = { idx, ok: opt.correct, why: opt.why || "" };
    if (opt.correct) {
      l.score += 1;
      l.combo += 1;
      if (l.combo > state.bestCombo) state.bestCombo = l.combo;
      AUDIO.playCorrect(l.combo);
      if (l.combo % 4 === 0) fireConfetti(26);
    } else {
      l.combo = 0;
      AUDIO.playWrong();
    }
    recordMistakeOrResult({
      key: q.key,
      type: "listen",
      epCode: q.epCode,
      itemUid: q.itemUid,
      prompt: `听美音「${q.phrase}」，选出正确中文含义`,
      answer: q.meaning,
      isCorrect: opt.correct,
      isRetryMode: false,
      xpGain: 15
    });
    render();
  }

  function nextListen() {
    const l = listenState;
    AUDIO.playClick();
    if (l.index + 1 < l.questions.length) {
      l.index += 1;
      l.answered = null;
      l.peeked = false;
      render();
      setTimeout(() => AUDIO.speak(l.questions[l.index].phrase), 120);
    } else {
      l.finished = true;
      state.completedRounds += 1;
      saveState();
      AUDIO.playVictory();
      fireConfetti(42);
      render();
    }
  }

  // ==================== 6. 错题本 & 错题重复挑战馆 (MISTAKES) ====================
  function startMistakeArena(keys) {
    const queue = [];
    for (const k of keys) {
      const rec = state.mistakeRecords[k];
      if (!rec) continue;
      const q = reconstructMistakeQuestion(rec);
      if (q) {
        if (q.kind === "story" || q.kind === "listen") q.shuffledOptions = shuffle(q.data.options);
        if (q.kind === "builder") {
          const allTokens = [...q.data.chunks, ...(q.data.distractors || [])];
          q.bank = shuffle(allTokens.map((text, i) => ({ id: i, text })));
          q.picked = [];
        }
        queue.push(q);
      }
    }
    if (!queue.length) { showToast("当前没有可挑战的错题！"); return; }
    arenaState = { queue, index: 0, passed: 0, failedKeys: [], answered: null, finished: false };
    render();
    if (queue[0].kind === "listen") setTimeout(() => AUDIO.speak(queue[0].data.phrase), 150);
  }

  function renderMistakeArena() {
    const a = arenaState;
    if (a.finished) {
      return `
        <div class="game-shell">
          <div class="card victory-card">
            <div class="victory-emoji">${a.failedKeys.length === 0 ? "🏆" : "⚔️"}</div>
            <h3>错题挑战本轮结束！</h3>
            <p style="color:var(--ink-muted);margin-bottom:16px">
              本轮挑战 <b>${a.queue.length}</b> 道错题，成功攻克 <b>${a.passed}</b> 道！每道题的「错误次数」和「重复挑战次数」已实时存档更新。
            </p>
            <div class="hero-actions" style="justify-content:center">
              ${a.failedKeys.length ? `<button class="btn btn-primary" id="btnArenaRetryFailed">🔥 重刷刚才仍错的 ${a.failedKeys.length} 题</button>` : ""}
              <button class="btn btn-yellow" id="btnArenaRetryAll">🔁 再挑战一遍这 ${a.queue.length} 题</button>
              <button class="btn btn-dark" id="btnArenaBack">📋 返回错题本查看次数记录</button>
            </div>
          </div>
        </div>
      `;
    }

    const cur = a.queue[a.index];
    const rec = state.mistakeRecords[cur.rec.key] || cur.rec;
    const it = itemMap.get(rec.itemUid);
    const typeLabels = { story: "🎬 情境闯关", builder: "🧩 造句拼拼乐", listen: "🎧 听音秒选", match_quiz: "⚡ 消消乐词义" };

    let bodyHtml = "";
    if (cur.kind === "story") {
      const q = cur.data;
      const ch = CURATED.characters[q.speaker] || CURATED.characters.leonard;
      bodyHtml = `
        <div class="dialogue-box">
          <div class="speaker-row">
            <div class="avatar-circle" style="background:${ch.bg}">${ch.emoji}</div>
            <div class="speaker-meta"><strong>${ch.name}</strong><span>📍 ${esc(q.setting)}</span></div>
          </div>
          <p class="context-text">${esc(q.context)}</p>
          <div class="prompt-line">${esc(q.promptLine)}</div>
        </div>
        <div class="options-grid">
          ${cur.shuffledOptions.map((opt, idx) => {
            let cls = "option-btn";
            if (a.answered) {
              if (opt.correct) cls += " correct";
              else if (a.answered.idx === idx) cls += " wrong";
            }
            return `<button class="${cls}" data-arena-opt="${idx}" ${a.answered ? "disabled" : ""}><span class="opt-key">${idx + 1}</span><span>${esc(opt.text)}</span></button>`;
          }).join("")}
        </div>
      `;
    } else if (cur.kind === "listen") {
      const q = cur.data;
      bodyHtml = `
        <div class="listen-card">
          <div style="font-size:0.85rem;color:var(--ink-muted);font-weight:700">重听这道高频错题，选出正确中文含义</div>
          <button class="listen-big-btn" data-speak="${esc(q.phrase)}">🔊 点击听发音</button>
          <div class="listen-sub-actions">
            <button class="btn btn-sm" data-speak-slow="${esc(q.phrase)}">🐢 0.7x 慢速</button>
            <button class="btn btn-sm btn-yellow" data-speak="${esc(q.example)}">💬 听例句</button>
            <button class="btn btn-sm" id="btnArenaPeek">${cur.peeked || a.answered ? "👀 已显示英文" : "👀 偷看英文"}</button>
          </div>
          ${cur.peeked || a.answered ? `<div class="listen-peek">${esc(q.phrase)}</div>` : ""}
        </div>
        <div class="options-grid">
          ${cur.shuffledOptions.map((opt, idx) => {
            let cls = "option-btn";
            if (a.answered) {
              if (opt.correct) cls += " correct";
              else if (a.answered.idx === idx) cls += " wrong";
            }
            return `<button class="${cls}" data-arena-opt="${idx}" ${a.answered ? "disabled" : ""}><span class="opt-key">${idx + 1}</span><span>${esc(opt.text)}</span></button>`;
          }).join("")}
        </div>
      `;
    } else if (cur.kind === "match_quiz") {
      const q = cur.data;
      bodyHtml = `
        <div class="dialogue-box" style="text-align:center">
          <p style="font-size:0.86rem;color:var(--ink-muted);margin-bottom:8px">选出这个黄色高频表达最准确的中文含义：</p>
          <div class="prompt-line" style="display:flex;justify-content:center;align-items:center;gap:10px">
            <span>${esc(q.phrase)}</span>
            <button class="speak-btn" data-speak="${esc(q.phrase)}">🔊</button>
          </div>
        </div>
        <div class="options-grid">
          ${q.options.map((opt, idx) => {
            let cls = "option-btn";
            if (a.answered) {
              if (opt.correct) cls += " correct";
              else if (a.answered.idx === idx) cls += " wrong";
            }
            return `<button class="${cls}" data-arena-opt="${idx}" ${a.answered ? "disabled" : ""}><span class="opt-key">${idx + 1}</span><span>${esc(opt.text)}</span></button>`;
          }).join("")}
        </div>
      `;
    } else if (cur.kind === "builder") {
      const q = cur.data;
      const pickedTokens = cur.picked.map(i => cur.bank[i]);
      bodyHtml = `
        <div class="builder-prompt">${esc(q.prompt)}</div>
        <div class="answer-tray">
          ${pickedTokens.length
            ? pickedTokens.map((tok, pos) => `<button class="chunk-pill in-tray" data-arena-bremove="${pos}" ${a.answered ? "disabled" : ""}>${esc(tok.text)}</button>`).join("")
            : `<span class="tray-placeholder">👇 点击下方英文词块，按正确语序重拼此错题</span>`}
        </div>
        <div class="chunk-bank">
          ${cur.bank.map((tok, idx) => {
            const used = cur.picked.includes(idx);
            return `<button class="chunk-pill" data-arena-bpick="${idx}" ${used || a.answered ? "disabled" : ""}>${esc(tok.text)}</button>`;
          }).join("")}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:9px">
          <button class="btn btn-teal" id="btnArenaBCheck" ${!cur.picked.length || a.answered ? "disabled" : ""}>✅ 提交本次错题挑战</button>
          <button class="btn btn-yellow" id="btnArenaBHint" ${a.answered ? "disabled" : ""}>💡 提示下一词</button>
          <button class="btn" id="btnArenaBClear" ${!cur.picked.length || a.answered ? "disabled" : ""}>↩️ 清空</button>
        </div>
      `;
    }

    let fbHtml = "";
    if (a.answered) {
      const ok = a.answered.ok;
      const updated = state.mistakeRecords[rec.key] || rec;
      fbHtml = `
        <div class="feedback-panel ${ok ? "ok" : "err"}">
          <div class="feedback-head">
            <span class="feedback-title">${ok ? "✅ 攻克成功！+25 XP" : "❌ 这次还是踩坑了，下次继续攻克！"}</span>
            <div class="mistake-counters">
              <span class="counter-pill counter-wrong">❌ 累计错 ${updated.wrongCount} 次</span>
              <span class="counter-pill counter-tries">⚔️ 挑战 ${updated.retryAttempts} 次</span>
              <span class="counter-pill counter-ok">✅ 答对 ${updated.retrySuccessCount} 次</span>
            </div>
          </div>
          ${a.answered.why ? `<p style="font-weight:700;color:#9F1239;margin-bottom:8px">${esc(a.answered.why)}</p>` : ""}
          <div class="whiteboard-tip">
            <b>标准答案：</b>${esc(updated.answer)}<br/>
            ${it ? `<b>笔记解析：</b>${esc(it.note)}` : ""}
          </div>
          ${it && it.example ? `
            <div class="example-box">
              <button class="speak-btn" data-speak="${esc(it.example)}">🔊 听例句</button>
              <span><b>${esc(it.example)}</b> — ${esc(it.exampleCn)}</span>
            </div>
          ` : ""}
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-dark" id="btnArenaNext">${a.index + 1 < a.queue.length ? "下一道错题 (Enter) →" : "查看本轮战果 →"}</button>
            <button class="btn btn-sm" id="btnArenaBack">返回错题本</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="game-shell">
        <div class="card">
          <div class="stage-header">
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <button class="btn btn-sm" id="btnArenaBack">← 退出挑战</button>
              <span class="ep-code-pill">${rec.epCode}</span>
              <span class="badge badge-cat">${typeLabels[cur.kind]}</span>
              <span class="badge badge-time">错题 ${a.index + 1} / ${a.queue.length}</span>
            </div>
            <div class="mistake-counters">
              <span class="counter-pill counter-wrong">❌ 错 ${rec.wrongCount} 次</span>
              <span class="counter-pill counter-tries">⚔️ 已挑战 ${rec.retryAttempts} 次</span>
            </div>
          </div>
          ${bodyHtml}
          ${fbHtml}
        </div>
      </div>
    `;
  }

  function submitArenaAnswer(ok, extra = {}) {
    const a = arenaState;
    const cur = a.queue[a.index];
    const rec = cur.rec;
    a.answered = { ok, ...extra };
    if (ok) { a.passed += 1; AUDIO.playCorrect(3); }
    else { if (!a.failedKeys.includes(rec.key)) a.failedKeys.push(rec.key); AUDIO.playWrong(); }
    recordMistakeOrResult({
      key: rec.key, type: rec.type, epCode: rec.epCode, itemUid: rec.itemUid,
      prompt: rec.prompt, answer: rec.answer, isCorrect: ok, isRetryMode: true, xpGain: 25
    });
    const it = itemMap.get(rec.itemUid);
    if (it && cur.kind !== "listen") AUDIO.speak(cur.kind === "builder" ? cur.data.answer : it.phrase);
    render();
  }

  function renderMistakes() {
    if (arenaState) return renderMistakeArena();

    const allM = getAllMistakeList();
    const activeCount = allM.filter(m => m.status === "active").length;
    const conqueredCount = allM.filter(m => m.status === "conquered").length;
    const totalWrongTimes = allM.reduce((s, m) => s + (m.wrongCount || 0), 0);
    const totalRetryTimes = allM.reduce((s, m) => s + (m.retryAttempts || 0), 0);

    const f = mistakeFilter;
    let filtered = allM.filter(m => {
      if (f.status !== "all" && m.status !== f.status) return false;
      if (f.ep !== "all" && m.epCode !== f.ep) return false;
      if (f.type !== "all" && m.type !== f.type) return false;
      return true;
    });

    if (f.sort === "wrongDesc") filtered.sort((a, b) => (b.wrongCount - a.wrongCount) || (b.lastWrongAt - a.lastWrongAt));
    else if (f.sort === "recent") filtered.sort((a, b) => (b.lastWrongAt || 0) - (a.lastWrongAt || 0));
    else if (f.sort === "leastTried") filtered.sort((a, b) => (a.retryAttempts || 0) - (b.retryAttempts || 0));

    const typeMap = { story: "🎬 情境", builder: "🧩 拼句", listen: "🎧 听音", match: "⚡ 消消乐" };

    const cardsHtml = filtered.length ? filtered.map(m => {
      const it = itemMap.get(m.itemUid);
      const trail = (m.history || []).map(h => (h === "correct" ? "✅" : "❌")).join("");
      return `
        <article class="mistake-card ${m.status}">
          <div class="codex-top">
            <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
              <span class="ep-code-pill">${m.epCode}</span>
              <span class="badge badge-cat">${typeMap[m.type] || m.type}</span>
              ${m.status === "conquered"
                ? `<span class="badge badge-ok">✅ 已攻克</span>`
                : `<span class="badge badge-caution">🔥 待攻克</span>`}
            </div>
            <span style="font-size:0.74rem;color:var(--ink-muted)">最近出错 ${formatTime(m.lastWrongAt)}</span>
          </div>

          <div class="mistake-counters">
            <span class="counter-pill counter-wrong">❌ 错误 ${m.wrongCount} 次</span>
            <span class="counter-pill counter-tries">⚔️ 挑战 ${m.retryAttempts || 0} 次</span>
            <span class="counter-pill counter-ok">✅ 答对 ${m.retrySuccessCount || 0} 次</span>
            ${trail ? `<span class="trail-dots" title="最近挑战轨迹">${trail}</span>` : ""}
          </div>

          ${it ? `
            <div class="codex-phrase" style="font-size:1.02rem">
              <span class="hl-text">${esc(it.phrase)} <small style="color:var(--teal)">${esc(it.meaning)}</small></span>
              <button class="speak-btn" data-speak="${esc(it.phrase)}">🔊</button>
            </div>
          ` : ""}

          <div class="mistake-prompt-box">
            <div><b>原题：</b>${esc(m.prompt)}</div>
            <div style="margin-top:4px;color:#15803D"><b>正确答案：</b>${esc(m.answer)}</div>
            ${it ? `<div style="margin-top:4px;color:var(--ink-muted);font-size:0.8rem">💡 ${esc(it.note)}</div>` : ""}
          </div>

          <div class="mistake-card-actions">
            <button class="btn btn-primary btn-sm" style="flex:1" data-arena-single="${esc(m.key)}">🔄 重复挑战此题</button>
            <button class="btn btn-sm" data-delete-mistake="${esc(m.key)}" title="手动移出错题本">🗑️ 移除</button>
          </div>
        </article>
      `;
    }).join("") : `
      <div class="card" style="grid-column:1/-1;text-align:center;padding:34px">
        <div style="font-size:2.4rem;margin-bottom:8px">🎉</div>
        <p style="font-weight:800;font-size:1rem">${allM.length === 0 ? "目前还没有错题记录！" : "当前筛选条件下没有错题"}</p>
        <p style="color:var(--ink-muted);font-size:0.86rem;margin-top:6px">
          ${allM.length === 0 ? "在「情境闯关 / 气泡消消乐 / 造句拼拼乐 / 听音秒选」中答错的每一道黄色高频题都会自动保存在这里，记录错误次数并随时重复挑战。" : "换个筛选条件试试吧！"}
        </p>
      </div>
    `;

    return `
      <section class="card mistake-hero">
        <div class="stage-header" style="margin-bottom:6px">
          <div>
            <h2 style="font-size:1.35rem;font-weight:900">🔁 错题本 & 错题重复挑战馆</h2>
            <p style="font-size:0.85rem;color:var(--ink-muted)">每道错题永久存档（攻克后也不会消失），清晰记录「错误次数」「重复挑战次数」「答对次数」，随时反复刷到脱口而出！</p>
          </div>
        </div>

        <div class="mistake-stats-row">
          <div class="mistake-stat-box"><span class="big">${allM.length}</span><span class="sub">📋 累计错题数</span></div>
          <div class="mistake-stat-box"><span class="big" style="color:var(--red)">${activeCount}</span><span class="sub">🔥 待攻克</span></div>
          <div class="mistake-stat-box"><span class="big" style="color:var(--green)">${conqueredCount}</span><span class="sub">✅ 已攻克</span></div>
          <div class="mistake-stat-box"><span class="big" style="color:var(--blue)">${totalRetryTimes}</span><span class="sub">⚔️ 累计挑战次（共错 ${totalWrongTimes} 次）</span></div>
        </div>

        <div class="hero-actions">
          <button class="btn btn-primary" id="btnChallengeActive" ${activeCount === 0 ? "disabled" : ""}>⚔️ 挑战全部待攻克错题 (${activeCount})</button>
          <button class="btn btn-purple" id="btnChallengeFiltered" ${filtered.length === 0 ? "disabled" : ""}>🔁 重复挑战当前列表 (${filtered.length})</button>
          <button class="btn btn-yellow" data-arena-ep="${state.currentEp}" ${getActiveMistakesCount(state.currentEp) === 0 ? "disabled" : ""}>🎯 只挑战 ${state.currentEp} 待攻克 (${getActiveMistakesCount(state.currentEp)})</button>
        </div>
      </section>

      <div class="card" style="margin-bottom:14px">
        <div class="codex-toolbar" style="margin-bottom:10px">
          <select id="mistakeEpSelect" class="search-input" style="flex:0 0 auto;min-width:150px">
            <option value="all" ${f.ep === "all" ? "selected" : ""}>全部 17 集</option>
            ${SEASON.episodes.map(ep => {
              const cnt = allM.filter(m => m.epCode === ep.code).length;
              return `<option value="${ep.code}" ${f.ep === ep.code ? "selected" : ""}>${ep.code} (${cnt} 题)</option>`;
            }).join("")}
          </select>
          <select id="mistakeTypeSelect" class="search-input" style="flex:0 0 auto;min-width:140px">
            <option value="all" ${f.type === "all" ? "selected" : ""}>全部题型</option>
            <option value="story" ${f.type === "story" ? "selected" : ""}>🎬 情境闯关</option>
            <option value="builder" ${f.type === "builder" ? "selected" : ""}>🧩 造句拼拼乐</option>
            <option value="listen" ${f.type === "listen" ? "selected" : ""}>🎧 听音秒选</option>
            <option value="match" ${f.type === "match" ? "selected" : ""}>⚡ 气泡消消乐</option>
          </select>
          <select id="mistakeSortSelect" class="search-input" style="flex:0 0 auto;min-width:155px">
            <option value="wrongDesc" ${f.sort === "wrongDesc" ? "selected" : ""}>排序：错得最多优先</option>
            <option value="recent" ${f.sort === "recent" ? "selected" : ""}>排序：最近出错优先</option>
            <option value="leastTried" ${f.sort === "leastTried" ? "selected" : ""}>排序：挑战最少优先</option>
          </select>
        </div>

        <div class="filter-bar" style="margin-bottom:0">
          <button class="chip ${f.status === "all" ? "active" : ""}" data-m-status="all">全部 (${allM.length})</button>
          <button class="chip ${f.status === "active" ? "active" : ""}" data-m-status="active">🔥 待攻克 (${activeCount})</button>
          <button class="chip ${f.status === "conquered" ? "active" : ""}" data-m-status="conquered">✅ 已攻克 (${conqueredCount})</button>
          <span style="margin-left:auto;font-size:0.79rem;color:var(--ink-muted)">共显示 <b>${filtered.length}</b> 道错题</span>
        </div>
      </div>

      <section class="mistake-list">${cardsHtml}</section>
    `;
  }

  // ==================== 7. 白板图鉴 (CODEX - 257 条黄色高频) ====================
  function renderCodex() {
    const curEp = getCurrentEp();
    const f = codexFilter;
    const baseItems = f.ep === "all" ? allItems : curEp.items;

    const list = baseItems.filter(it => {
      if (f.tab === "unmastered" && getMastery(it.uid) >= 2) return false;
      if (f.tab === "mastered" && getMastery(it.uid) < 2) return false;
      if (f.tab === "starred" && !state.starred.includes(it.uid)) return false;
      if (f.ep === "current" && f.scene > 0 && it.scene !== f.scene) return false;
      if (f.query.trim()) {
        const q = f.query.trim().toLowerCase();
        const blob = `${it.epCode} ${it.phrase} ${it.meaning} ${it.note} ${it.example} ${it.exampleCn} ${it.category}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });

    const cardsHtml = list.length ? list.map(it => {
      const m = getMastery(it.uid);
      const stars = "★".repeat(m) + "☆".repeat(3 - m);
      const isStarred = state.starred.includes(it.uid);
      const ep = epMap.get(it.epCode);
      const sc = ep.scenes.find(s => s.id === it.scene) || ep.scenes[0];
      return `
        <article class="codex-card is-daily">
          <div class="codex-top">
            <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
              <span class="badge badge-time">${it.epCode} #${String(it.id).padStart(2, "0")} · ${it.time}</span>
              <span class="badge badge-daily">🌟 高频</span>
              <span class="badge badge-cat">${esc(it.category)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:5px">
              <span class="stars" title="掌握度 ${m}/3">${stars}</span>
              <button class="icon-btn" style="padding:2px 7px" data-star-item="${it.uid}">${isStarred ? "❤️" : "🤍"}</button>
            </div>
          </div>
          <div class="codex-phrase">
            <span class="${f.maskMode === "en" ? "masked" : ""} hl-text" data-unmask>${esc(it.phrase)}</span>
            <button class="speak-btn" data-speak="${esc(it.phrase)}">🔊</button>
          </div>
          <div class="codex-meaning ${f.maskMode === "cn" ? "masked" : ""}" data-unmask>${esc(it.meaning)}</div>
          <p class="codex-note">${sc.icon} ${esc(it.note)}</p>
          <div class="codex-example">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:7px">
              <span class="en ${f.maskMode === "en" ? "masked" : ""}" data-unmask>${esc(it.example)}</span>
              <button class="speak-btn" style="flex-shrink:0" data-speak="${esc(it.example)}">🔊</button>
            </div>
            <span class="${f.maskMode === "cn" ? "masked" : ""}" data-unmask style="color:var(--ink-muted)">${esc(it.exampleCn)}</span>
          </div>
        </article>
      `;
    }).join("") : `<div class="card" style="grid-column:1/-1;text-align:center;padding:30px">没有匹配的黄色高频词条</div>`;

    const errataHtml = f.ep === "current" && curEp.subtitleNotes && curEp.subtitleNotes.length ? `
      <section class="easter-egg">
        <h4>🎬 ${curEp.code} 回看原字幕留意</h4>
        ${curEp.subtitleNotes.map(n => `<p style="color:var(--ink-muted);margin-top:5px">${esc(n)}</p>`).join("")}
      </section>
    ` : "";

    return `
      <div class="card" style="margin-bottom:14px">
        <div class="codex-toolbar">
          <input type="search" id="codexSearch" class="search-input" placeholder="🔍 搜索英文、中文或用法（支持全季 257 条黄色高频检索）..." value="${esc(f.query)}" />
          <select id="codexScope" class="search-input" style="flex:0 0 auto;min-width:160px">
            <option value="current" ${f.ep === "current" ? "selected" : ""}>当前集：${curEp.code} (${curEp.items.length}条)</option>
            <option value="all" ${f.ep === "all" ? "selected" : ""}>🌟 第一季全部 257 条</option>
          </select>
          ${f.ep === "current" ? `
            <select id="codexScene" class="search-input" style="flex:0 0 auto;min-width:155px">
              <option value="0" ${f.scene === 0 ? "selected" : ""}>本集全部场景</option>
              ${curEp.scenes.map(sc => `<option value="${sc.id}" ${f.scene === sc.id ? "selected" : ""}>场景${sc.id}：${esc(sc.shortTitle)}</option>`).join("")}
            </select>
          ` : ""}
          <button class="btn btn-sm ${f.maskMode === "en" ? "btn-yellow" : ""}" data-mask="en">🙈 遮英文</button>
          <button class="btn btn-sm ${f.maskMode === "cn" ? "btn-yellow" : ""}" data-mask="cn">🙈 遮中文</button>
          ${f.maskMode !== "none" ? `<button class="btn btn-sm" data-mask="none">👀 显示全部</button>` : ""}
        </div>

        <div class="filter-bar" style="margin-bottom:0">
          <button class="chip ${f.tab === "all" ? "active" : ""}" data-codex-tab="all">🌟 全部高频 (${baseItems.length})</button>
          <button class="chip ${f.tab === "unmastered" ? "active" : ""}" data-codex-tab="unmastered">📌 未掌握 (${baseItems.filter(x => getMastery(x.uid) < 2).length})</button>
          <button class="chip ${f.tab === "mastered" ? "active" : ""}" data-codex-tab="mastered">✅ 已掌握 (${baseItems.filter(x => getMastery(x.uid) >= 2).length})</button>
          <button class="chip ${f.tab === "starred" ? "active" : ""}" data-codex-tab="starred">❤️ 收藏 (${baseItems.filter(x => state.starred.includes(x.uid)).length})</button>
          <span style="margin-left:auto;font-size:0.79rem;color:var(--ink-muted)">显示 <b>${list.length}</b> 条 · 点击模糊文字可偷看</span>
        </div>
      </div>

      <section class="codex-grid">${cardsHtml}</section>
      ${errataHtml}
    `;
  }

  // ==================== 存档弹窗 ====================
  const backupModal = document.getElementById("backupModal");

  function openBackupModal() {
    const allM = getAllMistakeList();
    const totalRetries = allM.reduce((s, m) => s + (m.retryAttempts || 0), 0);
    document.getElementById("backupSummary").innerHTML = `
      <div>🌟 总经验：<b>${state.xp} XP</b></div>
      <div>⚛️ 已掌握：<b>${getSeasonMasteredCount()} / ${SEASON.totalItems}</b></div>
      <div>🔁 错题记录：<b>${allM.length} 题</b></div>
      <div>⚔️ 错题挑战：<b>${totalRetries} 次</b></div>
      <div>📅 打卡天数：<b>${state.studyDays.length || 1} 天</b></div>
      <div>❤️ 收藏词条：<b>${state.starred.length} 条</b></div>
    `;
    backupModal.hidden = false;
  }

  function applyImportedState(obj) {
    if (!obj || typeof obj !== "object" || (!obj.mastery && !obj.mistakeRecords && obj.xp === undefined)) {
      showToast("❌ 存档格式无效，请检查内容");
      return;
    }
    state = sanitizeYellowOnly({
      ...structuredClone(defaultState),
      ...obj,
      prefs: { ...defaultState.prefs, ...(obj.prefs || {}) },
      mastery: obj.mastery || {},
      mistakeRecords: obj.mistakeRecords || {},
      starred: Array.isArray(obj.starred) ? obj.starred : [],
      studyDays: Array.isArray(obj.studyDays) ? obj.studyDays : []
    });
    saveState();
    backupModal.hidden = true;
    showToast("✅ 存档恢复成功！进度与错题记录已同步");
    render();
  }

  // ==================== 渲染与事件 ====================
  function render() {
    if (currentView === "home") root.innerHTML = renderHome();
    else if (currentView === "story") root.innerHTML = renderStory();
    else if (currentView === "match") root.innerHTML = renderMatch();
    else if (currentView === "builder") root.innerHTML = renderBuilder();
    else if (currentView === "listen") root.innerHTML = renderListen();
    else if (currentView === "mistakes") root.innerHTML = renderMistakes();
    else if (currentView === "codex") root.innerHTML = renderCodex();
    updateHUD();
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, [data-jump], [data-unmask], #brandHome");
    if (!t) return;

    if (t.id === "brandHome") { AUDIO.playClick(); setView("home"); return; }
    if (t.classList.contains("nav-tab")) { AUDIO.playClick(); setView(t.dataset.view); return; }
    if (t.dataset.speak) { AUDIO.speak(t.dataset.speak); return; }
    if (t.dataset.speakSlow) { AUDIO.speak(t.dataset.speakSlow, 0.7); return; }
    if (t.hasAttribute("data-unmask")) { t.classList.toggle("revealed"); return; }
    if (t.dataset.jump) { AUDIO.playClick(); setView(t.dataset.jump); return; }

    if (t.dataset.epGo) {
      AUDIO.playClick();
      const targetView = t.dataset.epGo;
      if (targetView === "codex") { codexFilter.ep = "current"; codexFilter.scene = 0; }
      setView(targetView, { ep: t.dataset.ep });
      return;
    }

    if (t.dataset.action === "go-story") { AUDIO.playClick(); setView("story", { scene: Number(t.dataset.scene) }); return; }
    if (t.dataset.action === "go-match") { AUDIO.playClick(); setView("match", { scene: Number(t.dataset.scene), mode: "scene" }); return; }
    if (t.dataset.action === "go-codex") {
      AUDIO.playClick();
      codexFilter.ep = "current"; codexFilter.scene = Number(t.dataset.scene); codexFilter.tab = "all";
      setView("codex");
      return;
    }

    // Story
    if (t.dataset.storyScene !== undefined) { AUDIO.playClick(); initStory(Number(t.dataset.storyScene)); render(); return; }
    if (t.dataset.storyOpt !== undefined) { handleStoryAnswer(Number(t.dataset.storyOpt)); return; }
    if (t.id === "btnStoryNext") { nextStory(); return; }

    // Match
    if (t.dataset.matchMode) { AUDIO.playClick(); initMatch(0, t.dataset.matchMode); render(); return; }
    if (t.dataset.matchScene) { AUDIO.playClick(); initMatch(Number(t.dataset.matchScene), "scene"); render(); return; }
    if (t.dataset.matchLeft) { handleMatchSelect("left", t.dataset.matchLeft); return; }
    if (t.dataset.matchRight) { handleMatchSelect("right", t.dataset.matchRight); return; }
    if (t.id === "btnMatchAgain") { AUDIO.playClick(); initMatch(matchState.sceneId, matchState.mode); render(); return; }

    // Builder
    if (t.dataset.builderPick !== undefined) {
      const idx = Number(t.dataset.builderPick);
      if (!builderState.picked.includes(idx)) { builderState.picked.push(idx); builderState.checked = null; AUDIO.playClick(); render(); }
      return;
    }
    if (t.dataset.builderRemove !== undefined) {
      builderState.picked.splice(Number(t.dataset.builderRemove), 1); builderState.checked = null; AUDIO.playClick(); render(); return;
    }
    if (t.id === "btnBuilderCheck") { handleBuilderCheck(); return; }
    if (t.id === "btnBuilderHint") { applyBuilderHint(builderState); render(); return; }
    if (t.id === "btnBuilderClear") { builderState.picked = []; builderState.checked = null; AUDIO.playClick(); render(); return; }
    if (t.id === "btnBuilderNext") { nextBuilder(); return; }
    if (t.id === "btnBuilderRestart") { AUDIO.playClick(); initBuilder(); render(); return; }

    // Listen
    if (t.dataset.listenScope) { AUDIO.playClick(); initListen(t.dataset.listenScope); render(); return; }
    if (t.id === "btnListenPeek" && listenState) { listenState.peeked = true; AUDIO.playClick(); render(); return; }
    if (t.dataset.listenOpt !== undefined) { handleListenAnswer(Number(t.dataset.listenOpt)); return; }
    if (t.id === "btnListenNext") { nextListen(); return; }

    // Mistakes & Arena
    if (t.dataset.mStatus) { mistakeFilter.status = t.dataset.mStatus; AUDIO.playClick(); render(); return; }
    if (t.dataset.arenaSingle) { AUDIO.playClick(); setView("mistakes", { startArenaKeys: [t.dataset.arenaSingle] }); return; }
    if (t.dataset.arenaEp) {
      const keys = getAllMistakeList().filter(m => m.epCode === t.dataset.arenaEp && m.status === "active").map(m => m.key);
      AUDIO.playClick(); setView("mistakes", { startArenaKeys: keys }); return;
    }
    if (t.id === "btnChallengeActive") {
      const keys = getAllMistakeList().filter(m => m.status === "active").sort((a, b) => b.wrongCount - a.wrongCount).map(m => m.key);
      AUDIO.playClick(); startMistakeArena(keys); return;
    }
    if (t.id === "btnChallengeFiltered") {
      const f = mistakeFilter;
      const keys = getAllMistakeList().filter(m =>
        (f.status === "all" || m.status === f.status) &&
        (f.ep === "all" || m.epCode === f.ep) &&
        (f.type === "all" || m.type === f.type)
      ).map(m => m.key);
      AUDIO.playClick(); startMistakeArena(keys); return;
    }
    if (t.dataset.deleteMistake) {
      delete state.mistakeRecords[t.dataset.deleteMistake];
      saveState(); showToast("已移出错题本"); render(); return;
    }

    if (t.id === "btnArenaBack") { AUDIO.playClick(); arenaState = null; render(); return; }
    if (t.id === "btnArenaPeek" && arenaState) { arenaState.queue[arenaState.index].peeked = true; AUDIO.playClick(); render(); return; }
    if (t.dataset.arenaOpt !== undefined && arenaState && !arenaState.answered) {
      const idx = Number(t.dataset.arenaOpt);
      const cur = arenaState.queue[arenaState.index];
      const opts = (cur.kind === "story" || cur.kind === "listen") ? cur.shuffledOptions : cur.data.options;
      const opt = opts[idx];
      submitArenaAnswer(opt.correct, { idx, why: opt.why || "" });
      return;
    }
    if (t.dataset.arenaBpick !== undefined && arenaState && !arenaState.answered) {
      const cur = arenaState.queue[arenaState.index];
      const idx = Number(t.dataset.arenaBpick);
      if (!cur.picked.includes(idx)) { cur.picked.push(idx); AUDIO.playClick(); render(); }
      return;
    }
    if (t.dataset.arenaBremove !== undefined && arenaState && !arenaState.answered) {
      arenaState.queue[arenaState.index].picked.splice(Number(t.dataset.arenaBremove), 1); AUDIO.playClick(); render(); return;
    }
    if (t.id === "btnArenaBHint" && arenaState && !arenaState.answered) {
      const cur = arenaState.queue[arenaState.index];
      let prefixLen = 0;
      while (prefixLen < cur.picked.length && prefixLen < cur.data.chunks.length) {
        if (cur.bank[cur.picked[prefixLen]].text === cur.data.chunks[prefixLen]) prefixLen++;
        else break;
      }
      cur.picked = cur.picked.slice(0, prefixLen);
      if (prefixLen < cur.data.chunks.length) {
        const targetText = cur.data.chunks[prefixLen];
        const idx = cur.bank.findIndex((tok, i) => tok.text === targetText && !cur.picked.includes(i));
        if (idx !== -1) { cur.picked.push(idx); AUDIO.playClick(); }
      }
      render(); return;
    }
    if (t.id === "btnArenaBClear" && arenaState && !arenaState.answered) {
      arenaState.queue[arenaState.index].picked = []; AUDIO.playClick(); render(); return;
    }
    if (t.id === "btnArenaBCheck" && arenaState && !arenaState.answered) {
      const cur = arenaState.queue[arenaState.index];
      const userStr = cur.picked.map(i => cur.bank[i].text).join(" ").trim();
      submitArenaAnswer(userStr === cur.data.answer);
      return;
    }
    if (t.id === "btnArenaNext" && arenaState) {
      AUDIO.playClick();
      if (arenaState.index + 1 < arenaState.queue.length) {
        arenaState.index += 1;
        arenaState.answered = null;
        render();
        const nxt = arenaState.queue[arenaState.index];
        if (nxt.kind === "listen") setTimeout(() => AUDIO.speak(nxt.data.phrase), 120);
      } else {
        arenaState.finished = true; state.completedRounds += 1; saveState(); AUDIO.playVictory(); fireConfetti(48); render();
      }
      return;
    }
    if (t.id === "btnArenaRetryFailed" && arenaState) { startMistakeArena([...arenaState.failedKeys]); return; }
    if (t.id === "btnArenaRetryAll" && arenaState) { startMistakeArena(arenaState.queue.map(q => q.rec.key)); return; }

    // Codex
    if (t.dataset.codexTab) { codexFilter.tab = t.dataset.codexTab; AUDIO.playClick(); render(); return; }
    if (t.dataset.mask) { codexFilter.maskMode = t.dataset.mask; AUDIO.playClick(); render(); return; }
    if (t.dataset.starItem) {
      const uid = t.dataset.starItem;
      if (state.starred.includes(uid)) { state.starred = state.starred.filter(x => x !== uid); showToast("已移出收藏夹"); }
      else { state.starred.push(uid); showToast("❤️ 已加入重点收藏"); }
      saveState(); render(); return;
    }
  });

  epSelector.addEventListener("change", () => {
    AUDIO.playClick();
    selectEpisode(epSelector.value, true);
    showToast(`📺 已切换至 ${epSelector.value}`);
    render();
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "codexSearch") {
      codexFilter.query = e.target.value;
      const caret = e.target.selectionStart;
      render();
      const input = document.getElementById("codexSearch");
      if (input) { input.focus(); input.setSelectionRange(caret, caret); }
    }
  });

  document.addEventListener("change", (e) => {
    if (e.target.id === "codexScope") { codexFilter.ep = e.target.value; codexFilter.scene = 0; render(); }
    if (e.target.id === "codexScene") { codexFilter.scene = Number(e.target.value); render(); }
    if (e.target.id === "mistakeEpSelect") { mistakeFilter.ep = e.target.value; render(); }
    if (e.target.id === "mistakeTypeSelect") { mistakeFilter.type = e.target.value; render(); }
    if (e.target.id === "mistakeSortSelect") { mistakeFilter.sort = e.target.value; render(); }
  });

  document.getElementById("btnSlowSpeech").addEventListener("click", () => {
    const nextSlow = !AUDIO.isSlowMode();
    AUDIO.setSlowMode(nextSlow); state.prefs.slow = nextSlow; saveState();
    showToast(nextSlow ? "🐢 已切换为 0.7x 慢速精听" : "⚡ 已恢复正常美音语速");
  });

  document.getElementById("btnToggleSfx").addEventListener("click", () => {
    const next = !AUDIO.isSfx();
    AUDIO.setSfx(next); state.prefs.sfx = next; saveState();
    showToast(next ? "🔊 游戏音效已开启" : "🔇 游戏音效已静音");
  });

  document.getElementById("btnBackupModal").addEventListener("click", () => { AUDIO.playClick(); openBackupModal(); });
  document.getElementById("btnCloseBackup").addEventListener("click", () => { backupModal.hidden = true; });
  backupModal.addEventListener("click", (e) => { if (e.target === backupModal) backupModal.hidden = true; });

  document.getElementById("btnExportFile").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `tbbt-s01-yellow257-${todayStr()}.json`; a.click();
    URL.revokeObjectURL(url);
    showToast("📤 存档文件已开始下载");
  });

  document.getElementById("inputImportFile").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try { applyImportedState(JSON.parse(reader.result)); }
      catch { showToast("❌ JSON 解析失败"); }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  document.getElementById("btnCopyCode").addEventListener("click", async () => {
    try {
      const code = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
      await navigator.clipboard.writeText(code);
      showToast("📋 存档口令已复制，可发到手机/电脑粘贴恢复");
    } catch { showToast("❌ 复制失败，请使用下载 JSON 存档"); }
  });

  document.getElementById("btnApplyCode").addEventListener("click", () => {
    const val = document.getElementById("pasteCodeInput").value.trim();
    if (!val) return;
    try {
      applyImportedState(JSON.parse(decodeURIComponent(escape(atob(val)))));
      document.getElementById("pasteCodeInput").value = "";
    } catch { showToast("❌ 存档口令格式不对"); }
  });

  document.getElementById("btnResetAllProgress").addEventListener("click", () => {
    if (confirm("确定要清空全部 17 集进度、XP 和所有错题记录吗？此操作无法撤销。")) {
      state = structuredClone(defaultState);
      saveState(); backupModal.hidden = true; showToast("已清空全部进度"); render();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") return;
    if (currentView === "story" && storyState && !storyState.finished) {
      if (!storyState.answered && ["1", "2", "3", "4"].includes(e.key)) handleStoryAnswer(Number(e.key) - 1);
      else if (storyState.answered && e.key === "Enter") nextStory();
    } else if (currentView === "listen" && listenState && !listenState.finished) {
      if (!listenState.answered && ["1", "2", "3", "4"].includes(e.key)) handleListenAnswer(Number(e.key) - 1);
      else if (listenState.answered && e.key === "Enter") nextListen();
    } else if (currentView === "builder" && builderState && !builderState.finished) {
      if (builderState.checked && builderState.checked.ok && e.key === "Enter") nextBuilder();
    } else if (currentView === "mistakes" && arenaState && !arenaState.finished && arenaState.answered && e.key === "Enter") {
      document.getElementById("btnArenaNext")?.click();
    }
  });

  touchStudyDay();
  saveState();
  render();
})();
