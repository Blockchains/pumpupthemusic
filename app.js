(() => {
  "use strict";

  // 1. NEVER-RESETTING SHARED VISITOR COUNTER (Abacus, same as billboardslots.com)
  const VISIT_MAX_KEY = "pumpupthemusic_visit_max";
  const VISIT_COUNTED_KEY = "pumpupthemusic_visit_counted";
  const VISIT_TIMEOUT_MS = 3500;
  const visitEl = document.getElementById("visitCount");

  function readStoredCount(k) {
    try { const n = Number(localStorage.getItem(k)); return Number.isFinite(n) && n > 0 ? n : 0; } catch { return 0; }
  }
  function writeStoredCount(k, n) {
    try { localStorage.setItem(k, String(n)); } catch { /* storage unavailable */ }
  }

  async function fetchAbacus(url) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), VISIT_TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
      if (!res.ok) throw new Error("counter unavailable");
      const value = (await res.json()).value;
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new Error("counter unavailable");
      return value;
    } finally {
      clearTimeout(timer);
    }
  }

  (async () => {
    let counted = false;
    try { counted = sessionStorage.getItem(VISIT_COUNTED_KEY) === "1"; } catch { /* storage unavailable */ }
    const action = counted ? "get" : "hit";
    let value = null;
    try {
      value = await fetchAbacus("https://abacus.jasoncameron.dev/" + action + "/pumpupthemusic.com/homepage");
    } catch {
      // Offline fallback: last known shared count (never lower than what this browser has seen)
      value = readStoredCount(VISIT_MAX_KEY);
    }
    if (!counted) { try { sessionStorage.setItem(VISIT_COUNTED_KEY, "1"); } catch { /* storage unavailable */ } }
    const shown = Math.max(value || 0, readStoredCount(VISIT_MAX_KEY));
    if (shown > 0) {
      writeStoredCount(VISIT_MAX_KEY, shown);
      if (visitEl) visitEl.textContent = shown.toLocaleString();
    }
  })();

  // 2. TOAST HELPER
  const toastEl = document.getElementById("toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  // 3. PUMP UP THE MUSIC ANTHEM + WEB AUDIO SYNTH + POP-AUTOPLAY + 3-LAYER VISUALIZER
  const TRACKS_META = {
    anthem: {
      title: "PUMP UP THE MUSIC",
      deckTitle: "PUMP UP THE MUSIC · OFFICIAL ANTHEM",
      sub: "Official Anthem",
      chip: "130 BPM · 256K MP3",
      bpm: 130,
      type: "mp3"
    },
    acid: {
      title: "ACID BASSLINE",
      deckTitle: "ACID BASSLINE · 128 BPM",
      sub: "Web Audio Synth",
      chip: "128 BPM · SYNTH",
      bpm: 128,
      type: "synth",
      bass: [55, 55, 0, 55, 65.41, 0, 73.42, 55, 55, 0, 82.41, 73.42, 65.41, 0, 55, 49],
      arp:  [220, 0, 261.63, 329.63, 0, 293.66, 261.63, 0, 220, 329.63, 0, 392, 329.63, 0, 293.66, 261.63],
      wave: "sawtooth",
      cutoff: 1300
    },
    rave: {
      title: "RAVE SYNTH",
      deckTitle: "RAVE SYNTH · 136 BPM",
      sub: "Web Audio Synth",
      chip: "136 BPM · SYNTH",
      bpm: 136,
      type: "synth",
      bass: [61.74, 0, 61.74, 61.74, 73.42, 0, 82.41, 0, 61.74, 0, 92.5, 82.41, 73.42, 61.74, 0, 55],
      arp:  [246.94, 293.66, 369.99, 493.88, 369.99, 293.66, 440, 369.99, 246.94, 369.99, 493.88, 587.33, 493.88, 369.99, 329.63, 293.66],
      wave: "sawtooth",
      cutoff: 1850
    },
    electro: {
      title: "INDIE ELECTRO",
      deckTitle: "INDIE ELECTRO · 122 BPM",
      sub: "Web Audio Synth",
      chip: "122 BPM · SYNTH",
      bpm: 122,
      type: "synth",
      bass: [49, 0, 49, 0, 65.41, 0, 73.42, 65.41, 55, 0, 55, 0, 73.42, 0, 65.41, 55],
      arp:  [196, 246.94, 293.66, 0, 329.63, 293.66, 246.94, 0, 220, 261.63, 329.63, 0, 392, 329.63, 293.66, 246.94],
      wave: "square",
      cutoff: 1050
    }
  };

  const BRAND_LOCKUP_HTML = '<span class="brand-lockup">PUMP <span class="bl-up">UP</span> THE <span class="bl-music">MUSIC</span></span>';
  const anthemAudio = document.getElementById("anthemAudio");
  const deckPlayBtn = document.getElementById("deckPlayBtn");
  const deckPlayIcon = document.getElementById("deckPlayIcon");
  const deckPlayLabel = document.getElementById("deckPlayLabel");
  const heroPlayBtn = document.getElementById("heroPlayBtn");
  const heroPlayIcon = document.getElementById("heroPlayIcon");
  const heroPlayText = document.getElementById("heroPlayText");
  const navAudioBtn = document.getElementById("navAudioBtn");
  const navAudioLabel = document.getElementById("navAudioLabel");
  const deckStatusBadge = document.getElementById("deckStatusBadge");
  const deckStatusText = document.getElementById("deckStatusText");
  const deckBpmReadout = document.getElementById("deckBpmReadout");
  const deckGrooveTitle = document.getElementById("deckGrooveTitle");
  const deckModeChip = document.getElementById("deckModeChip");
  const deckVolume = document.getElementById("deckVolume");
  const deckMuteBtn = document.getElementById("deckMuteBtn");
  const stepLeds = Array.from(document.querySelectorAll("#stepLeds span"));

  // Sticky Music Bar elements
  const musicBar = document.getElementById("musicBar");
  const unlockSoundPill = document.getElementById("unlockSoundPill");
  const barPlayBtn = document.getElementById("barPlayBtn");
  const barPlayIcon = document.getElementById("barPlayIcon");
  const barTrackTitle = document.getElementById("barTrackTitle");
  const barBpmPill = document.getElementById("barBpmPill");
  const barTrackSub = document.getElementById("barTrackSub");
  const barTimeReadout = document.getElementById("barTimeReadout");
  const barWaveWrap = document.getElementById("barWaveWrap");
  const barWaveCanvas = document.getElementById("barWaveCanvas");
  const barWaveCtx = barWaveCanvas ? barWaveCanvas.getContext("2d") : null;
  const barEqCanvas = document.getElementById("barEqCanvas");
  const barEqCtx = barEqCanvas ? barEqCanvas.getContext("2d") : null;
  const barMuteBtn = document.getElementById("barMuteBtn");
  const barVolume = document.getElementById("barVolume");

  let audioCtx = null;
  let synthGain = null;
  let mediaGain = null;
  let mediaSourceNode = null;
  let analyser = null;
  let freqData = null;
  let timeData = null;

  let currentTrackKey = "anthem";
  let isPlaying = false;
  let waitingForUnlock = false;
  let userExplicitlyPaused = false;
  let isMuted = false;
  let masterVol = 0.80;
  let stepIndex = 0;
  let stepTimer = null;
  let shockwaveEnergy = 0;

  function applyVolume() {
    const v = isMuted ? 0 : masterVol;
    if (anthemAudio) {
      anthemAudio.muted = isMuted;
      anthemAudio.volume = Math.max(0, Math.min(1, v));
    }
    if (mediaGain) mediaGain.gain.value = v;
    if (synthGain) synthGain.gain.value = v * 0.48;
    const pct = Math.round(masterVol * 100);
    if (deckVolume && Number(deckVolume.value) !== pct) deckVolume.value = String(pct);
    if (barVolume && Number(barVolume.value) !== pct) barVolume.value = String(pct);
    const icon = isMuted ? "🔇" : "🔊";
    if (deckMuteBtn) {
      deckMuteBtn.textContent = icon;
      deckMuteBtn.setAttribute("aria-pressed", String(isMuted));
    }
    if (barMuteBtn) {
      barMuteBtn.textContent = icon;
      barMuteBtn.setAttribute("aria-pressed", String(isMuted));
    }
  }

  function ensureAudioGraph() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audioCtx = new AC();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      timeData = new Uint8Array(analyser.fftSize);

      synthGain = audioCtx.createGain();
      mediaGain = audioCtx.createGain();
      synthGain.connect(analyser);
      mediaGain.connect(analyser);
      analyser.connect(audioCtx.destination);
      applyVolume();
    }
    if (anthemAudio && !mediaSourceNode && audioCtx) {
      try {
        mediaSourceNode = audioCtx.createMediaElementSource(anthemAudio);
        mediaSourceNode.connect(mediaGain);
      } catch {
        // Fallback: audio element plays directly if MediaElementSource cannot attach
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return true;
  }

  function triggerKick(time) {
    if (!audioCtx || !synthGain) return;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(155, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
    g.gain.setValueAtTime(0.95, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
    osc.connect(g);
    g.connect(synthGain);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  function triggerClap(time) {
    if (!audioCtx || !synthGain) return;
    const len = Math.floor(audioCtx.sampleRate * 0.12);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const bp = audioCtx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800;
    bp.Q.value = 1.1;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.45, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    src.connect(bp);
    bp.connect(g);
    g.connect(synthGain);
    src.start(time);
  }

  function triggerHat(time, open) {
    if (!audioCtx || !synthGain) return;
    const dur = open ? 0.14 : 0.045;
    const len = Math.floor(audioCtx.sampleRate * dur);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const hp = audioCtx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7200;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(open ? 0.2 : 0.13, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(synthGain);
    src.start(time);
  }

  function triggerSynth(time, freq, duration, wave, cutoff, gainLevel) {
    if (!audioCtx || !synthGain) return;
    const osc = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const g = audioCtx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, time);
    filter.type = "lowpass";
    filter.Q.value = 5.5;
    filter.frequency.setValueAtTime(cutoff * 1.6, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, cutoff * 0.35), time + duration);
    g.gain.setValueAtTime(gainLevel, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + duration);
    osc.connect(filter);
    filter.connect(g);
    g.connect(synthGain);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  function runSynthStep() {
    if (!isPlaying || !audioCtx || currentTrackKey === "anthem") return;
    const groove = TRACKS_META[currentTrackKey];
    if (!groove || groove.type !== "synth") return;
    const now = audioCtx.currentTime;
    const s = stepIndex % 16;
    if (s % 4 === 0) triggerKick(now);
    if (s === 4 || s === 12) triggerClap(now);
    if (s % 2 === 1) triggerHat(now, s % 4 === 2);
    const bassNote = groove.bass[s];
    if (bassNote > 0) triggerSynth(now, bassNote, 0.16, groove.wave, groove.cutoff, 0.36);
    const arpNote = groove.arp[s];
    if (arpNote > 0) triggerSynth(now, arpNote, 0.13, "triangle", 2800, 0.16);
    stepIndex = (stepIndex + 1) % 16;
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ":" + String(r).padStart(2, "0");
  }

  function syncAudioUI() {
    const meta = TRACKS_META[currentTrackKey] || TRACKS_META.anthem;
    const activePlay = isPlaying;

    if (deckPlayBtn) {
      deckPlayBtn.classList.toggle("playing", activePlay);
      deckPlayBtn.setAttribute("aria-pressed", String(activePlay));
    }
    if (deckPlayIcon) deckPlayIcon.textContent = activePlay ? "⏸" : "▶";
    if (deckPlayLabel) deckPlayLabel.textContent = activePlay ? "PAUSE ANTHEM" : "PLAY ANTHEM";
    if (heroPlayIcon) heroPlayIcon.textContent = activePlay ? "⏸" : "▶";
    if (heroPlayText) heroPlayText.textContent = activePlay ? "PAUSE ANTHEM" : "PUMP UP THE MUSIC";
    if (navAudioBtn) {
      navAudioBtn.classList.toggle("playing", activePlay);
      navAudioBtn.setAttribute("aria-pressed", String(activePlay));
    }
    if (navAudioLabel) navAudioLabel.textContent = activePlay ? "LIVE" : "PUMP";
    if (deckStatusBadge) deckStatusBadge.classList.toggle("active", activePlay || waitingForUnlock);
    if (deckStatusText) {
      deckStatusText.textContent = activePlay
        ? "LIVE PUMPING"
        : (waitingForUnlock ? "PULSE READY · TAP SOUND" : "DECK PAUSED");
    }
    if (deckBpmReadout) deckBpmReadout.textContent = meta.bpm + " BPM";
    if (deckGrooveTitle) {
      if (currentTrackKey === "anthem") deckGrooveTitle.innerHTML = BRAND_LOCKUP_HTML + " · OFFICIAL ANTHEM";
      else deckGrooveTitle.textContent = meta.deckTitle;
    }
    if (deckModeChip) deckModeChip.textContent = meta.chip;

    // Sticky Music Bar UI
    if (barPlayBtn) {
      barPlayBtn.classList.toggle("playing", activePlay);
      barPlayBtn.setAttribute("aria-pressed", String(activePlay));
    }
    if (barPlayIcon) barPlayIcon.textContent = activePlay ? "⏸" : "▶";
    if (barTrackTitle) {
      if (currentTrackKey === "anthem") barTrackTitle.innerHTML = BRAND_LOCKUP_HTML;
      else barTrackTitle.textContent = meta.title;
    }
    if (barBpmPill) barBpmPill.textContent = meta.bpm + " BPM";
    if (barTrackSub) barTrackSub.textContent = meta.sub;
    if (unlockSoundPill) unlockSoundPill.hidden = !waitingForUnlock;

    document.querySelectorAll(".groove-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.groove === currentTrackKey);
    });
    document.querySelectorAll(".bar-chip").forEach(b => {
      b.classList.toggle("active", b.dataset.groove === currentTrackKey);
    });
  }

  let isMutedAutoplay = false;

  function removeUnlockListeners() {
    window.removeEventListener("touchend", handleGlobalUnlock, true);
    window.removeEventListener("click", handleGlobalUnlock, true);
    window.removeEventListener("pointerup", handleGlobalUnlock, true);
    window.removeEventListener("keydown", handleGlobalUnlock, true);
  }

  function unlockWithSound() {
    if (!anthemAudio || userExplicitlyPaused) return;
    isMuted = false;
    ensureAudioGraph();
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    anthemAudio.muted = false;
    anthemAudio.volume = Math.max(0, Math.min(1, masterVol));
    if (mediaGain) mediaGain.gain.value = masterVol;
    if (synthGain) synthGain.gain.value = masterVol * 0.48;
    const p = anthemAudio.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        if (!anthemAudio.muted && !anthemAudio.paused) {
          isPlaying = true;
          isMutedAutoplay = false;
          waitingForUnlock = false;
          removeUnlockListeners();
          applyVolume();
          syncAudioUI();
        }
      }).catch(() => {
        // Keep unlock listeners armed until a qualifying user gesture succeeds
      });
    } else if (!anthemAudio.muted && !anthemAudio.paused) {
      isPlaying = true;
      isMutedAutoplay = false;
      waitingForUnlock = false;
      removeUnlockListeners();
      applyVolume();
      syncAudioUI();
    }
  }

  function handleGlobalUnlock(e) {
    if (!waitingForUnlock || userExplicitlyPaused) {
      removeUnlockListeners();
      return;
    }
    if (e && e.target && e.target.closest && e.target.closest("#deckPlayBtn, #heroPlayBtn, #navAudioBtn, #barPlayBtn, #deckMuteBtn, #barMuteBtn")) {
      return;
    }
    unlockWithSound();
  }

  function armGlobalUnlock() {
    waitingForUnlock = true;
    syncAudioUI();
    window.addEventListener("touchend", handleGlobalUnlock, { capture: true, passive: true });
    window.addEventListener("click", handleGlobalUnlock, { capture: true, passive: true });
    window.addEventListener("pointerup", handleGlobalUnlock, { capture: true, passive: true });
    window.addEventListener("keydown", handleGlobalUnlock, { capture: true });
  }

  function startPlayback(isAutoAttempt) {
    userExplicitlyPaused = false;
    clearInterval(stepTimer);
    stepTimer = null;

    if (currentTrackKey === "anthem") {
      if (!anthemAudio) return;
      ensureAudioGraph();
      if (!isAutoAttempt) isMuted = false;
      anthemAudio.muted = isMuted;
      anthemAudio.volume = isMuted ? 0 : Math.max(0, Math.min(1, masterVol));
      if (mediaGain) mediaGain.gain.value = isMuted ? 0 : masterVol;
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      const playPromise = anthemAudio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise.then(() => {
          if (!anthemAudio.muted && !anthemAudio.paused) {
            isPlaying = true;
            isMutedAutoplay = false;
            waitingForUnlock = false;
            removeUnlockListeners();
            applyVolume();
            syncAudioUI();
          }
        }).catch(() => {
          if (isAutoAttempt) {
            isMutedAutoplay = true;
            anthemAudio.muted = true;
            const mp = anthemAudio.play();
            if (mp && typeof mp.then === "function") {
              mp.then(() => {
                isPlaying = false;
                armGlobalUnlock();
              }).catch(() => {
                isPlaying = false;
                armGlobalUnlock();
              });
            } else {
              isPlaying = false;
              armGlobalUnlock();
            }
          } else {
            isPlaying = false;
            syncAudioUI();
          }
        });
      } else {
        isPlaying = !anthemAudio.paused && !anthemAudio.muted;
        isMutedAutoplay = false;
        waitingForUnlock = false;
        removeUnlockListeners();
        syncAudioUI();
      }
    } else {
      if (anthemAudio && !anthemAudio.paused) anthemAudio.pause();
      if (!ensureAudioGraph()) {
        showToast("Web Audio unavailable in this browser.");
        return;
      }
      isPlaying = true;
      waitingForUnlock = false;
      removeUnlockListeners();
      const groove = TRACKS_META[currentTrackKey];
      const stepMs = (60 / groove.bpm / 4) * 1000;
      runSynthStep();
      stepTimer = setInterval(runSynthStep, stepMs);
      syncAudioUI();
    }
  }

  function stopPlayback() {
    userExplicitlyPaused = true;
    waitingForUnlock = false;
    removeUnlockListeners();
    isPlaying = false;
    clearInterval(stepTimer);
    stepTimer = null;
    if (anthemAudio && !anthemAudio.paused) anthemAudio.pause();
    syncAudioUI();
  }

  function togglePlayback() {
    if (waitingForUnlock || isMutedAutoplay) {
      unlockWithSound();
      return;
    }
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback(false);
    }
  }

  function selectTrack(key) {
    if (!TRACKS_META[key]) return;
    currentTrackKey = key;
    syncAudioUI();
    startPlayback(false);
  }

  [deckPlayBtn, heroPlayBtn, navAudioBtn, barPlayBtn].forEach(btn => {
    if (btn) btn.addEventListener("click", togglePlayback);
  });

  if (unlockSoundPill) {
    unlockSoundPill.addEventListener("click", (e) => {
      e.stopPropagation();
      waitingForUnlock = false;
      removeUnlockListeners();
      startPlayback(false);
    });
  }

  document.querySelectorAll(".groove-btn, .bar-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      selectTrack(btn.dataset.groove);
    });
  });

  [deckVolume, barVolume].forEach(slider => {
    if (!slider) return;
    slider.addEventListener("input", () => {
      masterVol = Number(slider.value) / 100;
      if (masterVol > 0 && isMuted) isMuted = false;
      applyVolume();
    });
  });

  [deckMuteBtn, barMuteBtn].forEach(btn => {
    if (!btn) return;
    btn.addEventListener("click", () => {
      if (waitingForUnlock || isMutedAutoplay) {
        unlockWithSound();
        return;
      }
      isMuted = !isMuted;
      applyVolume();
    });
  });

  function playTrackPreview(notes) {
    if (!ensureAudioGraph()) return;
    const now = audioCtx.currentTime;
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.14;
      triggerSynth(t, freq, 0.18, "sawtooth", 1900, 0.25);
      if (idx % 2 === 0) triggerKick(t);
    });
  }

  // Interactive Shockwave Trigger (fired on ⚡ PUMP +1)
  const ripples = [];
  function spawnRipple(x, y, color, maxR) {
    ripples.push({ x, y, r: 6, maxR: maxR || 110, alpha: 0.95, color: color || "#C8FF00" });
    if (ripples.length > 26) ripples.shift();
  }

  function triggerShockwave() {
    shockwaveEnergy = 1.0;
    if (musicBar) {
      musicBar.classList.remove("shockwave");
      void musicBar.offsetWidth;
      musicBar.classList.add("shockwave");
    }
    if (vizCanvas) {
      spawnRipple(vizCanvas.width * 0.5, vizCanvas.height * 0.5, "#C8FF00", vizCanvas.width * 0.45);
      spawnRipple(vizCanvas.width * 0.5, vizCanvas.height * 0.5, "#FF2A85", vizCanvas.width * 0.32);
    }
  }

  // Pre-generate 64 deterministic club waveform bar heights for the Sticky Music Bar progress wave
  const BAR_WAVE_COUNT = 64;
  const barWaveProfile = Array.from({ length: BAR_WAVE_COUNT }, (_, i) => {
    const p = i / (BAR_WAVE_COUNT - 1);
    const dropBoost = p >= 0.48 && p <= 0.88 ? 1.25 : 0.88;
    const base = 0.28 + 0.55 * Math.abs(Math.sin(i * 0.55 + 0.4)) * (0.65 + 0.35 * Math.cos(i * 1.15));
    return Math.min(1, base * dropBoost);
  });

  // Hero Visualizer Canvas Interaction (Hover Ripples + Click/Drag Scrub)
  const vizCanvas = document.getElementById("visualizerCanvas");
  const vizCtx = vizCanvas ? vizCanvas.getContext("2d") : null;
  let vizHoverX = -1;
  let vizHoverY = -1;
  let vizPointerDown = false;
  let lastRippleMs = 0;

  function scrubAnthemToRatio(ratio) {
    const clamped = Math.max(0, Math.min(0.998, ratio));
    if (currentTrackKey === "anthem" && anthemAudio) {
      const dur = Number.isFinite(anthemAudio.duration) && anthemAudio.duration > 0 ? anthemAudio.duration : 30;
      anthemAudio.currentTime = clamped * dur;
      if (!isPlaying) startPlayback(false);
    } else {
      // In synth mode, clicking spawns an interactive neon synth accent
      if (!isPlaying) startPlayback(false);
      else if (audioCtx) {
        const freq = 220 * Math.pow(2, clamped * 1.5);
        triggerSynth(audioCtx.currentTime, freq, 0.16, "sawtooth", 2600, 0.22);
      }
    }
  }

  if (vizCanvas) {
    const getCanvasCoords = (e) => {
      const rect = vizCanvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * vizCanvas.width;
      const y = ((e.clientY - rect.top) / rect.height) * vizCanvas.height;
      return { x, y, ratio: (e.clientX - rect.left) / rect.width };
    };

    vizCanvas.addEventListener("pointermove", (e) => {
      const pt = getCanvasCoords(e);
      vizHoverX = pt.x;
      vizHoverY = pt.y;
      const now = performance.now();
      if (now - lastRippleMs > 48) {
        lastRippleMs = now;
        const col = pt.ratio < 0.38 ? "#C8FF00" : (pt.ratio < 0.72 ? "#FF2A85" : "#8B3DFF");
        spawnRipple(pt.x, pt.y, col, 64);
      }
      if (vizPointerDown) scrubAnthemToRatio(pt.ratio);
    });

    vizCanvas.addEventListener("pointerdown", (e) => {
      vizPointerDown = true;
      const pt = getCanvasCoords(e);
      vizHoverX = pt.x;
      vizHoverY = pt.y;
      spawnRipple(pt.x, pt.y, "#C8FF00", 120);
      scrubAnthemToRatio(pt.ratio);
    });

    window.addEventListener("pointerup", () => {
      vizPointerDown = false;
    });

    vizCanvas.addEventListener("pointerleave", () => {
      vizHoverX = -1;
      vizHoverY = -1;
    });
  }

  // Sticky Music Bar Waveform Scrubbing
  let barWaveDragging = false;
  function handleBarWavePointer(e) {
    if (!barWaveWrap) return;
    const rect = barWaveWrap.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    scrubAnthemToRatio(ratio);
  }
  if (barWaveWrap) {
    barWaveWrap.addEventListener("pointerdown", (e) => {
      barWaveDragging = true;
      handleBarWavePointer(e);
    });
    window.addEventListener("pointermove", (e) => {
      if (barWaveDragging) handleBarWavePointer(e);
    });
    window.addEventListener("pointerup", () => {
      barWaveDragging = false;
    });
  }

  // 60fps Master Visualizer Loop (Hero Soundwave + EQ Spectrum + Sticky Bar 16-bar EQ + Animated Waveform Progress)
  const HERO_BARS = 48;
  const peakCaps = new Float32Array(HERO_BARS);
  const startTimeMs = performance.now();

  function drawAllVisualizers(nowMs) {
    requestAnimationFrame(drawAllVisualizers);

    const meta = TRACKS_META[currentTrackKey] || TRACKS_META.anthem;
    const elapsedSec = (nowMs - startTimeMs) / 1000;
    const beatsPerSec = meta.bpm / 60;
    const beatPos = elapsedSec * beatsPerSec;
    const beatFrac = beatPos % 1;
    // Punchy 128 BPM kick envelope (peaks sharply on every beat!)
    const synthKick = Math.pow(Math.max(0, 1 - beatFrac * 2.3), 2.1);

    // Decay shockwave
    shockwaveEnergy *= 0.91;

    // Check if live FFT audio is actively flowing
    let hasLiveFft = false;
    if (isPlaying && analyser && freqData && timeData && audioCtx && audioCtx.state === "running") {
      analyser.getByteFrequencyData(freqData);
      analyser.getByteTimeDomainData(timeData);
      let sum = 0;
      for (let i = 0; i < 24; i++) sum += freqData[i];
      hasLiveFft = sum > 10;
    }

    // Compute normalized spectrum array (48 bins) + bass energy
    const spec = new Float32Array(HERO_BARS);
    let bassAccum = 0;
    for (let i = 0; i < HERO_BARS; i++) {
      let val;
      if (hasLiveFft) {
        const idx = Math.min(freqData.length - 1, Math.floor((i / HERO_BARS) * (freqData.length * 0.82)));
        val = freqData[idx] / 255;
      } else {
        // Locked 128 BPM neon pulse from millisecond 0 (subtle if explicitly paused, pumping if autoplay-ready/live)
        const amp = userExplicitlyPaused ? 0.24 : 0.88;
        const lowWeight = Math.max(0.25, 1 - (i / HERO_BARS) * 0.65);
        const wave = 0.5 + 0.5 * Math.sin(elapsedSec * 5.2 + i * 0.36) * Math.cos(elapsedSec * 2.1 - i * 0.14);
        val = Math.min(1, (0.14 + synthKick * 0.62 * lowWeight + wave * 0.32) * amp);
      }
      val = Math.min(1, val + shockwaveEnergy * 0.38);
      spec[i] = val;
      if (i < 8) bassAccum += val;
    }

    const bassEnergy = Math.min(1, (bassAccum / 8) * 1.15 + shockwaveEnergy * 0.45);
    document.documentElement.style.setProperty("--beat-energy", bassEnergy.toFixed(3));

    // Animate Step LEDs in sync with BPM
    if (!userExplicitlyPaused) {
      const ledIdx = Math.floor(beatPos * 2) % 8;
      const onDownbeat = Math.floor(beatPos * 2) % 2 === 0;
      stepLeds.forEach((led, i) => {
        led.classList.toggle("lit", i === ledIdx && !onDownbeat);
        led.classList.toggle("lit-accent", i === ledIdx && onDownbeat);
      });
    } else {
      stepLeds.forEach(led => led.classList.remove("lit", "lit-accent"));
    }

    // --- LAYER 1: HERO DUAL-LAYER SOUNDWAVE & NEON EQ SPECTRUM CANVAS ---
    if (vizCtx && vizCanvas) {
      const W = vizCanvas.width;
      const H = vizCanvas.height;
      vizCtx.fillStyle = "rgba(6, 6, 12, 0.36)";
      vizCtx.fillRect(0, 0, W, H);

      // Pulsing radial bass ring behind center
      const ringR = 36 + bassEnergy * 74;
      const ringGrad = vizCtx.createRadialGradient(W * 0.5, H * 0.52, 6, W * 0.5, H * 0.52, ringR * 1.5);
      ringGrad.addColorStop(0, "rgba(200, 255, 0, " + (0.06 + bassEnergy * 0.16).toFixed(3) + ")");
      ringGrad.addColorStop(0.55, "rgba(255, 42, 133, " + (0.05 + bassEnergy * 0.14).toFixed(3) + ")");
      ringGrad.addColorStop(1, "rgba(6, 6, 12, 0)");
      vizCtx.fillStyle = ringGrad;
      vizCtx.fillRect(0, 0, W, H);

      vizCtx.beginPath();
      vizCtx.arc(W * 0.5, H * 0.52, ringR, 0, Math.PI * 2);
      vizCtx.strokeStyle = "rgba(200, 255, 0, " + (0.14 + bassEnergy * 0.32).toFixed(3) + ")";
      vizCtx.lineWidth = 1.5 + bassEnergy * 2;
      vizCtx.stroke();

      // 48 Neon Spectrum Bars with hover boost & peak-hold caps
      const padX = 18;
      const barStep = (W - padX * 2) / HERO_BARS;
      const barW = Math.max(4, barStep - 3);
      for (let i = 0; i < HERO_BARS; i++) {
        const x = padX + i * barStep;
        let boost = 0;
        if (vizHoverX >= 0) {
          const dist = Math.abs(vizHoverX - (x + barW * 0.5));
          if (dist < 46) boost = (1 - dist / 46) * 0.28;
        }
        const norm = Math.min(1, spec[i] + boost);
        if (norm > peakCaps[i]) peakCaps[i] = norm;
        else peakCaps[i] = Math.max(norm, peakCaps[i] - 0.012);

        const bh = Math.max(6, norm * (H - 64));
        const y = H - 22 - bh;
        const t = i / (HERO_BARS - 1);
        const grad = vizCtx.createLinearGradient(x, y, x, H - 22);
        if (t < 0.36) {
          grad.addColorStop(0, "#C8FF00");
          grad.addColorStop(1, "rgba(200, 255, 0, 0.12)");
        } else if (t < 0.7) {
          grad.addColorStop(0, "#FF2A85");
          grad.addColorStop(1, "rgba(255, 42, 133, 0.12)");
        } else {
          grad.addColorStop(0, "#8B3DFF");
          grad.addColorStop(1, "rgba(139, 61, 255, 0.14)");
        }
        vizCtx.fillStyle = grad;
        vizCtx.beginPath();
        if (vizCtx.roundRect) vizCtx.roundRect(x, y, barW, bh, [4, 4, 0, 0]);
        else vizCtx.rect(x, y, barW, bh);
        vizCtx.fill();

        // Peak-hold cap
        const capY = H - 22 - Math.max(6, peakCaps[i] * (H - 64)) - 4;
        vizCtx.fillStyle = boost > 0.1 ? "#C8FF00" : "rgba(255, 255, 255, 0.9)";
        vizCtx.fillRect(x, capY, barW, 2.2);
      }

      // Mirrored Glowing Neon Waveform Ribbon across center
      const midY = H * 0.44;
      const samples = 96;
      vizCtx.save();
      vizCtx.lineWidth = 2.4;
      vizCtx.shadowBlur = 14;
      vizCtx.shadowColor = "#C8FF00";
      const waveGrad = vizCtx.createLinearGradient(0, 0, W, 0);
      waveGrad.addColorStop(0, "#C8FF00");
      waveGrad.addColorStop(0.5, "#FF2A85");
      waveGrad.addColorStop(1, "#8B3DFF");
      vizCtx.strokeStyle = waveGrad;
      vizCtx.beginPath();
      for (let i = 0; i < samples; i++) {
        const px = (i / (samples - 1)) * W;
        let v;
        if (hasLiveFft) {
          const ti = Math.floor((i / samples) * timeData.length);
          v = (timeData[ti] - 128) / 128;
        } else {
          const amp = (userExplicitlyPaused ? 0.15 : 0.45) + bassEnergy * 0.42;
          v = (Math.sin(i * 0.28 + elapsedSec * 9.5) * 0.55 + Math.sin(i * 0.62 - elapsedSec * 14) * 0.35) * amp;
        }
        const py = midY + v * (32 + bassEnergy * 24);
        if (i === 0) vizCtx.moveTo(px, py);
        else vizCtx.lineTo(px, py);
      }
      vizCtx.stroke();

      // Subtle mirrored echo ribbon
      vizCtx.globalAlpha = 0.36;
      vizCtx.lineWidth = 1.4;
      vizCtx.shadowColor = "#FF2A85";
      vizCtx.beginPath();
      for (let i = 0; i < samples; i++) {
        const px = (i / (samples - 1)) * W;
        let v;
        if (hasLiveFft) {
          const ti = Math.floor((i / samples) * timeData.length);
          v = -((timeData[ti] - 128) / 128);
        } else {
          const amp = (userExplicitlyPaused ? 0.12 : 0.38) + bassEnergy * 0.35;
          v = -(Math.sin(i * 0.28 + elapsedSec * 9.5) * 0.5 + Math.cos(i * 0.5 - elapsedSec * 11) * 0.3) * amp;
        }
        const py = midY + v * (24 + bassEnergy * 20);
        if (i === 0) vizCtx.moveTo(px, py);
        else vizCtx.lineTo(px, py);
      }
      vizCtx.stroke();
      vizCtx.restore();

      // Interactive Neon Ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 3.2;
        rp.alpha *= 0.92;
        if (rp.alpha < 0.03 || rp.r > rp.maxR) {
          ripples.splice(i, 1);
          continue;
        }
        vizCtx.save();
        vizCtx.globalAlpha = rp.alpha;
        vizCtx.strokeStyle = rp.color;
        vizCtx.lineWidth = 2;
        vizCtx.beginPath();
        vizCtx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        vizCtx.stroke();
        vizCtx.restore();
      }

      // Playhead line for Anthem MP3
      if (currentTrackKey === "anthem" && anthemAudio) {
        const dur = Number.isFinite(anthemAudio.duration) && anthemAudio.duration > 0 ? anthemAudio.duration : 30;
        const prog = Math.max(0, Math.min(1, anthemAudio.currentTime / dur));
        const px = padX + prog * (W - padX * 2);
        vizCtx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        vizCtx.lineWidth = 1.5;
        vizCtx.beginPath();
        vizCtx.moveTo(px, 32);
        vizCtx.lineTo(px, H - 22);
        vizCtx.stroke();
      }

      // Hover scrub laser line
      if (vizHoverX >= 0) {
        vizCtx.strokeStyle = "rgba(200, 255, 0, 0.65)";
        vizCtx.lineWidth = 1;
        vizCtx.setLineDash([4, 4]);
        vizCtx.beginPath();
        vizCtx.moveTo(vizHoverX, 30);
        vizCtx.lineTo(vizHoverX, H - 22);
        vizCtx.stroke();
        vizCtx.setLineDash([]);
      }
    }

    // --- LAYER 2: STICKY MUSIC BAR 16-BAR MINI NEON EQUALIZER ---
    if (barEqCtx && barEqCanvas) {
      const EW = barEqCanvas.width;
      const EH = barEqCanvas.height;
      barEqCtx.clearRect(0, 0, EW, EH);
      const eqBars = 16;
      const step = EW / eqBars;
      for (let i = 0; i < eqBars; i++) {
        const sIdx = Math.min(HERO_BARS - 1, Math.floor((i / eqBars) * HERO_BARS));
        const h = Math.max(3, spec[sIdx] * (EH - 2));
        const t = i / (eqBars - 1);
        barEqCtx.fillStyle = t < 0.4 ? "#C8FF00" : (t < 0.75 ? "#FF2A85" : "#8B3DFF");
        barEqCtx.fillRect(i * step + 1, EH - h, Math.max(2, step - 2), h);
      }
    }

    // --- LAYER 3: STICKY MUSIC BAR ANIMATED WAVEFORM PROGRESS BAR ---
    if (barWaveCtx && barWaveCanvas) {
      const WW = barWaveCanvas.width;
      const WH = barWaveCanvas.height;
      barWaveCtx.clearRect(0, 0, WW, WH);

      let progress = 0;
      if (currentTrackKey === "anthem" && anthemAudio) {
        const dur = Number.isFinite(anthemAudio.duration) && anthemAudio.duration > 0 ? anthemAudio.duration : 30;
        progress = Math.max(0, Math.min(1, anthemAudio.currentTime / dur));
        if (barTimeReadout) {
          barTimeReadout.textContent = formatTime(anthemAudio.currentTime) + " / " + formatTime(dur);
        }
      } else {
        progress = (elapsedSec * 0.12) % 1;
        if (barTimeReadout) {
          barTimeReadout.textContent = "LIVE · " + meta.bpm + " BPM";
        }
      }

      const step = WW / BAR_WAVE_COUNT;
      const bw = Math.max(2, step - 2);
      for (let i = 0; i < BAR_WAVE_COUNT; i++) {
        const p = i / (BAR_WAVE_COUNT - 1);
        const sIdx = Math.min(HERO_BARS - 1, Math.floor(p * HERO_BARS));
        const liveBounce = 0.72 + spec[sIdx] * 0.45;
        const h = Math.max(4, Math.min(WH - 4, barWaveProfile[i] * liveBounce * (WH - 6)));
        const y = (WH - h) * 0.5;
        const played = p <= progress;
        if (played) {
          barWaveCtx.fillStyle = p < 0.55 ? "#C8FF00" : "#FF2A85";
        } else {
          barWaveCtx.fillStyle = "rgba(164, 168, 194, 0.28)";
        }
        barWaveCtx.fillRect(i * step + 1, y, bw, h);
      }

      // Playhead glow cursor
      const cx = progress * WW;
      barWaveCtx.fillStyle = "#FFFFFF";
      barWaveCtx.fillRect(Math.max(0, Math.min(WW - 2, cx - 1)), 2, 2, WH - 4);
    }
  }

  // Initialize volume, UI, 60fps visualizer, and attempt pop-autoplay on load + pageshow!
  applyVolume();
  syncAudioUI();
  requestAnimationFrame(drawAllVisualizers);
  startPlayback(true);
  ["load", "pageshow"].forEach(evt => {
    window.addEventListener(evt, () => {
      if (!isPlaying && !userExplicitlyPaused && currentTrackKey === "anthem") {
        startPlayback(true);
      }
    });
  });


  // 4. COPY HELPERS
  function fallbackCopy(text, label) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch {}
    document.body.removeChild(ta);
    showToast(label || "Copied to clipboard!");
  }

  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(label || "Copied to clipboard!"),
        () => fallbackCopy(text, label)
      );
    } else {
      fallbackCopy(text, label);
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function lsGet(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); } catch { return fallback; }
  }
  function lsSet(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  // Screen shockwave rings (Declaration pledge)
  function screenShockwave(x, y) {
    [false, true].forEach(alt => {
      const ring = document.createElement("div");
      ring.className = "shock-ring" + (alt ? " alt" : "");
      ring.style.left = x + "px";
      ring.style.top = y + "px";
      document.body.appendChild(ring);
      setTimeout(() => ring.remove(), 1200);
    });
    triggerShockwave();
  }

  // 5. MACHINE VERSUS MOVEMENT — PICK A SIDE
  const versusMachine = document.getElementById("versusMachine");
  const versusMovement = document.getElementById("versusMovement");
  const versusStatus = document.getElementById("versusStatus");
  function pickSide(side) {
    const movement = side === "movement";
    if (versusMovement) { versusMovement.classList.toggle("picked", movement); versusMovement.setAttribute("aria-pressed", String(movement)); }
    if (versusMachine) { versusMachine.classList.toggle("picked", !movement); versusMachine.setAttribute("aria-pressed", String(!movement)); }
    if (versusStatus) versusStatus.textContent = movement ? "YOUR SIDE: THE MOVEMENT" : "THE MACHINE LOSES. THE CROWD DECIDES.";
    if (!movement) showToast("Pick the movement. Fans choose. Indie wins.");
  }
  if (versusMachine) versusMachine.addEventListener("click", () => pickSide("machine"));
  if (versusMovement) versusMovement.addEventListener("click", () => { pickSide("movement"); triggerShockwave(); });

  // 6. THE ENGINE — FIVE MOVES, NEVER ENDING
  const engineSteps = Array.from(document.querySelectorAll(".engine-step"));
  const engineFill = document.getElementById("engineCycleFill");
  let engineIdx = 0;
  let engineTimer = null;
  let enginePausedUntil = 0;
  function setEngine(i) {
    engineIdx = i % engineSteps.length;
    engineSteps.forEach((el, k) => {
      el.classList.toggle("active", k === engineIdx);
      el.classList.toggle("done", k < engineIdx);
    });
    if (engineFill) engineFill.style.width = ((engineIdx + 1) / engineSteps.length * 100) + "%";
  }
  engineSteps.forEach((el, k) => el.addEventListener("click", () => {
    setEngine(k);
    enginePausedUntil = Date.now() + 8000;
  }));
  if (engineSteps.length) {
    setEngine(0);
    engineTimer = setInterval(() => {
      if (Date.now() < enginePausedUntil || document.hidden) return;
      setEngine(engineIdx + 1);
    }, 2200);
  }

  // 7. WAYS IN — RANK SELECTOR
  const RANKS = {
    pumper: { name: "PUMPER", tag: "RANK 01", perks: ["Stream and share", "Join the crowd", "Use the Pump Lab"], cta: ["#pump-lab", "OPEN THE PUMP LAB"] },
    selector: { name: "SELECTOR", tag: "RANK 02", perks: ["Vote on tracks", "Vote on budgets", "Propose rules"], cta: ["#constitution", "PROPOSE A RULE"] },
    scout: { name: "SCOUT", tag: "RANK 03", perks: ["Nominate artists", "Earn public credit", "Climb the board"], cta: ["#engine", "SEE THE ENGINE"] },
    steward: { name: "STEWARD", tag: "RANK 04", perks: ["Stand for election", "Execute decisions", "Sign off the ledger"], cta: ["#declaration", "READ THE DECLARATION"] }
  };
  const rankCards = Array.from(document.querySelectorAll(".role-card[data-rank]"));
  const rankPanel = document.getElementById("rankPanel");
  let currentRank = "pumper";
  function renderRank(key) {
    const r = RANKS[key] || RANKS.pumper;
    currentRank = RANKS[key] ? key : "pumper";
    rankCards.forEach(c => {
      const on = c.dataset.rank === currentRank;
      c.classList.toggle("active", on);
      c.setAttribute("aria-selected", String(on));
    });
    if (!rankPanel) return;
    rankPanel.innerHTML =
      '<div class="role-panel-grid"><div>' +
      '<span class="role-tag">' + r.tag + '</span>' +
      '<h3>' + r.name + '</h3>' +
      '<ul class="rank-perks">' + r.perks.map(p => '<li>' + p + '</li>').join("") + '</ul>' +
      '<div class="rank-actions">' +
      '<a class="btn btn-primary" href="' + r.cta[0] + '">' + r.cta[1] + '</a>' +
      '<button type="button" class="btn btn-outline" id="rankPosterBtn">MAKE MY ' + r.name + ' POSTER</button>' +
      '</div></div></div>';
    const pb = document.getElementById("rankPosterBtn");
    if (pb) pb.addEventListener("click", () => {
      setLabRank(currentRank);
      const lab = document.getElementById("pump-lab");
      if (lab) lab.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
  rankCards.forEach(c => c.addEventListener("click", () => renderRank(c.dataset.rank)));
  renderRank("pumper");

  // 8. THE DECLARATION — SIGN & PLEDGE COUNTER
  const PLEDGE_KEY = "pumpupthemusic_pledges_v1";
  const SIGNED_KEY = "pumpupthemusic_signed_v1";
  const pledgeBtn = document.getElementById("pledgeBtn");
  const pledgeName = document.getElementById("pledgeName");
  const pledgeCount = document.getElementById("pledgeCount");
  const pledgeStatus = document.getElementById("pledgeStatus");
  const declItems = Array.from(document.querySelectorAll(".declaration-grid li"));
  let pledges = parseInt(lsGet(PLEDGE_KEY, 0), 10) || 0;
  function showSigned(signed) {
    if (pledgeCount) pledgeCount.textContent = pledges.toLocaleString();
    if (signed) {
      declItems.forEach(li => li.classList.add("signed"));
      if (pledgeBtn) pledgeBtn.textContent = "✓ DECLARATION SIGNED · PUMP IT AGAIN";
    }
  }
  showSigned(lsGet(SIGNED_KEY, null));
  if (pledgeBtn) pledgeBtn.addEventListener("click", (e) => {
    pledges += 1;
    lsSet(PLEDGE_KEY, pledges);
    const name = pledgeName && pledgeName.value.trim() ? pledgeName.value.trim() : "";
    lsSet(SIGNED_KEY, { name, at: Date.now() });
    showSigned(true);
    if (pledgeCount) {
      pledgeCount.classList.remove("bump");
      void pledgeCount.offsetWidth;
      pledgeCount.classList.add("bump");
    }
    if (pledgeStatus) pledgeStatus.textContent = (name ? name + ", you" : "You") + " signed the Declaration. The crowd decides. Pump up the music.";
    const rect = pledgeBtn.getBoundingClientRect();
    screenShockwave(e.clientX || rect.left + rect.width / 2, e.clientY || rect.top + rect.height / 2);
    showToast("Declaration signed. Welcome to the crowd!");
  });

  // 9. TREASURY — VISUAL BREAKDOWN + ROYALTY POOL ALLOCATOR
  const SPLIT = [
    { name: "Marketing", pct: 30, color: "#C8FF00", out: "allocMarketing" },
    { name: "Content", pct: 25, color: "#FF2A85", out: "allocContent" },
    { name: "Production", pct: 20, color: "#8B3DFF", out: "allocProduction" },
    { name: "Live events", pct: 15, color: "#00E5FF", out: "allocLive" },
    { name: "Artist support", pct: 10, color: "#FFB800", out: "allocSupport" }
  ];
  const donut = document.getElementById("treasuryDonut");
  let donutProgress = 0;
  function drawDonut(p) {
    if (!donut) return;
    const ctx = donut.getContext("2d");
    const W = donut.width, H = donut.height, cx = W / 2, cy = H / 2;
    const R = W * 0.44, inner = W * 0.31;
    ctx.clearRect(0, 0, W, H);
    let start = -Math.PI / 2;
    const totalSweep = Math.PI * 2 * p;
    let drawn = 0;
    SPLIT.forEach(s => {
      const sweep = Math.PI * 2 * s.pct / 100;
      const visible = Math.max(0, Math.min(sweep, totalSweep - drawn));
      if (visible > 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, R, start, start + visible - 0.02);
        ctx.arc(cx, cy, inner, start + visible - 0.02, start, true);
        ctx.closePath();
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 18;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      drawn += sweep;
      start += sweep;
    });
  }
  if (donut) {
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      drawDonut(1);
    } else {
      drawDonut(0);
      const io = new IntersectionObserver(entries => {
        if (entries.some(en => en.isIntersecting)) {
          io.disconnect();
          const t0 = performance.now();
          const step = (t) => {
            donutProgress = Math.min(1, (t - t0) / 1200);
            drawDonut(1 - Math.pow(1 - donutProgress, 3));
            if (donutProgress < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }
      }, { threshold: 0.3 });
      io.observe(donut);
    }
  }
  const royaltyInput = document.getElementById("royaltyInput");
  function fmtAmount(n) {
    return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  function updateAllocation() {
    const raw = royaltyInput ? royaltyInput.value.replace(/[, £$€]/g, "").trim() : "";
    const val = raw === "" ? NaN : Number(raw);
    const ok = Number.isFinite(val) && val >= 0 && raw !== "";
    SPLIT.forEach(s => {
      const el = document.getElementById(s.out);
      if (el) el.textContent = ok ? fmtAmount(val * s.pct / 100) : "—";
    });
    const tot = document.getElementById("allocTotal");
    if (tot) tot.textContent = ok ? fmtAmount(val) : "—";
  }
  if (royaltyInput) {
    royaltyInput.value = "";
    royaltyInput.addEventListener("input", updateAllocation);
  }
  updateAllocation();

  // 10. CONSTITUTION READER
  const ARTICLES = [
    ["ARTICLE I", "The crowd decides", "Authority belongs to the community, never one group."],
    ["ARTICLE II", "Open proposals", "Anyone can propose. Every proposal is debated in public."],
    ["ARTICLE III", "Capped power", "Voting weight is capped so no whale drowns the rest."],
    ["ARTICLE IV", "Clean hands", "No one votes on their own tracks. Conflicts are public."],
    ["ARTICLE V", "Public money", "Every payment is published on the ledger."],
    ["ARTICLE VI", "Real listeners", "Bots and manufactured numbers are banned."],
    ["ARTICLE VII", "Artist freedom", "Artists keep their rights and choose their agreements."],
    ["ARTICLE VIII", "Rotating stewards", "Limited terms, elected by the crowd."],
    ["ARTICLE IX", "Amendments", "Changed by community vote, in the open."]
  ];
  let articleIdx = 0;
  const articleTabs = Array.from(document.querySelectorAll(".article-tab"));
  const articleAll = document.getElementById("articleAll");
  if (articleAll) {
    articleAll.innerHTML = ARTICLES.map((a, i) =>
      '<button type="button" class="article-mini' + (i === 0 ? " active" : "") + '" data-article="' + i + '"><span>' + a[0] + '</span><strong>' + a[1] + '</strong></button>'
    ).join("");
  }
  function showArticle(i) {
    articleIdx = (i + ARTICLES.length) % ARTICLES.length;
    const a = ARTICLES[articleIdx];
    const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    set("articleLabel", a[0]);
    set("articleTitle", a[1]);
    set("articleText", a[2]);
    set("articlePos", (articleIdx + 1) + " / " + ARTICLES.length);
    articleTabs.forEach((t, k) => { t.classList.toggle("active", k === articleIdx); t.setAttribute("aria-selected", String(k === articleIdx)); });
    document.querySelectorAll(".article-mini").forEach((t, k) => t.classList.toggle("active", k === articleIdx));
  }
  articleTabs.forEach(t => t.addEventListener("click", () => showArticle(parseInt(t.dataset.article, 10))));
  if (articleAll) articleAll.addEventListener("click", (e) => {
    const b = e.target.closest(".article-mini");
    if (b) showArticle(parseInt(b.dataset.article, 10));
  });
  const articlePrev = document.getElementById("articlePrev");
  const articleNext = document.getElementById("articleNext");
  if (articlePrev) articlePrev.addEventListener("click", () => showArticle(articleIdx - 1));
  if (articleNext) articleNext.addEventListener("click", () => showArticle(articleIdx + 1));
  showArticle(0);

  // 11. OPEN PROPOSALS (localStorage)
  const PROPOSALS_KEY = "pumpupthemusic_proposals_v1";
  const proposalForm = document.getElementById("proposalForm");
  const proposalTitle = document.getElementById("proposalTitle");
  const proposalArticle = document.getElementById("proposalArticle");
  const proposalText = document.getElementById("proposalText");
  const proposalAuthor = document.getElementById("proposalAuthor");
  const proposalStatus = document.getElementById("proposalStatus");
  const proposalList = document.getElementById("proposalList");
  let proposals = lsGet(PROPOSALS_KEY, []);
  if (!Array.isArray(proposals)) proposals = [];
  function updateProposalPreview() {
    const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    set("pvId", "PROP-" + String(proposals.length + 1).padStart(3, "0"));
    set("pvArticle", proposalArticle ? proposalArticle.value : "New rule");
    set("pvTitle", proposalTitle && proposalTitle.value.trim() ? proposalTitle.value.trim() : "Your proposal title");
    set("pvText", proposalText && proposalText.value.trim() ? proposalText.value.trim() : "Your proposal text appears here as you type.");
    set("pvAuthor", proposalAuthor && proposalAuthor.value.trim() ? "Proposed by " + proposalAuthor.value.trim() : "Proposed by the crowd");
  }
  function renderProposals() {
    if (!proposalList) return;
    if (!proposals.length) { proposalList.innerHTML = ""; return; }
    proposalList.innerHTML = '<h5>YOUR OPEN PROPOSALS · ' + proposals.length + '</h5>' + proposals.slice().reverse().map(p =>
      '<div class="proposal-card" data-id="' + escapeHtml(p.id) + '">' +
      '<div class="proposal-meta"><span>' + escapeHtml(p.id) + '</span><span>' + escapeHtml(p.article) + '</span></div>' +
      '<h4>' + escapeHtml(p.title) + '</h4><p>' + escapeHtml(p.text) + '</p>' +
      '<div class="proposal-foot"><span>' + escapeHtml(p.author ? "Proposed by " + p.author : "Proposed by the crowd") + ' · ' + escapeHtml(p.date) + '</span>' +
      '<span><span class="proposal-state">OPEN FOR DEBATE</span> · <button type="button" class="proposal-del" data-del="' + escapeHtml(p.id) + '">Remove</button></span></div></div>'
    ).join("");
  }
  [proposalTitle, proposalArticle, proposalText, proposalAuthor].forEach(el => {
    if (el) { el.addEventListener("input", updateProposalPreview); el.addEventListener("change", updateProposalPreview); }
  });
  if (proposalForm) proposalForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = proposalTitle ? proposalTitle.value.trim() : "";
    const text = proposalText ? proposalText.value.trim() : "";
    if (!title || !text) {
      if (proposalStatus) proposalStatus.textContent = "Add a proposal title and proposal text first.";
      return;
    }
    const n = proposals.reduce((m, p) => Math.max(m, parseInt(String(p.id).replace(/\D/g, ""), 10) || 0), 0) + 1;
    proposals.push({
      id: "PROP-" + String(n).padStart(3, "0"),
      title, text,
      article: proposalArticle ? proposalArticle.value : "New rule",
      author: proposalAuthor ? proposalAuthor.value.trim() : "",
      date: new Date().toISOString().slice(0, 10)
    });
    lsSet(PROPOSALS_KEY, proposals);
    renderProposals();
    proposalForm.reset();
    updateProposalPreview();
    if (proposalStatus) proposalStatus.textContent = "Proposal submitted. Open for public debate.";
    showToast("Open proposal submitted!");
    triggerShockwave();
  });
  if (proposalList) proposalList.addEventListener("click", (e) => {
    const b = e.target.closest("[data-del]");
    if (!b) return;
    proposals = proposals.filter(p => p.id !== b.dataset.del);
    lsSet(PROPOSALS_KEY, proposals);
    renderProposals();
    updateProposalPreview();
  });
  renderProposals();
  updateProposalPreview();

  // 12. THE PUMP LAB — MOVEMENT POSTER / RANK CARD
  const posterCanvas = document.getElementById("posterCanvas");
  const labHandle = document.getElementById("labHandle");
  const labCity = document.getElementById("labCity");
  const labStatus = document.getElementById("labStatus");
  const labForm = document.getElementById("labForm");
  let labRank = "pumper";
  let labPalette = "lime";
  const PALETTES = {
    lime: ["#C8FF00", "#FF2A85"],
    magenta: ["#FF2A85", "#C8FF00"],
    violet: ["#8B3DFF", "#00E5FF"]
  };
  function setLabRank(key) {
    if (!RANKS[key]) return;
    labRank = key;
    document.querySelectorAll("#labRankPicker .palette-btn").forEach(b => b.classList.toggle("active", b.dataset.rank === key));
    drawPoster();
  }
  document.querySelectorAll("#labRankPicker .palette-btn").forEach(b => b.addEventListener("click", () => setLabRank(b.dataset.rank)));
  document.querySelectorAll("#labPalettePicker .palette-btn").forEach(b => b.addEventListener("click", () => {
    labPalette = b.dataset.palette;
    document.querySelectorAll("#labPalettePicker .palette-btn").forEach(x => x.classList.toggle("active", x === b));
    drawPoster();
  }));
  [labHandle, labCity].forEach(el => { if (el) el.addEventListener("input", drawPoster); });
  if (labForm) labForm.addEventListener("submit", e => e.preventDefault());

  function seeded(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function drawPoster() {
    if (!posterCanvas) return;
    const ctx = posterCanvas.getContext("2d");
    const W = posterCanvas.width, H = posterCanvas.height;
    const [c1, c2] = PALETTES[labPalette] || PALETTES.lime;
    const rank = RANKS[labRank] || RANKS.pumper;
    const handle = labHandle && labHandle.value.trim() ? labHandle.value.trim() : "";
    const city = labCity && labCity.value.trim() ? labCity.value.trim() : "";

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#07070D");
    bg.addColorStop(0.55, "#0E0B1E");
    bg.addColorStop(1, "#07070D");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.8, H * 0.18, 10, W * 0.8, H * 0.18, W * 0.7);
    glow.addColorStop(0, c1 + "55");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    const glow2 = ctx.createRadialGradient(W * 0.1, H * 0.85, 10, W * 0.1, H * 0.85, W * 0.7);
    glow2.addColorStop(0, c2 + "44");
    glow2.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    // grid
    ctx.strokeStyle = "rgba(255,255,255,0.045)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // frame
    ctx.strokeStyle = c1;
    ctx.lineWidth = 6;
    ctx.shadowColor = c1;
    ctx.shadowBlur = 24;
    ctx.strokeRect(36, 36, W - 72, H - 72);
    ctx.shadowBlur = 0;

    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#A4A8C2";
    ctx.font = "700 28px 'JetBrains Mono', monospace";
    ctx.fillText("/ THE INDEPENDENT MUSIC MOVEMENT", 80, 120);

    let titleSize = 150;
    ctx.font = "800 " + titleSize + "px Syne, sans-serif";
    while (titleSize > 60 && Math.max(ctx.measureText("PUMP UP").width, ctx.measureText("THE MUSIC.").width) > W - 160) {
      titleSize -= 4;
      ctx.font = "800 " + titleSize + "px Syne, sans-serif";
    }
    // Brand rule: PUMP white, UP neon yellow, THE white, MUSIC. gradient
    ctx.shadowBlur = 0;
    let tx = 76;
    ctx.fillStyle = "#F5F6FA";
    ctx.fillText("PUMP ", tx, 290);
    tx += ctx.measureText("PUMP ").width;
    ctx.fillStyle = BRAND_YELLOW;
    ctx.fillText("UP", tx, 290);
    tx = 76;
    ctx.fillStyle = "#F5F6FA";
    ctx.fillText("THE ", tx, 440);
    tx += ctx.measureText("THE ").width;
    const musicW = ctx.measureText("MUSIC.").width;
    ctx.fillStyle = brandGradient(ctx, tx, musicW);
    ctx.fillText("MUSIC.", tx, 440);

    ctx.fillStyle = "#D9DBEA";
    ctx.font = "600 40px 'Space Grotesk', sans-serif";
    ctx.fillText("They built the gates. We are tearing them down.", 80, 510);

    // rank badge
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.strokeStyle = c2;
    ctx.lineWidth = 3;
    roundRect(ctx, 80, 570, W - 160, 250, 28);
    ctx.fill();
    ctx.shadowColor = c2; ctx.shadowBlur = 18; ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = c2;
    ctx.font = "700 30px 'JetBrains Mono', monospace";
    ctx.fillText(rank.tag + " · I AM A", 120, 630);
    ctx.fillStyle = "#F5F6FA";
    let rankSize = 110;
    ctx.font = "800 " + rankSize + "px Syne, sans-serif";
    while (rankSize > 48 && ctx.measureText(rank.name).width > W - 240) {
      rankSize -= 3;
      ctx.font = "800 " + rankSize + "px Syne, sans-serif";
    }
    ctx.fillText(rank.name, 116, 745);
    ctx.fillStyle = "#D9DBEA";
    const perkLine = rank.perks.map(p => "+ " + p).join("    ");
    let perkSize = 32;
    ctx.font = "500 " + perkSize + "px 'Space Grotesk', sans-serif";
    while (perkSize > 18 && ctx.measureText(perkLine).width > W - 240) {
      perkSize -= 1;
      ctx.font = "500 " + perkSize + "px 'Space Grotesk', sans-serif";
    }
    ctx.fillText(perkLine, 120, 795);

    // identity line
    const ident = [handle, city].filter(Boolean).join("  ·  ");
    ctx.fillStyle = c1;
    ctx.font = "700 44px 'Space Grotesk', sans-serif";
    ctx.fillText(ident || "JOIN THE CROWD", 80, 900);

    // soundwave
    const midY = 1040;
    const bars = 72;
    const gap = (W - 160) / bars;
    for (let i = 0; i < bars; i++) {
      const env = 0.35 + 0.65 * Math.abs(Math.sin(i * 0.21)) * (0.5 + 0.5 * seeded(i));
      const h = 30 + env * 150;
      const x = 80 + i * gap;
      const g = ctx.createLinearGradient(0, midY - h / 2, 0, midY + h / 2);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      roundRect(ctx, x, midY - h / 2, gap * 0.62, h, gap * 0.3);
      ctx.fill();
    }

    ctx.fillStyle = "#F5F6FA";
    let footSize = 46;
    ctx.font = "800 " + footSize + "px Syne, sans-serif";
    while (footSize > 24 && ctx.measureText("FANS CHOOSE. INDIE WINS.").width > W - 160) {
      footSize -= 2;
      ctx.font = "800 " + footSize + "px Syne, sans-serif";
    }
    ctx.fillText("FANS CHOOSE. INDIE WINS.", 80, 1225);
    ctx.fillStyle = "#A4A8C2";
    ctx.font = "700 28px 'JetBrains Mono', monospace";
    ctx.font = "700 28px 'JetBrains Mono', monospace";
    const footParts = [["PUMP", "#A4A8C2"], ["UP", BRAND_YELLOW], ["THE", "#A4A8C2"], ["MUSIC", null], [".COM", "#A4A8C2"]];
    const footW = footParts.reduce((a, pr) => a + ctx.measureText(pr[0]).width, 0);
    let fx = W - 80 - footW;
    footParts.forEach(([txt, col]) => {
      const w = ctx.measureText(txt).width;
      ctx.fillStyle = col === null ? brandGradient(ctx, fx, w) : col;
      ctx.fillText(txt, fx, 1280);
      fx += w;
    });
  }
  const BRAND_YELLOW = "#C8FF00";
  function brandGradient(ctx, x, w) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0.10, "#C8FF00");
    g.addColorStop(0.68, "#FF2A85");
    g.addColorStop(1.0, "#8B3DFF");
    return g;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawPoster);
  drawPoster();

  function rallyingCry() {
    const rank = RANKS[labRank] || RANKS.pumper;
    const handle = labHandle && labHandle.value.trim() ? labHandle.value.trim() + " · " : "";
    const city = labCity && labCity.value.trim() ? " (" + labCity.value.trim() + ")" : "";
    return handle + "I AM A " + rank.name + city + ". PUMP UP THE MUSIC. They built the gates. We are tearing them down. Fans choose. Indie wins. — https://pumpupthemusic.com";
  }
  const downloadPosterBtn = document.getElementById("downloadPosterBtn");
  if (downloadPosterBtn && posterCanvas) downloadPosterBtn.addEventListener("click", () => {
    drawPoster();
    const link = document.createElement("a");
    link.download = "pump-up-the-music-" + labRank + "-poster.png";
    link.href = posterCanvas.toDataURL("image/png");
    link.click();
    if (labStatus) labStatus.textContent = "Downloaded your " + (RANKS[labRank] || RANKS.pumper).name + " movement poster (PNG).";
    showToast("Movement poster downloaded!");
    triggerShockwave();
  });
  const copyRallyBtn = document.getElementById("copyRallyBtn");
  if (copyRallyBtn) copyRallyBtn.addEventListener("click", () => copyText(rallyingCry(), "Rallying cry copied!"));

  // 13. CHRISTMAS DAY COUNTDOWN — 2026-12-25 00:00:00 GMT
  const XMAS_TARGET = Date.UTC(2026, 11, 25, 0, 0, 0);
  const cdDays = document.getElementById("cdDays");
  const cdHours = document.getElementById("cdHours");
  const cdMins = document.getElementById("cdMins");
  const cdSecs = document.getElementById("cdSecs");
  function updateCountdown() {
    const rem = Math.max(0, XMAS_TARGET - Date.now());
    const d = Math.floor(rem / 86400000);
    const h = Math.floor((rem % 86400000) / 3600000);
    const m = Math.floor((rem % 3600000) / 60000);
    const s = Math.floor((rem % 60000) / 1000);
    if (cdDays) cdDays.textContent = String(d).padStart(2, "0");
    if (cdHours) cdHours.textContent = String(h).padStart(2, "0");
    if (cdMins) cdMins.textContent = String(m).padStart(2, "0");
    if (cdSecs) cdSecs.textContent = String(s).padStart(2, "0");
    const label = document.getElementById("countdownLabel");
    if (label && rem === 0) label.textContent = "CHRISTMAS DAY IS HERE · THE MOVEMENT NEVER ENDS";
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);
})();

