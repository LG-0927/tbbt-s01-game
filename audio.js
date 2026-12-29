// 音效合成引擎（Web Audio API）+ 真人级美音 MP3 播放引擎（兼容全部安卓/iOS/微信浏览器）
window.TBBT_AUDIO = (() => {
  let ctx = null;
  let sfxEnabled = true;
  let speechRate = 1.0; // 1.0 正常自然，0.72 慢速精听
  let preferredVoice = null;
  let activeBtn = null;

  // 复用单个 Audio 元素，确保在安卓/iOS 点击手势内 100% 解锁播放
  const player = new Audio();
  player.preload = "auto";

  function clearActiveBtn() {
    if (activeBtn) {
      activeBtn.classList.remove("is-playing");
      activeBtn = null;
    }
  }

  player.addEventListener("ended", clearActiveBtn);
  player.addEventListener("pause", clearActiveBtn);

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, duration, type = "sine", gainVal = 0.14, delay = 0) {
    if (!sfxEnabled) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playClick() { tone(520, 0.06, "triangle", 0.08); }

  function playCorrect(combo = 1) {
    const boost = Math.min(combo - 1, 6) * 35;
    tone(523.25 + boost, 0.12, "triangle", 0.14, 0);
    tone(659.25 + boost, 0.16, "triangle", 0.15, 0.07);
    if (combo >= 3) tone(783.99 + boost, 0.22, "sine", 0.14, 0.14);
  }

  function playWrong() {
    tone(240, 0.14, "sawtooth", 0.08, 0);
    tone(195, 0.22, "sawtooth", 0.07, 0.1);
  }

  function playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => tone(n, 0.24, "triangle", 0.14, i * 0.09));
  }

  function playPop() {
    tone(680, 0.08, "sine", 0.1, 0);
    tone(880, 0.09, "sine", 0.09, 0.04);
  }

  function normalizeText(text) {
    return String(text || "")
      .replace(/…|\.\.\./g, " something ")
      .replace(/\[.*?\]|〔.*?〕/g, "")
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  }

  function pickVoice() {
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const candidates = [
      v => /en-US/i.test(v.lang) && /Natural|Aria|Jenny|Guy|Samantha|Google US English/i.test(v.name),
      v => /en-US/i.test(v.lang),
      v => /^en/i.test(v.lang)
    ];
    for (const fn of candidates) {
      const hit = voices.find(fn);
      if (hit) return hit;
    }
    return null;
  }

  if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = () => { preferredVoice = pickVoice(); };
    preferredVoice = pickVoice();
  }

  function fallbackSpeech(cleaned, rate) {
    clearActiveBtn();
    if (!("speechSynthesis" in window)) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      // 避免安卓 Chromium cancel() 同帧吞掉新语音的 bug
      setTimeout(() => {
        try {
          if (synth.paused) synth.resume();
          const utter = new SpeechSynthesisUtterance(cleaned);
          utter.lang = "en-US";
          utter.rate = rate;
          const v = preferredVoice || pickVoice();
          if (v) utter.voice = v;
          synth.speak(utter);
        } catch {}
      }, 60);
    } catch {}
  }

  function speak(text, customRate, triggerBtn) {
    const cleaned = normalizeText(text);
    if (!cleaned) return;
    const rate = customRate || speechRate;
    const manifest = window.TBBT_AUDIO_MANIFEST || {};
    const mp3Path = manifest[cleaned.toLowerCase()];

    clearActiveBtn();
    if (triggerBtn) {
      activeBtn = triggerBtn;
      activeBtn.classList.add("is-playing");
    }

    if (mp3Path) {
      try {
        player.pause();
        player.src = mp3Path;
        player.currentTime = 0;
        player.preservesPitch = true;
        player.mozPreservesPitch = true;
        player.webkitPreservesPitch = true;
        player.playbackRate = rate;
        player.onerror = () => fallbackSpeech(cleaned, rate);
        const p = player.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            clearActiveBtn();
            // 自动播放被拦截时不报错，等待用户点击发音按钮即可
          });
        }
        return;
      } catch {
        // fall through to Web Speech fallback
      }
    }

    fallbackSpeech(cleaned, rate);
  }

  return {
    playClick, playCorrect, playWrong, playVictory, playPop, speak,
    setSfx(v) { sfxEnabled = !!v; },
    isSfx() { return sfxEnabled; },
    setSlowMode(isSlow) { speechRate = isSlow ? 0.72 : 1.0; },
    isSlowMode() { return speechRate < 0.85; }
  };
})();
