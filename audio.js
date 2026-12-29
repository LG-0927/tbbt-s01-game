// 音效合成引擎（Web Audio API）+ 英语口语朗读引擎（Web Speech API）
window.TBBT_AUDIO = (() => {
  let ctx = null;
  let sfxEnabled = true;
  let speechRate = 0.96;
  let preferredVoice = null;

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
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
    return voices[0];
  }

  if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = () => { preferredVoice = pickVoice(); };
    preferredVoice = pickVoice();
  }

  function cleanForSpeech(text) {
    return String(text || "")
      .replace(/…|\.\.\./g, " something ")
      .replace(/\[.*?\]|〔.*?〕/g, "")
      .replace(/[“”]/g, '"')
      .replace(/\s+/g, " ")
      .trim();
  }

  function speak(text, customRate) {
    if (!("speechSynthesis" in window)) return;
    const cleaned = cleanForSpeech(text);
    if (!cleaned) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      if (synth.paused) synth.resume();
      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.lang = "en-US";
      utter.rate = customRate || speechRate;
      utter.pitch = 1.0;
      const v = preferredVoice || pickVoice();
      if (v) utter.voice = v;
      synth.speak(utter);
    } catch (e) {}
  }

  return {
    playClick, playCorrect, playWrong, playVictory, playPop, speak,
    setSfx(v) { sfxEnabled = !!v; },
    isSfx() { return sfxEnabled; },
    setSlowMode(isSlow) { speechRate = isSlow ? 0.72 : 0.96; },
    isSlowMode() { return speechRate < 0.85; }
  };
})();
