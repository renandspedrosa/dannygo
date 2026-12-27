/* ============================================================================
   DANNY GO! & KENT O ELEFANTE — FUGA DA LAVA NO BARCO!
   Jogo colorido e responsivo para crianças de 3+ anos (PC e Celular)
   Danny Go e Kent o Elefante fogem juntos da onda de lava em um barco!
   ============================================================================ */

(() => {
  "use strict";

  const screenEl = document.getElementById("game-lava");
  if (!screenEl) return;

  // Polyfill roundRect for older browsers/tablets
  if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const radius = Math.min(Array.isArray(r) ? r[0] : r || 0, Math.abs(w) / 2, Math.abs(h) / 2);
      this.moveTo(x + radius, y);
      this.arcTo(x + w, y, x + w, y + h, radius);
      this.arcTo(x + w, y + h, x, y + h, radius);
      this.arcTo(x, y + h, x, y, radius);
      this.arcTo(x, y, x + w, y, radius);
      this.closePath();
      return this;
    };
  }

  // -------------------- DOM REFERENCES --------------------
  const canvas = document.getElementById("lava-canvas");
  const ctx = canvas.getContext("2d");

  const startOverlay = document.getElementById("lava-start-overlay");
  const gameoverOverlay = document.getElementById("lava-gameover-overlay");
  const partyBanner = document.getElementById("lava-party-banner");

  const starsEl = document.getElementById("lava-stars");
  const distEl = document.getElementById("lava-dist");
  const heartsPillEl = document.getElementById("lava-hearts-pill");
  const heartsValueEl = document.getElementById("lava-hearts-value");
  const turboFillEl = document.getElementById("lava-turbo-fill");

  const finalStarsEl = document.getElementById("lava-final-stars");
  const finalDistEl = document.getElementById("lava-final-dist");

  const btnPlay = document.getElementById("lava-btn-play");
  const btnReplay = document.getElementById("lava-btn-replay");
  const btnUp = document.getElementById("lava-btn-up");
  const btnDown = document.getElementById("lava-btn-down");
  const btnTurbo = document.getElementById("lava-btn-turbo");
  const btnSpeed = document.getElementById("lava-btn-speed");
  const btnMode = document.getElementById("lava-btn-mode");
  const speedIconEl = document.getElementById("lava-speed-icon");
  const modeIconEl = document.getElementById("lava-mode-icon");

  // -------------------- SPRITES --------------------
  const sprites = {
    danny: new Image(),
    dannyCheer: new Image(),
    kent: new Image(),
    dannyReady: false,
    dannyCheerReady: false,
    kentReady: false,
  };

  sprites.danny.onload = () => {
    sprites.dannyReady = true;
  };
  sprites.dannyCheer.onload = () => {
    sprites.dannyCheerReady = true;
  };
  sprites.kent.onload = () => {
    sprites.kentReady = true;
  };

  sprites.danny.src = "./assets/danny-boat.png";
  sprites.dannyCheer.src = "./assets/danny-jump.png";
  sprites.kent.src = "./assets/kent-elephant.png";

  // -------------------- AUDIO ENGINE (MP3 BGM + WEB AUDIO SFX) --------------------
  const LavaAudio = (() => {
    const MUSIC_URL = "./assets/music/chao-e-lava.mp3";

    let soundEnabled = true;
    let audioBuffer = null;
    let loadPromise = null;
    let bgmSource = null;
    let bgmGain = null;
    let htmlAudio = null;
    let bgmPlaying = false;

    function getCtx() {
      if (!window.__dannyAudioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          if (navigator.audioSession) {
            navigator.audioSession.type = "playback";
          }
        } catch (_) {}
        window.__dannyAudioCtx = new AC();
      }
      return window.__dannyAudioCtx;
    }

    async function preload() {
      if (audioBuffer) return audioBuffer;
      if (loadPromise) return loadPromise;

      loadPromise = (async () => {
        try {
          const ac = getCtx();
          if (!ac || typeof fetch !== "function") return null;
          const res = await fetch(MUSIC_URL);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const arr = await res.arrayBuffer();
          audioBuffer = await ac.decodeAudioData(arr);
          return audioBuffer;
        } catch (_) {
          loadPromise = null;
          return null;
        }
      })();
      return loadPromise;
    }

    function startHtmlFallback() {
      if (!soundEnabled) return;
      if (!htmlAudio) {
        htmlAudio = new Audio(MUSIC_URL);
        htmlAudio.loop = true;
        htmlAudio.volume = 0.95;
        htmlAudio.setAttribute("playsinline", "");
      }
      htmlAudio.currentTime = 0;
      const p = htmlAudio.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
      bgmPlaying = true;
    }

    async function startBgm() {
      if (!soundEnabled || bgmPlaying) return;
      const ac = getCtx();
      if (ac && ac.state !== "running") {
        ac.resume().catch(() => {});
      }

      if (!audioBuffer) {
        await preload();
      }
      if (!soundEnabled || !isActive || state.phase !== "playing") return;

      if (ac && audioBuffer) {
        stopBgm();
        const src = ac.createBufferSource();
        src.buffer = audioBuffer;
        src.loop = true;

        const gain = ac.createGain();
        const now = ac.currentTime;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.95, now + 0.45);

        src.connect(gain);
        gain.connect(ac.destination);
        src.start(now, 0);

        bgmSource = src;
        bgmGain = gain;
        bgmPlaying = true;
      } else {
        startHtmlFallback();
      }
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
      if (htmlAudio) {
        try {
          htmlAudio.pause();
          htmlAudio.currentTime = 0;
        } catch (_) {}
      }
      bgmPlaying = false;
    }

    function tone(freq, dur, type = "sine", vol = 0.16, freqEnd = null, delay = 0) {
      if (!soundEnabled) return;
      const ac = getCtx();
      if (!ac) return;
      if (ac.state !== "running") ac.resume().catch(() => {});
      const now = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }

    function steer() {
      tone(320, 0.11, "sine", 0.15, 520);
      tone(420, 0.09, "triangle", 0.09, 620, 0.03);
    }

    function star() {
      tone(880, 0.09, "sine", 0.16, 1175);
      tone(1175, 0.14, "triangle", 0.14, 1568, 0.06);
    }

    function waterDrop() {
      tone(520, 0.1, "sine", 0.16, 920);
      tone(780, 0.12, "sine", 0.13, 1240, 0.05);
    }

    function elephantTurbo() {
      // Cute cheerful elephant toot + water swoosh!
      tone(340, 0.14, "sawtooth", 0.1, 620, 0);
      tone(620, 0.24, "triangle", 0.16, 860, 0.09);
      tone(520, 0.22, "sine", 0.15, 1080, 0.18);
    }

    function shield() {
      tone(523.25, 0.1, "triangle", 0.16, null, 0);
      tone(659.25, 0.1, "triangle", 0.16, null, 0.07);
      tone(783.99, 0.12, "triangle", 0.16, null, 0.14);
      tone(1046.5, 0.2, "sine", 0.18, null, 0.21);
    }

    function bump() {
      tone(240, 0.15, "sine", 0.18, 130);
      tone(160, 0.2, "triangle", 0.16, 250, 0.09);
    }

    function fanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 880.0, 1046.5];
      notes.forEach((n, i) => {
        tone(n, 0.16, "triangle", 0.17, null, i * 0.085);
      });
    }

    function setEnabled(val) {
      soundEnabled = Boolean(val);
      if (!soundEnabled) {
        stopBgm();
      } else if (isActive && state.phase === "playing") {
        startBgm();
      }
    }

    return { preload, startBgm, stopBgm, steer, star, waterDrop, elephantTurbo, shield, bump, fanfare, setEnabled };
  })();

  // -------------------- GAME STATE --------------------
  const SPEED_PRESETS = {
    slow: { icon: "🐢", label: "Devagar", baseSpeed: 235, spawnMin: 1.55, spawnMax: 2.35 },
    fast: { icon: "⚡", label: "Rápido", baseSpeed: 325, spawnMin: 1.15, spawnMax: 1.8 },
  };

  let isActive = false;
  let rafId = null;
  let lastTs = 0;
  let W = 800;
  let H = 480;
  let dpr = 1;

  const state = {
    phase: "start", // "start" | "playing" | "gameover"
    speedKey: "slow",
    mode: "kids", // "kids" | "hearts"
    time: 0,
    stars: 0,
    distance: 0,
    nextMilestone: 100,
    hearts: 3,

    // Boat physics
    lane: 1, // 0 = top, 1 = mid, 2 = bottom
    boatY: 240,
    boatTargetY: 240,
    boatVy: 0,
    boatTilt: 0,
    boatXRatio: 0.4,
    boatHitTimer: 0,
    invulnTimer: 0,
    shieldTimer: 0,

    // Kent Turbo Water Splash
    turboCharge: 1, // starts with 1 drop so kids can quickly fill it (max 3)
    turboMax: 3,
    turboTimer: 0,
    miniSplashTimer: 0,

    // Lava wave chase (0 = safely back, 1 = right behind boat!)
    lavaDanger: 0.25,
    shakeTimer: 0,
    partyTimer: 0,

    // Entities
    obstacles: [],
    pickups: [],
    particles: [],
    floatingTexts: [],
    spawnTimer: 1.1,
    pickupTimer: 0.9,
    scrollX: 0,
  };

  // -------------------- LAYOUT HELPERS --------------------
  function getRiverBounds() {
    const topBank = Math.max(82, H * 0.25);
    const bottomBank = Math.max(36, H * 0.1);
    const riverTop = topBank;
    const riverBottom = H - bottomBank;
    const riverH = Math.max(120, riverBottom - riverTop);
    return { riverTop, riverBottom, riverH };
  }

  function getLaneY(laneIdx) {
    const { riverTop, riverH } = getRiverBounds();
    const laneH = riverH / 3;
    return riverTop + laneH * (laneIdx + 0.5);
  }

  function getBoatX() {
    const base = Math.max(120, W * state.boatXRatio);
    const turboPush = state.turboTimer > 0 ? Math.min(72, W * 0.08) : 0;
    const hitBack = state.boatHitTimer > 0 ? -Math.sin((state.boatHitTimer / 0.45) * Math.PI) * 26 : 0;
    return base + turboPush + hitBack;
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    W = Math.max(320, Math.floor(rect.width));
    H = Math.max(240, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    state.boatTargetY = getLaneY(state.lane);
    if (state.phase === "start") {
      state.boatY = state.boatTargetY;
    }
  }

  // -------------------- HUD UPDATES --------------------
  function updateHud() {
    if (starsEl) starsEl.textContent = String(state.stars);
    if (distEl) distEl.textContent = `${Math.floor(state.distance)}m`;

    if (heartsPillEl && heartsValueEl) {
      if (state.mode === "hearts") {
        heartsPillEl.classList.remove("hidden");
        heartsValueEl.textContent = "❤️".repeat(Math.max(0, state.hearts)) + "🤍".repeat(Math.max(0, 3 - state.hearts));
      } else {
        heartsPillEl.classList.add("hidden");
      }
    }

    if (turboFillEl) {
      const pct = state.turboTimer > 0 ? 100 : Math.min(100, (state.turboCharge / state.turboMax) * 100);
      turboFillEl.style.width = `${pct}%`;
    }

    if (btnTurbo) {
      const ready = state.turboCharge >= state.turboMax || state.turboTimer > 0;
      btnTurbo.classList.toggle("turbo-ready", ready);
    }
  }

  function showBanner(text, duration = 2.0) {
    if (!partyBanner) return;
    partyBanner.textContent = text;
    partyBanner.classList.remove("hidden");
    state.partyTimer = duration;
  }

  // -------------------- PARTICLES & FLOATING TEXT --------------------
  function spawnSplash(x, y, count = 10, color = "#7dd3fc") {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd - 40,
        vy: Math.sin(angle) * spd - 35,
        r: 3 + Math.random() * 5,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        gravity: 260,
      });
    }
  }

  function spawnLavaEmber(x, y) {
    state.particles.push({
      x,
      y,
      vx: 25 + Math.random() * 90,
      vy: -50 - Math.random() * 110,
      r: 2.5 + Math.random() * 4.5,
      color: Math.random() < 0.5 ? "#fde047" : "#fb923c",
      life: 0.6 + Math.random() * 0.6,
      maxLife: 1.2,
      gravity: -20,
    });
  }

  function addFloatingText(x, y, text, color = "#fef08a") {
    state.floatingTexts.push({ x, y, text, color, life: 0.95, maxLife: 0.95 });
  }

  // -------------------- PLAYER ACTIONS --------------------
  function setLane(newLane) {
    if (state.phase !== "playing") return;
    const clamped = Math.max(0, Math.min(2, newLane));
    if (clamped !== state.lane) {
      state.lane = clamped;
      state.boatTargetY = getLaneY(clamped);
      LavaAudio.steer();
      spawnSplash(getBoatX() - 20, state.boatY + 18, 7, "#bae6fd");
    }
  }

  function moveUp() {
    setLane(state.lane - 1);
  }

  function moveDown() {
    setLane(state.lane + 1);
  }

  function triggerKentTurbo() {
    if (state.phase !== "playing") return;

    if (state.turboCharge >= state.turboMax && state.turboTimer <= 0) {
      // FULL KENT WATER-TRUNK TURBO!
      state.turboCharge = 0;
      state.turboTimer = 3.6;
      state.lavaDanger = Math.max(0.08, state.lavaDanger - 0.48);
      LavaAudio.elephantTurbo();
      showBanner("💦 TURBO DO KENT! LAVA PRA TRÁS! 🐘", 2.2);
      addFloatingText(getBoatX() + 10, state.boatY - 58, "TURBO SPLASH! 💦", "#38bdf8");
      spawnSplash(getBoatX() + 30, state.boatY, 22, "#38bdf8");
      if (typeof window.__spawnDannyConfetti === "function") {
        window.__spawnDannyConfetti(16);
      }
      updateHud();
    } else if (state.turboTimer <= 0 && state.miniSplashTimer <= 0) {
      // Fun playful mini-splash anytime a toddler taps the button!
      state.miniSplashTimer = 0.55;
      state.lavaDanger = Math.max(0.12, state.lavaDanger - 0.08);
      LavaAudio.waterDrop();
      spawnSplash(getBoatX() - 36, state.boatY - 6, 12, "#7dd3fc");
      addFloatingText(getBoatX() - 10, state.boatY - 46, "SPLASH! 💦", "#bae6fd");
    }
  }

  // -------------------- SPAWNING --------------------
  function spawnObstacle() {
    const lane = Math.floor(Math.random() * 3);
    const types = ["rock", "log", "lavabubble"];
    const type = types[Math.floor(Math.random() * types.length)];
    const size = Math.max(38, Math.min(56, getRiverBounds().riverH * 0.22));

    state.obstacles.push({
      lane,
      x: W + 80,
      y: getLaneY(lane),
      r: size * 0.52,
      size,
      type,
      bobOffset: Math.random() * Math.PI * 2,
      hit: false,
    });

    // Always place a helpful star or water drop in a SAFE different lane!
    if (Math.random() < 0.78) {
      const safeLanes = [0, 1, 2].filter((l) => l !== lane);
      const safeLane = safeLanes[Math.floor(Math.random() * safeLanes.length)];
      const roll = Math.random();
      let kind = "star";
      if (roll < 0.42) kind = "water";
      else if (roll > 0.92 && state.shieldTimer <= 0) kind = "shield";

      state.pickups.push({
        lane: safeLane,
        x: W + 95 + Math.random() * 60,
        y: getLaneY(safeLane),
        r: 24,
        kind,
        phase: Math.random() * Math.PI * 2,
        collected: false,
      });
    }
  }

  function spawnExtraPickup() {
    const lane = Math.floor(Math.random() * 3);
    // Avoid overlapping an existing obstacle at spawn edge
    const crowded = state.obstacles.some((o) => o.lane === lane && o.x > W - 120);
    if (crowded) return;
    const kind = Math.random() < 0.55 ? "star" : "water";
    state.pickups.push({
      lane,
      x: W + 70,
      y: getLaneY(lane),
      r: 24,
      kind,
      phase: Math.random() * Math.PI * 2,
      collected: false,
    });
  }

  // -------------------- GAME FLOW --------------------
  function resetState(startPlaying) {
    state.phase = startPlaying ? "playing" : "start";
    state.stars = 0;
    state.distance = 0;
    state.nextMilestone = 100;
    state.hearts = 3;
    state.lane = 1;
    state.boatTargetY = getLaneY(1);
    state.boatY = state.boatTargetY;
    state.boatVy = 0;
    state.boatTilt = 0;
    state.boatHitTimer = 0;
    state.invulnTimer = 0;
    state.shieldTimer = 0;
    state.turboCharge = 1;
    state.turboTimer = 0;
    state.miniSplashTimer = 0;
    state.lavaDanger = 0.22;
    state.shakeTimer = 0;
    state.partyTimer = 0;
    state.obstacles = [];
    state.pickups = [];
    state.particles = [];
    state.floatingTexts = [];
    state.spawnTimer = 1.0;
    state.pickupTimer = 0.65;

    if (partyBanner) partyBanner.classList.add("hidden");
    if (startOverlay) startOverlay.classList.toggle("hidden", startPlaying);
    if (gameoverOverlay) gameoverOverlay.classList.add("hidden");

    updateHud();
  }

  function startGame() {
    resetState(true);
    LavaAudio.startBgm();
    showBanner("🌋 VAMOS FUGIR DA LAVA! 🚤", 1.8);
  }

  function triggerGameOver() {
    state.phase = "gameover";
    LavaAudio.stopBgm();
    LavaAudio.bump();
    if (finalStarsEl) finalStarsEl.textContent = String(state.stars);
    if (finalDistEl) finalDistEl.textContent = `${Math.floor(state.distance)}m`;
    if (gameoverOverlay) gameoverOverlay.classList.remove("hidden");
  }

  // -------------------- UPDATE LOOP --------------------
  function update(dt) {
    state.time += dt;

    if (state.partyTimer > 0) {
      state.partyTimer -= dt;
      if (state.partyTimer <= 0 && partyBanner) {
        partyBanner.classList.add("hidden");
      }
    }

    const preset = SPEED_PRESETS[state.speedKey] || SPEED_PRESETS.slow;

    if (state.phase !== "playing") {
      // Gentle idle animation on start screen
      state.scrollX += 90 * dt;
      state.boatY = getLaneY(1) + Math.sin(state.time * 3.2) * 7;
      if (Math.random() < dt * 8) {
        spawnLavaEmber(W * 0.1 + Math.random() * 40, getRiverBounds().riverTop + Math.random() * getRiverBounds().riverH);
      }
      updateParticles(dt);
      return;
    }

    const speedMult = state.turboTimer > 0 ? 1.55 : state.boatHitTimer > 0 ? 0.65 : 1.0;
    const speed = preset.baseSpeed * speedMult;
    state.scrollX += speed * dt;
    state.distance += (speed * dt) / 28;

    // Milestone celebrations!
    if (state.distance >= state.nextMilestone) {
      state.nextMilestone += 100;
      LavaAudio.fanfare();
      showBanner(`🎉 ${Math.floor(state.distance)}m! DANNY E KENT ARRASANDO! 🌈`, 2.2);
      if (typeof window.__spawnDannyConfetti === "function") {
        window.__spawnDannyConfetti(26);
      }
    }

    // Timers
    if (state.boatHitTimer > 0) state.boatHitTimer = Math.max(0, state.boatHitTimer - dt);
    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
    if (state.shieldTimer > 0) state.shieldTimer = Math.max(0, state.shieldTimer - dt);
    if (state.turboTimer > 0) state.turboTimer = Math.max(0, state.turboTimer - dt);
    if (state.miniSplashTimer > 0) state.miniSplashTimer = Math.max(0, state.miniSplashTimer - dt);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);

    // Smooth boat lane movement
    state.boatTargetY = getLaneY(state.lane);
    const dy = state.boatTargetY - state.boatY;
    state.boatY += dy * Math.min(1, dt * 11.5);
    state.boatTilt = Math.max(-0.22, Math.min(0.22, dy * 0.0032));

    // Lava danger drifts gently back to safe baseline during clean sailing
    if (state.turboTimer > 0) {
      state.lavaDanger = Math.max(0.06, state.lavaDanger - dt * 0.25);
    } else {
      const targetDanger = state.mode === "hearts" ? 0.22 + (3 - state.hearts) * 0.22 : 0.22;
      state.lavaDanger += (targetDanger - state.lavaDanger) * Math.min(1, dt * 0.9);
    }

    // Ambient wake & lava embers
    const boatX = getBoatX();
    if (Math.random() < dt * (state.turboTimer > 0 ? 34 : 14)) {
      state.particles.push({
        x: boatX - 52,
        y: state.boatY + 18 + (Math.random() - 0.5) * 14,
        vx: -speed * 0.55 - Math.random() * 40,
        vy: (Math.random() - 0.5) * 35,
        r: state.turboTimer > 0 ? 5 + Math.random() * 4 : 3 + Math.random() * 3,
        color: state.turboTimer > 0 ? (Math.random() < 0.5 ? "#38bdf8" : "#fde047") : "#e0f2fe",
        life: 0.42,
        maxLife: 0.42,
        gravity: 0,
      });
    }

    // Kent's trunk spraying water back toward the lava during Turbo or Mini-Splash!
    if ((state.turboTimer > 0 || state.miniSplashTimer > 0) && Math.random() < dt * 42) {
      state.particles.push({
        x: boatX - 28,
        y: state.boatY - 22,
        vx: -260 - Math.random() * 140,
        vy: -30 + (Math.random() - 0.5) * 70,
        r: 4 + Math.random() * 4.5,
        color: Math.random() < 0.65 ? "#38bdf8" : "#e0f2fe",
        life: 0.5,
        maxLife: 0.5,
        gravity: 160,
      });
    }

    const lavaFrontX = getLavaFrontX();
    if (Math.random() < dt * 16) {
      const { riverTop, riverH } = getRiverBounds();
      spawnLavaEmber(lavaFrontX - 18 + Math.random() * 28, riverTop + Math.random() * riverH);
    }

    // Spawners
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      state.spawnTimer = preset.spawnMin + Math.random() * (preset.spawnMax - preset.spawnMin);
    }

    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnExtraPickup();
      state.pickupTimer = 1.45 + Math.random() * 1.1;
    }

    // Update obstacles & check collision
    const boatHitRx = 52;
    const boatHitRy = 25;

    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const o = state.obstacles[i];
      o.x -= speed * dt;
      o.y = getLaneY(o.lane) + Math.sin(state.time * 4 + o.bobOffset) * 3;

      if (!o.hit) {
        const dx = Math.abs(o.x - boatX);
        const ddy = Math.abs(o.y - (state.boatY + 6));
        if (dx < boatHitRx + o.r * 0.72 && ddy < boatHitRy + o.r * 0.62) {
          o.hit = true;
          if (state.turboTimer > 0 || state.shieldTimer > 0) {
            // Smash right through safely!
            LavaAudio.star();
            spawnSplash(o.x, o.y, 14, "#fde047");
            addFloatingText(o.x, o.y - 24, "BOOM! ✨", "#fde047");
            state.obstacles.splice(i, 1);
            continue;
          } else if (state.invulnTimer <= 0) {
            state.boatHitTimer = 0.45;
            state.invulnTimer = 1.35;
            state.shakeTimer = 0.35;
            state.lavaDanger = Math.min(0.92, state.lavaDanger + 0.32);
            LavaAudio.bump();
            spawnSplash(o.x, o.y, 16, "#fb923c");
            addFloatingText(boatX, state.boatY - 52, "OPA! 🌊", "#fef08a");

            if (state.mode === "hearts") {
              state.hearts--;
              updateHud();
              if (state.hearts <= 0) {
                triggerGameOver();
                return;
              }
            } else {
              // Kids mode: Kent automatically splashes to keep lava away!
              state.miniSplashTimer = 0.6;
            }
          }
        }
      }

      if (o.x < -100) {
        state.obstacles.splice(i, 1);
      }
    }

    // Update pickups
    for (let i = state.pickups.length - 1; i >= 0; i--) {
      const p = state.pickups[i];
      p.x -= speed * dt;
      p.y = getLaneY(p.lane) + Math.sin(state.time * 5 + p.phase) * 6;

      if (!p.collected) {
        const dx = Math.abs(p.x - boatX);
        const ddy = Math.abs(p.y - state.boatY);
        if (dx < 60 && ddy < 46) {
          p.collected = true;
          if (p.kind === "star") {
            state.stars++;
            LavaAudio.star();
            spawnSplash(p.x, p.y, 10, "#fde047");
            addFloatingText(p.x, p.y - 20, "+1 ⭐", "#fef08a");
          } else if (p.kind === "water") {
            state.turboCharge = Math.min(state.turboMax, state.turboCharge + 1);
            LavaAudio.waterDrop();
            spawnSplash(p.x, p.y, 12, "#38bdf8");
            if (state.turboCharge >= state.turboMax) {
              addFloatingText(p.x, p.y - 22, "TURBO PRONTO! 💦", "#38bdf8");
              // Auto-trigger for young toddlers after a beat, OR let them tap! Actually auto-triggering or pulsing is super fun — let's auto-trigger in Kids mode if already full on next drop, and pulse button when full!
            } else {
              addFloatingText(p.x, p.y - 20, "ÁGUA! 💧", "#7dd3fc");
            }
          } else if (p.kind === "shield") {
            state.shieldTimer = 7.5;
            LavaAudio.shield();
            spawnSplash(p.x, p.y, 16, "#c084fc");
            addFloatingText(p.x, p.y - 24, "ESCUDO ARCO-ÍRIS! 🌈", "#f0abfc");
          }
          state.pickups.splice(i, 1);
          updateHud();
          continue;
        }
      }

      if (p.x < -80) {
        state.pickups.splice(i, 1);
      }
    }

    updateParticles(dt);
    updateHud();
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 48 * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }
  }

  // -------------------- RENDERING --------------------
  function getLavaFrontX() {
    const minX = Math.max(46, W * 0.08);
    const maxX = Math.max(100, getBoatX() - 96);
    return minX + (maxX - minX) * state.lavaDanger;
  }

  function drawSkyAndVolcanoes() {
    const { riverTop } = getRiverBounds();

    // Warm tropical-volcano sunset sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, riverTop);
    skyGrad.addColorStop(0, "#4c1d95");
    skyGrad.addColorStop(0.45, "#ea580c");
    skyGrad.addColorStop(1, "#facc15");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, riverTop + 10);

    // Glowing Sun / Volcanic glow
    ctx.save();
    ctx.fillStyle = "rgba(254, 240, 138, 0.35)";
    ctx.beginPath();
    ctx.arc(W * 0.78, riverTop * 0.42, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(W * 0.78, riverTop * 0.42, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Parallax Volcanoes
    const volSpacing = 280;
    const offset = (state.scrollX * 0.18) % volSpacing;
    for (let x = -offset - volSpacing; x < W + volSpacing; x += volSpacing) {
      const baseW = 190;
      const peakH = Math.min(riverTop * 0.82, 110);
      const peakX = x + baseW * 0.5;
      const peakY = riverTop - peakH;

      // Mountain body
      ctx.fillStyle = "#451a03";
      ctx.beginPath();
      ctx.moveTo(x, riverTop);
      ctx.lineTo(peakX - 24, peakY);
      ctx.lineTo(peakX + 24, peakY);
      ctx.lineTo(x + baseW, riverTop);
      ctx.closePath();
      ctx.fill();

      // Glowing lava rim at crater
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.ellipse(peakX, peakY + 2, 24, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.ellipse(peakX, peakY + 1, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lava trickle down the slope
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(peakX - 6, peakY + 4);
      ctx.quadraticCurveTo(peakX - 18, peakY + peakH * 0.45, peakX - 8, peakY + peakH * 0.75);
      ctx.stroke();
    }

    // Top rocky volcanic river bank
    ctx.fillStyle = "#57534e";
    ctx.fillRect(0, riverTop - 14, W, 18);
    ctx.fillStyle = "#78716c";
    const rockStep = 64;
    const bankOff = (state.scrollX * 0.75) % rockStep;
    for (let x = -bankOff - rockStep; x < W + rockStep; x += rockStep) {
      ctx.beginPath();
      ctx.ellipse(x + 28, riverTop - 6, 26, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawRiver() {
    const { riverTop, riverBottom, riverH } = getRiverBounds();

    // Bright turquoise-blue water gradient
    const waterGrad = ctx.createLinearGradient(0, riverTop, 0, riverBottom);
    waterGrad.addColorStop(0, "#0284c7");
    waterGrad.addColorStop(0.5, "#0ea5e9");
    waterGrad.addColorStop(1, "#0369a1");
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, riverTop, W, riverH);

    // Subtle lane divider wave guides (super clear for 3-year-olds!)
    const laneH = riverH / 3;
    ctx.save();
    ctx.strokeStyle = "rgba(224, 242, 254, 0.25)";
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 22]);
    ctx.lineDashOffset = state.scrollX * 0.9;
    for (let l = 1; l <= 2; l++) {
      const ly = riverTop + laneH * l;
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(W, ly);
      ctx.stroke();
    }
    ctx.restore();

    // Animated shimmering water streaks
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    const waveGap = 130;
    const waveOff = state.scrollX % waveGap;
    for (let row = 0; row < 3; row++) {
      const yBase = getLaneY(row) + (row % 2 === 0 ? -16 : 16);
      for (let x = -waveOff - waveGap; x < W + waveGap; x += waveGap) {
        const sx = x + row * 44;
        ctx.beginPath();
        ctx.moveTo(sx, yBase);
        ctx.quadraticCurveTo(sx + 20, yBase - 4, sx + 40, yBase);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Bottom rocky volcanic bank
    ctx.fillStyle = "#44403c";
    ctx.fillRect(0, riverBottom, W, H - riverBottom);
    ctx.fillStyle = "#57534e";
    const rockStep = 72;
    const botOff = (state.scrollX * 0.95) % rockStep;
    for (let x = -botOff - rockStep; x < W + rockStep; x += rockStep) {
      ctx.beginPath();
      ctx.ellipse(x + 32, riverBottom + 6, 30, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawObstacle(o) {
    ctx.save();
    ctx.translate(o.x, o.y);

    // Water foam ring around base
    ctx.fillStyle = "rgba(224, 242, 254, 0.55)";
    ctx.beginPath();
    ctx.ellipse(0, o.r * 0.55, o.r * 1.15, o.r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    if (o.type === "rock") {
      // Cartoon volcanic rock
      ctx.fillStyle = "#44403c";
      ctx.strokeStyle = "#1c1917";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-o.r, o.r * 0.48);
      ctx.lineTo(-o.r * 0.72, -o.r * 0.52);
      ctx.lineTo(-o.r * 0.1, -o.r * 0.82);
      ctx.lineTo(o.r * 0.65, -o.r * 0.42);
      ctx.lineTo(o.r, o.r * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Highlight & glowing crack
      ctx.fillStyle = "#78716c";
      ctx.beginPath();
      ctx.moveTo(-o.r * 0.55, -o.r * 0.35);
      ctx.lineTo(-o.r * 0.08, -o.r * 0.65);
      ctx.lineTo(o.r * 0.12, -o.r * 0.18);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(o.r * 0.15, -o.r * 0.35);
      ctx.lineTo(o.r * 0.35, 0);
      ctx.lineTo(o.r * 0.22, o.r * 0.28);
      ctx.stroke();
    } else if (o.type === "log") {
      // Floating cartoon wooden log
      ctx.fillStyle = "#92400e";
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-o.r * 1.08, -o.r * 0.42, o.r * 2.16, o.r * 0.84, 14);
      ctx.fill();
      ctx.stroke();

      // Wood grain lines
      ctx.strokeStyle = "#b45309";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-o.r * 0.7, -o.r * 0.1);
      ctx.lineTo(o.r * 0.4, -o.r * 0.1);
      ctx.moveTo(-o.r * 0.4, o.r * 0.18);
      ctx.lineTo(o.r * 0.65, o.r * 0.18);
      ctx.stroke();

      // Cut end ring
      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.ellipse(o.r * 0.92, 0, o.r * 0.24, o.r * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else {
      // Bubbling Lava Rock!
      const pulse = 1 + Math.sin(state.time * 8 + o.bobOffset) * 0.08;
      ctx.scale(pulse, pulse);

      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, o.r * 1.25);
      glow.addColorStop(0, "rgba(253, 224, 71, 0.95)");
      glow.addColorStop(0.55, "rgba(249, 115, 22, 0.85)");
      glow.addColorStop(1, "rgba(239, 68, 68, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, o.r * 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ef4444";
      ctx.strokeStyle = "#7f1d1d";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 2, o.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(-o.r * 0.2, -o.r * 0.14, o.r * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPickup(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const pulse = 1 + Math.sin(state.time * 6 + p.phase) * 0.1;
    ctx.scale(pulse, pulse);

    if (p.kind === "star") {
      // Glowing golden star
      ctx.fillStyle = "rgba(254, 240, 138, 0.45)";
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "#b45309";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 18 : 8.5;
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const sx = Math.cos(ang) * rad;
        const sy = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === "water") {
      // Sparkling Kent Water Drop!
      ctx.fillStyle = "rgba(56, 189, 248, 0.42)";
      ctx.beginPath();
      ctx.arc(0, 2, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, -19);
      ctx.bezierCurveTo(14, -2, 16, 15, 0, 17);
      ctx.bezierCurveTo(-16, 15, -14, -2, 0, -19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // White shine
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(-5, 3, 3.2, 5.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === "shield") {
      // Rainbow Life-Ring Shield!
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 6;
      ctx.setLineDash([12, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  function drawBoatWithDannyAndKent() {
    const bx = getBoatX();
    const by = state.boatY;
    const bob = Math.sin(state.time * 7.5) * 3.5;

    ctx.save();
    ctx.translate(bx, by + bob);
    ctx.rotate(state.boatTilt + Math.sin(state.time * 6) * 0.03);

    // Blink gently during brief invulnerability
    if (state.invulnTimer > 0 && Math.floor(state.time * 16) % 2 === 0) {
      ctx.globalAlpha = 0.6;
    }

    const scale = Math.max(1.05, Math.min(1.52, H / 345));
    ctx.scale(scale, scale);

    // Water shadow under boat
    ctx.fillStyle = "rgba(12, 74, 110, 0.35)";
    ctx.beginPath();
    ctx.ellipse(2, 28, 78, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // --- BACK RIM OF BOAT (behind characters) ---
    ctx.fillStyle = "#92400e";
    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-72, 0);
    ctx.quadraticCurveTo(0, -10, 76, -2);
    ctx.lineTo(60, 18);
    ctx.lineTo(-60, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Little adventure flag at the stern (back)
    const flagWave = Math.sin(state.time * 12) * 5;
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-66, 2);
    ctx.lineTo(-72, -46);
    ctx.stroke();
    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-72, -46);
    ctx.quadraticCurveTo(-88, -42 + flagWave, -100, -38 + flagWave);
    ctx.lineTo(-71, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // --- DANNY GO (back-left seat, standing steady & pointing ahead!) ---
    const dannyImg = state.turboTimer > 0 && sprites.dannyCheerReady ? sprites.dannyCheer : sprites.danny;
    if (sprites.dannyReady) {
      const dH = 96;
      const dW = (dannyImg.naturalWidth / Math.max(1, dannyImg.naturalHeight)) * dH;
      const dBounce = Math.abs(Math.sin(state.time * 6.5)) * -3;
      ctx.save();
      ctx.translate(-26, -30 + dBounce);
      ctx.drawImage(dannyImg, -dW * 0.5, -dH * 0.56, dW, dH);
      ctx.restore();
    }

    // --- KENT THE ELEPHANT (front-right seat, cheering & spraying water!) ---
    if (sprites.kentReady) {
      const kH = 92;
      const kW = (sprites.kent.naturalWidth / Math.max(1, sprites.kent.naturalHeight)) * kH;
      const kBounce = Math.abs(Math.sin(state.time * 7.5 + 1.2)) * -4.5;
      const kTilt = state.turboTimer > 0 ? -0.1 : 0.04;
      ctx.save();
      ctx.translate(26, -28 + kBounce);
      ctx.rotate(kTilt);
      ctx.drawImage(sprites.kent, -kW * 0.5, -kH * 0.54, kW, kH);
      ctx.restore();
    }

    // --- FRONT HULL OF BOAT (in front of their waists so they sit INSIDE the boat!) ---
    const hullGrad = ctx.createLinearGradient(0, -2, 0, 32);
    hullGrad.addColorStop(0, "#f59e0b");
    hullGrad.addColorStop(0.55, "#d97706");
    hullGrad.addColorStop(1, "#92400e");
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-74, -1);
    ctx.quadraticCurveTo(0, 11, 86, -4); // curved bow pointing right
    ctx.quadraticCurveTo(74, 28, 48, 30);
    ctx.lineTo(-52, 30);
    ctx.quadraticCurveTo(-72, 26, -74, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright Teal Danny Go Racing Stripe on the boat!
    ctx.strokeStyle = "#18b8c8";
    ctx.lineWidth = 7.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-60, 13);
    ctx.quadraticCurveTo(4, 21, 70, 11);
    ctx.stroke();

    // Cute star emblem on the bow
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(44, 13, 6, 0, Math.PI * 2);
    ctx.fill();

    // Animated Paddle!
    const paddleAngle = Math.sin(state.time * (state.turboTimer > 0 ? 18 : 10)) * 0.55;
    ctx.save();
    ctx.translate(-14, 6);
    ctx.rotate(paddleAngle);
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-8, 28);
    ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    ctx.strokeStyle = "#0369a1";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-9, 28, 7, 13, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // White splash foam at boat bow
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.beginPath();
    ctx.ellipse(62, 22, 16, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Rainbow Shield Bubble if active!
    if (state.shieldTimer > 0) {
      ctx.strokeStyle = `hsl(${(state.time * 180) % 360}, 95%, 65%)`;
      ctx.lineWidth = 5;
      ctx.fillStyle = "rgba(192, 132, 252, 0.16)";
      ctx.beginPath();
      ctx.ellipse(2, -10, 88, 66, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawLavaWave() {
    const { riverTop, riverBottom, riverH } = getRiverBounds();
    const frontX = getLavaFrontX();

    ctx.save();

    // Outer fiery heat glow ahead of the lava wall
    const glowGrad = ctx.createLinearGradient(frontX - 30, 0, frontX + 68, 0);
    glowGrad.addColorStop(0, "rgba(249, 115, 22, 0.65)");
    glowGrad.addColorStop(1, "rgba(249, 115, 22, 0)");
    ctx.fillStyle = glowGrad;
    ctx.fillRect(frontX - 30, riverTop - 18, 98, riverH + 36);

    // Main molten lava body (fills from x=0 to wavy frontX)
    const lavaGrad = ctx.createLinearGradient(0, 0, frontX + 20, 0);
    lavaGrad.addColorStop(0, "#991b1b");
    lavaGrad.addColorStop(0.5, "#ea580c");
    lavaGrad.addColorStop(0.85, "#f97316");
    lavaGrad.addColorStop(1, "#fde047");

    ctx.fillStyle = lavaGrad;
    ctx.beginPath();
    ctx.moveTo(0, riverTop - 16);
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = riverTop - 16 + t * (riverH + 32);
      const wave =
        Math.sin(t * Math.PI * 5 + state.time * 7.5) * 14 +
        Math.cos(t * Math.PI * 3 - state.time * 5.2) * 8;
      ctx.lineTo(frontX + wave, y);
    }
    ctx.lineTo(0, riverBottom + 16);
    ctx.closePath();
    ctx.fill();

    // Bright glowing yellow-white lava crest
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = riverTop - 14 + t * (riverH + 28);
      const wave =
        Math.sin(t * Math.PI * 5 + state.time * 7.5) * 14 +
        Math.cos(t * Math.PI * 3 - state.time * 5.2) * 8;
      if (i === 0) ctx.moveTo(frontX + wave - 2, y);
      else ctx.lineTo(frontX + wave - 2, y);
    }
    ctx.stroke();

    // Bubbling lava blobs inside the wave
    for (let b = 0; b < 5; b++) {
      const bx = Math.max(14, frontX - 24 - (b % 3) * 18);
      const by = riverTop + ((b + 0.5) / 5) * riverH + Math.sin(state.time * 4 + b) * 10;
      const br = 6 + Math.abs(Math.sin(state.time * 5 + b * 1.7)) * 7;
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawParticlesAndTexts() {
    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.textAlign = "center";
    ctx.font = '700 22px "Fredoka", system-ui, sans-serif';
    for (const ft of state.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.lineWidth = 5;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.75)";
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  function render() {
    ctx.save();
    if (state.shakeTimer > 0) {
      const mag = (state.shakeTimer / 0.35) * 7;
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    drawSkyAndVolcanoes();
    drawRiver();

    // Draw pickups & obstacles sorted slightly by lane so lower lanes overlap upper lanes naturally
    for (const p of state.pickups) drawPickup(p);
    for (const o of state.obstacles) drawObstacle(o);

    drawBoatWithDannyAndKent();
    drawLavaWave();
    drawParticlesAndTexts();

    ctx.restore();
  }

  // -------------------- MAIN RAF LOOP --------------------
  function loop(ts) {
    if (!isActive) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  // -------------------- INPUT HANDLERS --------------------
  function handleCanvasPointer(clientY) {
    if (state.phase !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const y = clientY - rect.top;
    const { riverTop, riverH } = getRiverBounds();
    const rel = (y - riverTop) / riverH;
    if (rel < 0.33) setLane(0);
    else if (rel < 0.67) setLane(1);
    else setLane(2);
  }

  let pointerDown = false;
  canvas.addEventListener("pointerdown", (e) => {
    pointerDown = true;
    handleCanvasPointer(e.clientY);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (pointerDown) handleCanvasPointer(e.clientY);
  });
  window.addEventListener("pointerup", () => {
    pointerDown = false;
  });

  if (btnUp) {
    btnUp.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      moveUp();
    });
  }
  if (btnDown) {
    btnDown.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      moveDown();
    });
  }
  if (btnTurbo) {
    btnTurbo.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      triggerKentTurbo();
    });
  }

  if (btnPlay) btnPlay.addEventListener("click", startGame);
  if (btnReplay) btnReplay.addEventListener("click", startGame);

  if (btnSpeed) {
    btnSpeed.addEventListener("click", () => {
      state.speedKey = state.speedKey === "slow" ? "fast" : "slow";
      if (speedIconEl) speedIconEl.textContent = SPEED_PRESETS[state.speedKey].icon;
      btnSpeed.title = `Velocidade: ${SPEED_PRESETS[state.speedKey].label}`;
      LavaAudio.steer();
    });
  }

  if (btnMode) {
    btnMode.addEventListener("click", () => {
      state.mode = state.mode === "kids" ? "hearts" : "kids";
      if (modeIconEl) modeIconEl.textContent = state.mode === "kids" ? "♾️" : "❤️";
      btnMode.title = state.mode === "kids" ? "Modo Livre (Kids)" : "Modo Desafio (3 Vidas)";
      if (state.mode === "hearts") state.hearts = 3;
      updateHud();
      LavaAudio.steer();
    });
  }

  window.addEventListener("keydown", (e) => {
    if (!isActive) return;
    if (state.phase === "start" && (e.code === "Space" || e.code === "Enter")) {
      e.preventDefault();
      startGame();
      return;
    }
    if (state.phase === "gameover" && (e.code === "Space" || e.code === "Enter")) {
      e.preventDefault();
      startGame();
      return;
    }
    if (state.phase !== "playing") return;

    if (e.code === "ArrowUp" || e.code === "KeyW") {
      e.preventDefault();
      moveUp();
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      e.preventDefault();
      moveDown();
    } else if (e.code === "Space" || e.code === "ArrowRight" || e.code === "KeyD") {
      e.preventDefault();
      triggerKentTurbo();
    }
  });

  window.addEventListener("resize", () => {
    if (isActive) resize();
  });

  // -------------------- PUBLIC HUB INTERFACE --------------------
  function enter() {
    isActive = true;
    LavaAudio.preload();
    requestAnimationFrame(() => {
      resize();
      resetState(false);
      lastTs = 0;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(loop);
    });
  }

  function exit() {
    isActive = false;
    LavaAudio.stopBgm();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  window.DannyLavaBoatGame = {
    enter,
    exit,
    setSoundEnabled: LavaAudio.setEnabled,
  };
})();
