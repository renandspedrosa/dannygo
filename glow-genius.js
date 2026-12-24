/* ============================================================================
   DANNY GO! — GLOW GENIUS! (BATERIA NEON COM BASTÕES DE LUZ)
   Música contínua de fundo + Sons de bateria neon + Animação fluida multi-frame
   ============================================================================ */

(() => {
  "use strict";

  const screenEl = document.getElementById("game-glow");
  if (!screenEl) return;

  // -------------------- DOM ELEMENTS --------------------
  const starsEl = document.getElementById("glow-stars");
  const roundEl = document.getElementById("glow-round");
  const bestEl = document.getElementById("glow-best");
  const btnSpeed = document.getElementById("glow-btn-speed");
  const speedIcon = document.getElementById("glow-speed-icon");
  const btnMode = document.getElementById("glow-btn-mode");
  const modeIcon = document.getElementById("glow-mode-icon");
  const btnReplaySeq = document.getElementById("glow-btn-replay-seq");

  const statusPill = document.getElementById("glow-status-pill");
  const statusText = document.getElementById("glow-status-text");
  const progressDotsEl = document.getElementById("glow-progress-dots");

  const stageEl = document.getElementById("glow-stage");
  const dannyWrap = document.getElementById("glow-danny-wrap");
  const dannyImg = document.getElementById("glow-danny-img");
  const beamLayer = document.getElementById("glow-beam-layer");
  const sparkLayer = document.getElementById("glow-spark-layer");
  const crewEls = Array.from(document.querySelectorAll(".glow-crew-member"));

  const startOverlay = document.getElementById("glow-start-overlay");
  const btnPlay = document.getElementById("glow-btn-play");
  const musicLoadingEl = document.getElementById("glow-music-loading");

  const gameoverOverlay = document.getElementById("glow-gameover-overlay");
  const finalRoundEl = document.getElementById("glow-final-round");
  const finalBestEl = document.getElementById("glow-final-best");
  const btnRestart = document.getElementById("glow-btn-restart");

  const padButtons = Array.from(document.querySelectorAll(".glow-pad[data-shape]"));

  // -------------------- CONFIG & DATA --------------------
  const SHAPES = [
    {
      id: "circle",
      name: "Círculo",
      drumType: "highTom",
      color: "#00f5ff",
      glow: "rgba(0, 245, 255, 0.85)",
      note: 523.25, // C5
      key: "1",
      altKey: "KeyA",
      targetX: -40,
      hitFrame: "hitL",
      windupFrame: "windupL",
    },
    {
      id: "triangle",
      name: "Triângulo",
      drumType: "snare",
      color: "#39ff14",
      glow: "rgba(57, 255, 20, 0.85)",
      note: 659.25, // E5
      key: "2",
      altKey: "KeyS",
      targetX: -14,
      hitFrame: "hitL",
      windupFrame: "windupL",
    },
    {
      id: "square",
      name: "Quadrado",
      drumType: "floorTom",
      color: "#ff2a85",
      glow: "rgba(255, 42, 133, 0.85)",
      note: 783.99, // G5
      key: "3",
      altKey: "KeyD",
      targetX: 14,
      hitFrame: "hitR",
      windupFrame: "windupR",
    },
    {
      id: "star",
      name: "Estrela",
      drumType: "crash",
      color: "#ffe600",
      glow: "rgba(255, 230, 0, 0.85)",
      note: 1046.5, // C6
      key: "4",
      altKey: "KeyF",
      targetX: 40,
      hitFrame: "hitR",
      windupFrame: "windupR",
    },
  ];

  const CREW_CHEERS = [
    { id: "bearhead", emoji: "🐻", name: "Bearhead", msg: "BEARHEAD amou esse solo de bateria!" },
    { id: "pap-pap", emoji: "👴", name: "Pap Pap", msg: "Pap Pap disse: mandou bem demais!" },
    { id: "mindy-mango", emoji: "🥭", name: "Mindy Mango", msg: "Mindy Mango: você brilhou no escuro!" },
    { id: "gerald", emoji: "🕺", name: "Gerald", msg: "Gerald está dançando com você!" },
  ];

  const SPEED_PRESETS = {
    slow: {
      icon: "🐢",
      label: "Devagar",
      stepMs: 620,
      litMs: 420,
    },
    fast: {
      icon: "⚡",
      label: "Dançante",
      stepMs: 440,
      litMs: 310,
    },
  };

  // -------------------- FLUID MULTI-FRAME DANNY ANIMATOR --------------------
  const DannyAnimator = (() => {
    const FRAME_URLS = {
      groove0: "./assets/danny-glow-groove-0.png",
      groove1: "./assets/danny-glow-groove-1.png",
      groove2: "./assets/danny-glow-groove-2.png",
      groove3: "./assets/danny-glow-groove-3.png",
      windupL: "./assets/danny-glow-windup-l.png",
      windupR: "./assets/danny-glow-windup-r.png",
      hitL: "./assets/danny-glow-hit-l.png",
      hitR: "./assets/danny-glow-hit-r.png",
      hitC: "./assets/danny-glow-hit-c.png",
      cheer: "./assets/danny-glow-cheer.png",
    };

    const GROOVE_KEYS = ["groove0", "groove1", "groove2", "groove3"];
    let preloaded = false;
    let rafId = null;
    let running = false;
    let currentSrcKey = "groove0";

    // Animation state
    let mode = "groove"; // groove | hit | cheer
    let actionStart = 0;
    let actionDuration = 340;
    let activeShape = null;

    function preload() {
      if (preloaded) return;
      preloaded = true;
      Object.values(FRAME_URLS).forEach((url) => {
        const img = new Image();
        img.src = url;
      });
    }

    function setFrame(key) {
      if (!dannyImg || currentSrcKey === key) return;
      currentSrcKey = key;
      dannyImg.src = FRAME_URLS[key];
    }

    function triggerHit(shapeIdx) {
      activeShape = SHAPES[shapeIdx] || SHAPES[0];
      mode = "hit";
      actionStart = performance.now();
      actionDuration = 320;
      if (dannyWrap) {
        dannyWrap.style.setProperty("--hit-glow", activeShape.glow);
        dannyWrap.classList.add("hitting");
      }
    }

    function triggerCheer(durationMs = 1350) {
      mode = "cheer";
      actionStart = performance.now();
      actionDuration = durationMs;
      if (dannyWrap) {
        dannyWrap.style.setProperty("--hit-glow", "rgba(255, 230, 0, 0.9)");
        dannyWrap.classList.add("hitting");
      }
    }

    function tick(now) {
      if (!running) return;

      if (mode === "hit" && activeShape) {
        const elapsed = now - actionStart;
        const p = Math.min(1, elapsed / actionDuration);

        if (p < 0.18) {
          // Estágio 1: Antecipação (levanta as baquetas)
          setFrame(activeShape.windupFrame);
          const up = p / 0.18;
          const x = activeShape.targetX * 0.35 * up;
          const y = -10 * up;
          dannyWrap.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(1.02, 1.04)`;
        } else if (p < 0.72) {
          // Estágio 2: Impacto forte no tambor!
          setFrame(activeShape.hitFrame);
          const hitP = (p - 0.18) / 0.54;
          const easeOut = 1 - Math.pow(1 - hitP, 3);
          const x = activeShape.targetX * (0.65 + 0.35 * (1 - easeOut * 0.25));
          const y = 14 * (1 - hitP * 0.45);
          const tilt = (activeShape.targetX / 40) * 6.5 * (1 - hitP * 0.3);
          const sx = 1.07 - hitP * 0.05;
          const sy = 0.95 + hitP * 0.05;
          dannyWrap.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
        } else {
          // Estágio 3: Rebote suave voltando pro centro
          const backP = (p - 0.72) / 0.28;
          const ease = 1 - backP;
          setFrame(GROOVE_KEYS[0]);
          const x = activeShape.targetX * 0.4 * ease;
          const y = 5 * ease;
          dannyWrap.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        }

        if (p >= 1) {
          mode = "groove";
          if (dannyWrap) dannyWrap.classList.remove("hitting");
        }
      } else if (mode === "cheer") {
        const elapsed = now - actionStart;
        const p = Math.min(1, elapsed / actionDuration);
        setFrame(elapsed % 260 < 150 ? "cheer" : "groove3");
        const jump = Math.abs(Math.sin(elapsed * 0.014)) * -20;
        const sway = Math.sin(elapsed * 0.011) * 7;
        dannyWrap.style.transform = `translate3d(0px, ${jump.toFixed(1)}px, 0) rotate(${sway.toFixed(1)}deg) scale(1.06)`;
        if (p >= 1) {
          mode = "groove";
          if (dannyWrap) dannyWrap.classList.remove("hitting");
        }
      } else {
        // Groove contínuo sincronizado em ~128 BPM (468ms por batida)
        const beatPhase = (now % 468) / 468;
        const frameIdx = Math.floor((now / 117) % GROOVE_KEYS.length);
        setFrame(GROOVE_KEYS[frameIdx]);

        const bounceY = Math.sin(beatPhase * Math.PI * 2) * -6;
        const swayX = Math.sin((now / 936) * Math.PI * 2) * 5;
        const tilt = Math.sin((now / 936) * Math.PI * 2) * 2.2;
        const squash = 1 + Math.sin(beatPhase * Math.PI * 2) * 0.025;
        const stretch = 1 - Math.sin(beatPhase * Math.PI * 2) * 0.02;

        if (dannyWrap) {
          dannyWrap.style.transform = `translate3d(${swayX.toFixed(1)}px, ${bounceY.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${squash.toFixed(3)}, ${stretch.toFixed(3)})`;
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    function start() {
      preload();
      if (running) return;
      running = true;
      mode = "groove";
      rafId = requestAnimationFrame(tick);
    }

    function stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      if (dannyWrap) {
        dannyWrap.classList.remove("hitting");
        dannyWrap.style.transform = "";
      }
    }

    return { preload, start, stop, triggerHit, triggerCheer };
  })();

  // -------------------- CONTINUOUS MUSIC + ELECTRONIC DRUM KIT --------------------
  const GlowAudio = (() => {
    const MUSIC_URL = "./assets/music/glow-in-the-dark.mp3";
    // Loop nas partes mais dançantes: do primeiro refrão/drop (48.1s) até o final do drop (211.0s)
    const LOOP_START = 48.1;
    const LOOP_END = 211.0;

    let audioBuffer = null;
    let loadPromise = null;
    let bgmSource = null;
    let bgmGain = null;
    let noiseBuffer = null;
    let soundEnabled = true;
    let bgmPlaying = false;

    function getCtx() {
      if (!window.__dannyAudioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        window.__dannyAudioCtx = new AC();
      }
      return window.__dannyAudioCtx;
    }

    function getNoiseBuffer(ac) {
      if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
      const len = Math.floor(ac.sampleRate * 0.4);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      noiseBuffer = buf;
      return buf;
    }

    async function preload() {
      if (audioBuffer) return audioBuffer;
      if (loadPromise) return loadPromise;

      loadPromise = (async () => {
        try {
          const ac = getCtx();
          if (!ac) return null;
          const res = await fetch(MUSIC_URL);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const arr = await res.arrayBuffer();
          audioBuffer = await ac.decodeAudioData(arr);
          return audioBuffer;
        } catch (err) {
          console.warn("GlowAudio preload error:", err);
          loadPromise = null;
          return null;
        }
      })();

      return loadPromise;
    }

    function startBgm() {
      if (!soundEnabled || bgmPlaying || !audioBuffer) return;
      const ac = getCtx();
      if (!ac) return;
      if (ac.state !== "running") {
        ac.resume().catch(() => {});
      }

      stopBgm();

      const src = ac.createBufferSource();
      src.buffer = audioBuffer;
      src.loop = true;
      src.loopStart = Math.min(LOOP_START, Math.max(0, audioBuffer.duration - 10));
      src.loopEnd = Math.min(LOOP_END, audioBuffer.duration - 0.5);

      const gain = ac.createGain();
      const now = ac.currentTime;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.42, now + 0.55);

      src.connect(gain);
      gain.connect(ac.destination);
      // Começa direto no trecho mais dançante (Drop 1 em 61.0s ou Refrão em 48.1s)
      src.start(now, src.loopStart);

      bgmSource = src;
      bgmGain = gain;
      bgmPlaying = true;
    }

    function stopBgm() {
      if (bgmSource) {
        try {
          bgmSource.stop();
          bgmSource.disconnect();
        } catch (_) {}
        bgmSource = null;
      }
      if (bgmGain) {
        try {
          bgmGain.disconnect();
        } catch (_) {}
        bgmGain = null;
      }
      bgmPlaying = false;
    }

    function setBgmLevel(targetVol, smoothSec = 0.2) {
      if (!bgmGain || !soundEnabled) return;
      const ac = getCtx();
      if (!ac) return;
      bgmGain.gain.setTargetAtTime(Math.max(0.001, targetVol), ac.currentTime, smoothSec);
    }

    function setEnabled(val) {
      soundEnabled = Boolean(val);
      if (!soundEnabled) {
        stopBgm();
      } else if (active && phase !== "idle") {
        startBgm();
      }
    }

    // -------------------- SONS DE BATERIA ELETRÔNICA NEON --------------------
    function playDrum(shapeIdx, delay = 0) {
      if (!soundEnabled) return;
      const ac = getCtx();
      if (!ac) return;
      if (ac.state !== "running") ac.resume().catch(() => {});

      const shape = SHAPES[shapeIdx] || SHAPES[0];
      const t = ac.currentTime + delay;

      if (shape.drumType === "highTom") {
        // 1) TOM AGUDO + CLICK DE BAQUETA + BRILHO C5
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(340, t);
        osc.frequency.exponentialRampToValueAtTime(145, t + 0.14);
        g.gain.setValueAtTime(0.55, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.26);

        // Tom melódico neon
        const synth = ac.createOscillator();
        const sg = ac.createGain();
        synth.type = "sine";
        synth.frequency.setValueAtTime(shape.note, t);
        sg.gain.setValueAtTime(0.28, t);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        synth.connect(sg);
        sg.connect(ac.destination);
        synth.start(t);
        synth.stop(t + 0.3);
      } else if (shape.drumType === "snare") {
        // 2) CAIXA ELETRÔNICA (SNARE) + BRILHO E5
        const noise = ac.createBufferSource();
        noise.buffer = getNoiseBuffer(ac);
        const filter = ac.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1900, t);
        filter.Q.setValueAtTime(1.1, t);
        const ng = ac.createGain();
        ng.gain.setValueAtTime(0.45, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        noise.connect(filter);
        filter.connect(ng);
        ng.connect(ac.destination);
        noise.start(t);
        noise.stop(t + 0.21);

        const body = ac.createOscillator();
        const bg = ac.createGain();
        body.type = "triangle";
        body.frequency.setValueAtTime(240, t);
        body.frequency.exponentialRampToValueAtTime(130, t + 0.09);
        bg.gain.setValueAtTime(0.42, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        body.connect(bg);
        bg.connect(ac.destination);
        body.start(t);
        body.stop(t + 0.16);

        const synth = ac.createOscillator();
        const sg = ac.createGain();
        synth.type = "sine";
        synth.frequency.setValueAtTime(shape.note, t);
        sg.gain.setValueAtTime(0.24, t);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        synth.connect(sg);
        sg.connect(ac.destination);
        synth.start(t);
        synth.stop(t + 0.28);
      } else if (shape.drumType === "floorTom") {
        // 3) SURDO / FLOOR TOM GRAVE + BRILHO G5
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(185, t);
        osc.frequency.exponentialRampToValueAtTime(72, t + 0.22);
        g.gain.setValueAtTime(0.68, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.32);

        const synth = ac.createOscillator();
        const sg = ac.createGain();
        synth.type = "triangle";
        synth.frequency.setValueAtTime(shape.note, t);
        sg.gain.setValueAtTime(0.22, t);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        synth.connect(sg);
        sg.connect(ac.destination);
        synth.start(t);
        synth.stop(t + 0.28);
      } else {
        // 4) PRATO CRASH BRILHANTE + SINO C6
        const noise = ac.createBufferSource();
        noise.buffer = getNoiseBuffer(ac);
        const hp = ac.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.setValueAtTime(5000, t);
        const ng = ac.createGain();
        ng.gain.setValueAtTime(0.32, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        noise.connect(hp);
        hp.connect(ng);
        ng.connect(ac.destination);
        noise.start(t);
        noise.stop(t + 0.36);

        const bell = ac.createOscillator();
        const bg = ac.createGain();
        bell.type = "sine";
        bell.frequency.setValueAtTime(shape.note, t);
        bg.gain.setValueAtTime(0.26, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        bell.connect(bg);
        bg.connect(ac.destination);
        bell.start(t);
        bell.stop(t + 0.34);
      }
    }

    // Viradão festivo de bateria quando acerta a rodada!
    function playWinFill() {
      if (!soundEnabled) return;
      setBgmLevel(0.75, 0.12);
      playDrum(0, 0.0);
      playDrum(1, 0.09);
      playDrum(2, 0.18);
      playDrum(3, 0.28);
      setTimeout(() => {
        if (active) setBgmLevel(0.42, 0.35);
      }, 1250);
    }

    // Som suave de erro (aro da bateria) sem travar a música de fundo!
    function playWrong() {
      if (!soundEnabled) return;
      const ac = getCtx();
      if (!ac) return;
      if (ac.state !== "running") ac.resume().catch(() => {});
      setBgmLevel(0.2, 0.06);
      const t = ac.currentTime;
      [230, 175].forEach((freq, i) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t + i * 0.11);
        g.gain.setValueAtTime(0.26, t + i * 0.11);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.18);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t + i * 0.11);
        osc.stop(t + i * 0.11 + 0.2);
      });
      setTimeout(() => {
        if (active) setBgmLevel(0.42, 0.22);
      }, 360);
    }

    return { preload, startBgm, stopBgm, setBgmLevel, playDrum, playWinFill, playWrong, setEnabled };
  })();

  // -------------------- GAME STATE --------------------
  let active = false;
  let phase = "idle"; // idle | showing | input | celebrating | gameover
  let sequence = [];
  let inputIndex = 0;
  let round = 0;
  let stars = 0;
  let bestRound = Number(localStorage.getItem("dannyGlowBest") || 0);
  let speedKey = "slow";
  let mode = "kids";

  let timers = [];

  function setSafeTimeout(fn, ms) {
    const id = setTimeout(() => {
      timers = timers.filter((t) => t !== id);
      fn();
    }, ms);
    timers.push(id);
    return id;
  }

  function clearAllTimers() {
    timers.forEach((id) => clearTimeout(id));
    timers = [];
  }

  // -------------------- VISUAL EFFECTS --------------------
  function updateHud() {
    if (starsEl) starsEl.textContent = String(stars);
    if (roundEl) roundEl.textContent = String(round);
    if (bestEl) bestEl.textContent = String(bestRound);
  }

  function setStatus(text, tone = "watch") {
    if (statusText) statusText.textContent = text;
    if (statusPill) {
      statusPill.classList.remove("tone-watch", "tone-go", "tone-win", "tone-oops");
      statusPill.classList.add(`tone-${tone}`);
    }
  }

  function renderProgressDots() {
    if (!progressDotsEl) return;
    progressDotsEl.innerHTML = "";
    sequence.forEach((shapeIdx, i) => {
      const dot = document.createElement("span");
      dot.className = "glow-dot";
      const shape = SHAPES[shapeIdx];
      if (i < inputIndex) {
        dot.classList.add("done");
        dot.style.background = shape.color;
        dot.style.boxShadow = `0 0 10px ${shape.glow}`;
      } else if (phase === "input" && i === inputIndex) {
        dot.classList.add("current");
      }
      progressDotsEl.appendChild(dot);
    });
  }

  function pulseCrew(big = false) {
    crewEls.forEach((el, idx) => {
      el.classList.remove("bounce", "party");
      void el.offsetWidth;
      setSafeTimeout(() => {
        el.classList.add(big ? "party" : "bounce");
      }, idx * 45);
    });
  }

  function spawnNeonSparks(padEl, color) {
    if (!sparkLayer || !stageEl || !padEl) return;
    const stageRect = stageEl.getBoundingClientRect();
    const padRect = padEl.getBoundingClientRect();
    const cx = padRect.left - stageRect.left + padRect.width / 2;
    const cy = padRect.top - stageRect.top + padRect.height / 2;

    for (let i = 0; i < 12; i++) {
      const sp = document.createElement("span");
      sp.className = "glow-spark";
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.35;
      const dist = 34 + Math.random() * 48;
      sp.style.left = `${cx}px`;
      sp.style.top = `${cy}px`;
      sp.style.background = color;
      sp.style.boxShadow = `0 0 12px ${color}`;
      sp.style.setProperty("--sx", `${Math.cos(angle) * dist}px`);
      sp.style.setProperty("--sy", `${Math.sin(angle) * dist}px`);
      sparkLayer.appendChild(sp);
      setTimeout(() => sp.remove(), 500);
    }
  }

  function spawnGlowBeam(padEl, color) {
    if (!beamLayer || !stageEl || !padEl || !dannyWrap) return;
    const stageRect = stageEl.getBoundingClientRect();
    const dRect = dannyWrap.getBoundingClientRect();
    const pRect = padEl.getBoundingClientRect();

    const x1 = dRect.left - stageRect.left + dRect.width / 2;
    const y1 = dRect.top - stageRect.top + dRect.height * 0.44;
    const x2 = pRect.left - stageRect.left + pRect.width / 2;
    const y2 = pRect.top - stageRect.top + pRect.height / 2;

    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

    const beam = document.createElement("div");
    beam.className = "glow-beam";
    beam.style.left = `${x1}px`;
    beam.style.top = `${y1}px`;
    beam.style.width = `${len}px`;
    beam.style.transform = `translateY(-50%) rotate(${angle}deg)`;
    beam.style.background = `linear-gradient(90deg, rgba(255,255,255,0.2), ${color}, #ffffff)`;
    beam.style.boxShadow = `0 0 18px ${color}, 0 0 32px ${color}`;
    beamLayer.appendChild(beam);
    setTimeout(() => beam.remove(), 300);
  }

  function hitDrumPad(shapeIdx, durationMs) {
    const shape = SHAPES[shapeIdx];
    const padEl = padButtons[shapeIdx];
    if (!padEl || !shape) return;

    GlowAudio.playDrum(shapeIdx);
    DannyAnimator.triggerHit(shapeIdx);

    padEl.classList.remove("lit");
    void padEl.offsetWidth;
    padEl.classList.add("lit");

    spawnGlowBeam(padEl, shape.color);
    spawnNeonSparks(padEl, shape.color);
    pulseCrew(false);

    setSafeTimeout(() => {
      padEl.classList.remove("lit");
    }, durationMs);
  }

  function setPadsInteractive(enabled) {
    padButtons.forEach((btn) => {
      btn.disabled = !enabled;
      btn.classList.toggle("ready", enabled);
    });
    if (btnReplaySeq) {
      btnReplaySeq.disabled = !enabled || mode !== "kids";
    }
  }

  // -------------------- CORE GENIUS LOOP --------------------
  function startNewGame() {
    clearAllTimers();
    if (startOverlay) startOverlay.classList.add("hidden");
    if (gameoverOverlay) gameoverOverlay.classList.add("hidden");

    sequence = [];
    inputIndex = 0;
    round = 0;
    updateHud();

    // Inicia a música rodando continuamente de fundo!
    GlowAudio.startBgm();
    DannyAnimator.start();

    nextRound();
  }

  function nextRound() {
    if (!active) return;
    round++;
    if (round > bestRound) {
      bestRound = round;
      try {
        localStorage.setItem("dannyGlowBest", String(bestRound));
      } catch (_) {}
    }

    let nextShape = Math.floor(Math.random() * SHAPES.length);
    if (
      sequence.length >= 2 &&
      sequence[sequence.length - 1] === nextShape &&
      sequence[sequence.length - 2] === nextShape
    ) {
      nextShape = (nextShape + 1 + Math.floor(Math.random() * 3)) % SHAPES.length;
    }
    sequence.push(nextShape);
    inputIndex = 0;
    updateHud();

    playSequenceDemo();
  }

  function playSequenceDemo() {
    if (!active) return;
    clearAllTimers();
    phase = "showing";
    inputIndex = 0;
    setPadsInteractive(false);
    renderProgressDots();
    setStatus(`🥁 Observe o Danny! (${sequence.length} ${sequence.length === 1 ? "batida" : "batidas"})`, "watch");

    const preset = SPEED_PRESETS[speedKey];

    sequence.forEach((shapeIdx, i) => {
      setSafeTimeout(() => {
        if (!active || phase !== "showing") return;
        hitDrumPad(shapeIdx, preset.litMs);
      }, 420 + i * preset.stepMs);
    });

    const totalDemoMs = 420 + sequence.length * preset.stepMs + 120;
    setSafeTimeout(() => {
      if (!active || phase !== "showing") return;
      phase = "input";
      setPadsInteractive(true);
      renderProgressDots();
      setStatus("⚡ SUA VEZ! Toque a bateria na ordem!", "go");
    }, totalDemoMs);
  }

  function handlePadPress(shapeIdx) {
    if (!active || phase !== "input") return;
    const expected = sequence[inputIndex];
    const preset = SPEED_PRESETS[speedKey];

    if (shapeIdx === expected) {
      hitDrumPad(shapeIdx, Math.min(340, preset.litMs));
      inputIndex++;
      renderProgressDots();

      if (inputIndex >= sequence.length) {
        phase = "celebrating";
        setPadsInteractive(false);
        stars += sequence.length;
        updateHud();

        const cheer = CREW_CHEERS[(round - 1) % CREW_CHEERS.length];
        setStatus(`🎉 ${cheer.emoji} ${cheer.msg}`, "win");
        pulseCrew(true);
        DannyAnimator.triggerCheer(1350);

        setSafeTimeout(() => {
          GlowAudio.playWinFill();
          if (typeof window.__spawnDannyConfetti === "function") {
            window.__spawnDannyConfetti(28);
          }
        }, 220);

        setSafeTimeout(() => {
          if (active) nextRound();
        }, 1650);
      }
    } else {
      phase = "celebrating";
      setPadsInteractive(false);
      GlowAudio.playWrong();

      const wrongPad = padButtons[shapeIdx];
      if (wrongPad) {
        wrongPad.classList.add("wrong");
        setSafeTimeout(() => wrongPad.classList.remove("wrong"), 450);
      }

      if (mode === "kids") {
        setStatus("😊 Ops! Vamos ver a batida de novo!", "oops");
        setSafeTimeout(() => {
          if (active) playSequenceDemo();
        }, 1100);
      } else {
        phase = "gameover";
        setStatus("💫 Fim da sequência! Que show!", "oops");
        if (finalRoundEl) finalRoundEl.textContent = String(Math.max(0, round - 1));
        if (finalBestEl) finalBestEl.textContent = String(bestRound);
        setSafeTimeout(() => {
          if (active && gameoverOverlay) gameoverOverlay.classList.remove("hidden");
        }, 650);
      }
    }
  }

  // -------------------- EVENTS --------------------
  padButtons.forEach((btn, idx) => {
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      handlePadPress(idx);
    });
  });

  if (btnPlay) {
    btnPlay.addEventListener("click", async () => {
      btnPlay.disabled = true;
      if (musicLoadingEl) musicLoadingEl.classList.remove("hidden");
      await GlowAudio.preload();
      if (musicLoadingEl) musicLoadingEl.classList.add("hidden");
      btnPlay.disabled = false;
      startNewGame();
    });
  }

  if (btnRestart) {
    btnRestart.addEventListener("click", () => {
      startNewGame();
    });
  }

  if (btnSpeed) {
    btnSpeed.addEventListener("click", () => {
      speedKey = speedKey === "slow" ? "fast" : "slow";
      if (speedIcon) speedIcon.textContent = SPEED_PRESETS[speedKey].icon;
      btnSpeed.title = `Velocidade: ${SPEED_PRESETS[speedKey].label}`;
      setStatus(`Ritmo: ${SPEED_PRESETS[speedKey].icon} ${SPEED_PRESETS[speedKey].label}!`, "watch");
    });
  }

  if (btnMode) {
    btnMode.addEventListener("click", () => {
      mode = mode === "kids" ? "classic" : "kids";
      if (modeIcon) modeIcon.textContent = mode === "kids" ? "♾️" : "🏆";
      btnMode.title = mode === "kids" ? "Modo Livre (Kids)" : "Modo Desafio (Genius)";
      if (btnReplaySeq) {
        btnReplaySeq.classList.toggle("hidden", mode !== "kids");
      }
      setStatus(
        mode === "kids" ? "♾️ Modo Livre: errou, tenta de novo!" : "🏆 Modo Desafio: até onde você consegue ir?",
        "watch"
      );
    });
  }

  if (btnReplaySeq) {
    btnReplaySeq.addEventListener("click", () => {
      if (phase === "input" && mode === "kids") {
        playSequenceDemo();
      }
    });
  }

  window.addEventListener("keydown", (e) => {
    if (!active || phase !== "input") return;
    const idx = SHAPES.findIndex((s) => e.key === s.key || e.code === s.altKey);
    if (idx !== -1) {
      e.preventDefault();
      handlePadPress(idx);
    }
  });

  // -------------------- LIFECYCLE --------------------
  function enter() {
    active = true;
    phase = "idle";
    clearAllTimers();
    GlowAudio.stopBgm();
    GlowAudio.preload();
    DannyAnimator.preload();
    DannyAnimator.start();
    updateHud();
    setPadsInteractive(false);
    if (progressDotsEl) progressDotsEl.innerHTML = "";
    if (startOverlay) startOverlay.classList.remove("hidden");
    if (gameoverOverlay) gameoverOverlay.classList.add("hidden");
    setStatus("✨ Aperte JOGAR para tocar bateria com o Danny!", "watch");
  }

  function exit() {
    active = false;
    phase = "idle";
    clearAllTimers();
    GlowAudio.stopBgm();
    DannyAnimator.stop();
  }

  window.DannyGlowGame = {
    enter,
    exit,
    setSoundEnabled: GlowAudio.setEnabled,
  };
})();
