/* 音频模块：预录温柔女声 mp3 + speechSynthesis 动态读题 + WebAudio 清脆音效 */
(function (root) {
  'use strict';

  var audioCtx = null;
  var currentAudio = null;
  var voiceEnabled = true;

  function ensureCtx() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function setVoiceEnabled(flag) {
    voiceEnabled = !!flag;
    if (!voiceEnabled) stopAll();
  }

  function isVoiceEnabled() {
    return voiceEnabled;
  }

  function stopAll() {
    if (currentAudio) {
      try {
        currentAudio.pause();
        currentAudio.currentTime = 0;
      } catch (e) {}
      currentAudio = null;
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  }

  function playClip(filename, onFallbackText) {
    if (!voiceEnabled) return;
    stopAll();
    try {
      var a = new Audio('assets/audio/' + filename);
      currentAudio = a;
      a.volume = 0.95;
      var p = a.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () {
          if (onFallbackText) speak(onFallbackText);
        });
      }
      a.onerror = function () {
        if (onFallbackText) speak(onFallbackText);
      };
    } catch (e) {
      if (onFallbackText) speak(onFallbackText);
    }
  }

  function cleanTextForSpeech(txt) {
    return String(txt || '')
      .replace(/[🍎🍓🍑🍌🍊🍇🍉🥛🧁✏️📓🧸📅🔍🔄🕰️⏱️📆🦉🏷️⚖️🐷💰🧮🚚🐻☀️🌙〇⚡🧩🍬📏🚀🎀🐿️📐🧱🔎👀📊🛡️🐲]/g, '')
      .replace(/×/g, '乘以')
      .replace(/÷/g, '除以')
      .replace(/−/g, '减')
      .replace(/-/g, '减')
      .replace(/\+/g, '加')
      .replace(/=/g, '等于')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function speak(text) {
    if (!voiceEnabled || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(cleanTextForSpeech(text));
      u.lang = 'zh-CN';
      u.rate = 1.0;
      u.pitch = 1.08;
      var voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      var zh = voices.find(function (v) { return /zh|cmn|Chinese/i.test(v.lang) && /Xiaoxiao|Huihui|Yaoyao|Ting-Ting|Female/i.test(v.name); })
        || voices.find(function (v) { return /zh|cmn/i.test(v.lang); });
      if (zh) u.voice = zh;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function tone(freq, dur, type, vol, delay) {
    var ctx = ensureCtx();
    if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.14, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function sfxClick() { tone(660, 0.08, 'triangle', 0.09); }
  function sfxDrop() { tone(520, 0.09, 'sine', 0.1); }
  function sfxCorrect() {
    tone(523.25, 0.14, 'triangle', 0.14, 0);
    tone(659.25, 0.14, 'triangle', 0.14, 0.09);
    tone(783.99, 0.24, 'triangle', 0.16, 0.18);
  }
  function sfxWrong() {
    tone(320, 0.16, 'sine', 0.11, 0);
    tone(260, 0.22, 'sine', 0.11, 0.12);
  }
  function sfxFanfare() {
    var notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach(function (n, i) {
      tone(n, i === 3 ? 0.4 : 0.14, 'triangle', 0.16, i * 0.11);
    });
  }

  root.MQ = root.MQ || {};
  root.MQ.audio = {
    setVoiceEnabled: setVoiceEnabled,
    isVoiceEnabled: isVoiceEnabled,
    playClip: playClip,
    speak: speak,
    stopAll: stopAll,
    sfxClick: sfxClick,
    sfxDrop: sfxDrop,
    sfxCorrect: sfxCorrect,
    sfxWrong: sfxWrong,
    sfxFanfare: sfxFanfare
  };
})(window);
