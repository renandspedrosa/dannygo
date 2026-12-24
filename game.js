/* ============================================================================
   DANNY GO! PULA-PULA!
   Jogo simples, colorido e responsivo para crianças de 3 anos (PC e Celular)
   ============================================================================ */

(() => {
  "use strict";

  // Polyfill ctx.roundRect for older tablets/iPads handed to toddlers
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
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const startOverlay = document.getElementById("start-overlay");
  const gameoverOverlay = document.getElementById("gameover-overlay");
  const partyBanner = document.getElementById("party-banner");

  const scoreValueEl = document.getElementById("score-value");
  const jumpsValueEl = document.getElementById("jumps-value");
  const heartsPillEl = document.getElementById("hearts-pill");
  const heartsValueEl = document.getElementById("hearts-value");
  const partyFillEl = document.getElementById("party-fill");
  const finalStarsEl = document.getElementById("final-stars");
  const finalJumpsEl = document.getElementById("final-jumps");

  const btnPlay = document.getElementById("btn-play");
  const btnReplay = document.getElementById("btn-replay");
  const btnJump = document.getElementById("btn-jump");
  const btnWorld = document.getElementById("btn-world");
  const btnSpeed = document.getElementById("btn-speed");
  const btnMode = document.getElementById("btn-mode");
  const btnSound = document.getElementById("btn-sound");

  const worldIconEl = document.getElementById("world-icon");
  const speedIconEl = document.getElementById("speed-icon");
  const modeIconEl = document.getElementById("mode-icon");
  const soundIconEl = document.getElementById("sound-icon");
  const worldChips = document.querySelectorAll(".world-chip");

  // -------------------- SPRITE ASSETS --------------------
  const RUN_FRAME_COUNT = 6;
  const sprites = {
    run: new Image(),
    runFrames: [],
    runFramesLoaded: 0,
    jump: new Image(),
    runLoaded: false,
    jumpLoaded: false,
  };

  sprites.run.onload = () => {
    sprites.runLoaded = true;
  };
  sprites.jump.onload = () => {
    sprites.jumpLoaded = true;
  };
  sprites.run.src = "./assets/danny-run.png";
  sprites.jump.src = "./assets/danny-jump.png";

  for (let i = 0; i < RUN_FRAME_COUNT; i++) {
    const img = new Image();
    img.onload = () => {
      sprites.runFramesLoaded++;
    };
    img.src = `./assets/danny-run-${i}.png`;
    sprites.runFrames.push(img);
  }

  // Danny Go! friends (bear, robot & lightsaber) used as obstacles and power-ups
  const friendSprites = {};
  [
    ["bear", "./assets/characters/urso.svg"],
    ["robot", "./assets/characters/robo.svg"],
    ["saber", "./assets/characters/sabre.svg"],
  ].forEach(([key, src]) => {
    const img = new Image();
    img.src = src;
    friendSprites[key] = img;
  });

  function friendReady(key) {
    const img = friendSprites[key];
    return Boolean(img && img.complete && img.naturalWidth > 0);
  }

  // -------------------- SOUND ENGINE (Web Audio API - Mobile Safe) --------------------
  const Sound = (() => {
    let enabled = true;
    let musicTimer = null;
    let noteIndex = 0;

    // Playful C-major pentatonic kids' marimba riff
    const melody = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33];

    function getSharedContext() {
      if (!window.__dannyAudioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          if (navigator.audioSession) {
            navigator.audioSession.type = "playback";
          }
        } catch (_) {}
        window.__dannyAudioCtx = new AudioCtx();
      }
      return window.__dannyAudioCtx;
    }

    function ensureContext() {
      if (!enabled) return null;
      const ac = getSharedContext();
      if (!ac) return null;
      if (ac.state !== "running") {
        ac.resume().catch(() => {});
      }
      return ac;
    }

    function scheduleTone(ac, freq, duration, type, volume, freqEnd, delay) {
      const now = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    }

    function playTone(freq, duration, type = "sine", volume = 0.14, freqEnd = null, delay = 0) {
      const ac = ensureContext();
      if (!ac) return;
      if (ac.state !== "running") {
        ac.resume()
          .then(() => {
            if (enabled && ac.state === "running") {
              scheduleTone(ac, freq, duration, type, volume, freqEnd, delay);
            }
          })
          .catch(() => {});
        return;
      }
      scheduleTone(ac, freq, duration, type, volume, freqEnd, delay);
    }

    function jump(isDouble = false) {
      if (!isDouble) {
        playTone(300, 0.22, "triangle", 0.2, 680);
      } else {
        playTone(460, 0.18, "sine", 0.2, 980);
        playTone(690, 0.16, "triangle", 0.12, 1200, 0.05);
      }
    }

    function star() {
      playTone(880, 0.1, "sine", 0.16, 1175);
      playTone(1175, 0.14, "triangle", 0.14, 1568, 0.06);
    }

    function cleared() {
      playTone(523.25, 0.1, "triangle", 0.14);
      playTone(659.25, 0.1, "triangle", 0.14, null, 0.07);
      playTone(783.99, 0.16, "triangle", 0.16, null, 0.14);
    }

    function bump() {
      // Silly cartoon boing-wobble (funny, never scary!)
      playTone(280, 0.16, "sine", 0.18, 150);
      playTone(170, 0.22, "triangle", 0.16, 260, 0.1);
    }

    function party() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      notes.forEach((n, i) => {
        playTone(n, 0.16, "triangle", 0.18, null, i * 0.085);
      });
    }

    function startMusic() {
      stopMusic();
      if (!enabled) return;
      musicTimer = window.setInterval(() => {
        if (!enabled || state.phase !== "playing") return;
        const note = melody[noteIndex % melody.length];
        noteIndex++;
        playTone(note, 0.14, "sine", 0.045);
      }, 360);
    }

    function stopMusic() {
      if (musicTimer !== null) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
    }

    function setEnabled(val) {
      enabled = Boolean(val);
      soundIconEl.textContent = enabled ? "🔊" : "🔇";
      if (enabled && isGameActive && state.phase === "playing") {
        ensureContext();
        startMusic();
      } else if (!enabled) {
        stopMusic();
      }
    }

    function isEnabled() {
      return enabled;
    }

    function toggle() {
      setEnabled(!enabled);
      if (window.DannyHub && typeof window.DannyHub.setSoundEnabled === "function") {
        window.DannyHub.setSoundEnabled(enabled, true);
      }
    }

    return { ensureContext, jump, star, cleared, bump, party, startMusic, stopMusic, toggle, setEnabled, isEnabled };
  })();

  // -------------------- WORLDS CONFIG --------------------
  const WORLD_ORDER = ["park", "lava", "ice"];
  const WORLDS = {
    park: {
      name: "Parque do Danny",
      icon: "🌈",
      skyTop: "#38bdf8",
      skyBottom: "#bae6fd",
      hillBack: "#86efac",
      hillFront: "#4ade80",
      groundTop: "#22c55e",
      groundMain: "#d97706",
      groundStripe: "#16a34a",
      obstacles: ["cone", "drum", "duck", "dino", "bear", "bear"],
      hasRainbow: true,
      hasSnow: false,
      hasLavaBubbles: false,
    },
    lava: {
      name: "O Chão é Lava!",
      icon: "🌋",
      skyTop: "#fb923c",
      skyBottom: "#fef08a",
      hillBack: "#c2410c",
      hillFront: "#9a3412",
      groundTop: "#ff595e",
      groundMain: "#ea580c",
      groundStripe: "#facc15",
      obstacles: ["volcano", "lavaRock", "shark", "dino", "robot"],
      hasRainbow: false,
      hasSnow: false,
      hasLavaBubbles: true,
    },
    ice: {
      name: "Reino do Gelo!",
      icon: "❄️",
      skyTop: "#60a5fa",
      skyBottom: "#e0f2fe",
      hillBack: "#bfdbfe",
      hillFront: "#93c5fd",
      groundTop: "#ffffff",
      groundMain: "#38bdf8",
      groundStripe: "#bae6fd",
      obstacles: ["snowman", "penguin", "iceCube", "shark", "bear", "robot"],
      hasRainbow: false,
      hasSnow: true,
      hasLavaBubbles: false,
    },
  };

  const PRAISE_WORDS = ["PULOU!", "ISSO AÍ!", "UHUU!", "BRAVO!", "DANNY GO!", "SHOW!", "BOA!"];

  // -------------------- GAME STATE --------------------
  const state = {
    phase: "start", // "start" | "playing" | "gameover"
    worldKey: "park",
    fastMode: false, // false = 🐢 Devagar (3 anos), true = 🐇 Rápido
    challengeMode: false, // false = ♾️ Modo Livre (sem perder), true = ❤️ 3 Vidas
    hearts: 3,
    stars: 0,
    jumpsCleared: 0,
    partyStreak: 0,
    partyTimer: 0,
    gameoverCooldown: 0,
    time: 0,
    scrollX: 0,
    width: 800,
    height: 500,
    groundY: 390,
    scale: 1,
    spawnTimer: 1.3,
    extraStarTimer: 2.2,
    obstacles: [],
    collectibles: [],
    particles: [],
    popups: [],
    clouds: [],
    snowflakes: [],
    lavaBubbles: [],
  };

  const player = {
    x: 120,
    y: 0,
    vy: 0,
    width: 110,
    height: 135,
    onGround: true,
    jumpsLeft: 2,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    runPhase: 0,
    lastStepFrame: -1,
    squashX: 1,
    squashY: 1,
    wobbleTimer: 0,
    invulnTimer: 0,
  };

  // -------------------- RESPONSIVE SIZING --------------------
  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = Math.max(300, rect.width);
    state.height = Math.max(240, rect.height);

    canvas.width = Math.round(state.width * dpr);
    canvas.height = Math.round(state.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Adaptive proportions for desktop, tablet, mobile portrait & mobile landscape
    const isPortrait = state.height > state.width;
    state.groundY = Math.round(state.height * (isPortrait ? 0.76 : 0.8));

    const targetPlayerH = Math.max(88, Math.min(172, Math.min(state.height * 0.3, state.width * 0.28)));
    player.height = targetPlayerH;
    player.width = targetPlayerH * 0.88;
    state.scale = targetPlayerH / 135;

    // Position Danny comfortably to the left so kids have plenty of time to see obstacles
    player.x = Math.round(Math.max(26, Math.min(state.width * 0.16, 170)));

    if (player.onGround || state.phase !== "playing") {
      player.y = state.groundY - player.height;
    } else {
      player.y = Math.min(player.y, state.groundY - player.height);
    }

    initAmbientElements();
  }

  function initAmbientElements() {
    if (state.clouds.length === 0) {
      for (let i = 0; i < 6; i++) {
        state.clouds.push({
          x: Math.random() * state.width * 1.2,
          y: 30 + Math.random() * (state.groundY * 0.36),
          size: 28 + Math.random() * 34,
          speed: 14 + Math.random() * 18,
        });
      }
    }
    if (state.snowflakes.length === 0) {
      for (let i = 0; i < 36; i++) {
        state.snowflakes.push({
          x: Math.random() * state.width,
          y: Math.random() * state.height,
          r: 2 + Math.random() * 3.5,
          vy: 25 + Math.random() * 45,
          vx: -15 - Math.random() * 20,
        });
      }
    }
    if (state.lavaBubbles.length === 0) {
      for (let i = 0; i < 8; i++) {
        state.lavaBubbles.push({
          x: Math.random() * state.width,
          phase: Math.random() * Math.PI * 2,
          size: 7 + Math.random() * 10,
        });
      }
    }
  }

  // -------------------- CONTROLS & ACTIONS --------------------
  function getBaseSpeed() {
    // Gentle, toddler-friendly speed scaled to viewport
    const slowSpeed = Math.max(195, Math.min(315, state.width * 0.32));
    const fastSpeed = Math.max(290, Math.min(460, state.width * 0.45));
    const base = state.fastMode ? fastSpeed : slowSpeed;
    // Slight joyful boost during rainbow party!
    return state.partyTimer > 0 ? base * 1.08 : base;
  }

  function triggerJump() {
    Sound.ensureContext();

    if (state.phase === "start") {
      startGame();
      return;
    }
    if (state.phase === "gameover") {
      if (state.gameoverCooldown <= 0) {
        startGame();
      }
      return;
    }

    // Visual feedback on bottom button
    btnJump.classList.add("pressed");
    setTimeout(() => btnJump.classList.remove("pressed"), 110);

    // Buffer the jump so early presses right before landing still work!
    player.jumpBufferTimer = 0.16;
    tryExecuteJump();
  }

  function tryExecuteJump() {
    if (state.phase !== "playing") return;

    const canGroundJump = player.onGround || player.coyoteTimer > 0;
    const canDoubleJump = !canGroundJump && player.jumpsLeft > 0;

    if (!canGroundJump && !canDoubleJump) return;

    const jumpVelocity = -740 * Math.sqrt(state.scale);

    if (canGroundJump) {
      player.vy = jumpVelocity;
      player.onGround = false;
      player.coyoteTimer = 0;
      player.jumpsLeft = 1;
      player.squashX = 0.84;
      player.squashY = 1.22;
      Sound.jump(false);
      spawnBurst(player.x + player.width * 0.45, state.groundY - 4, 9, ["#ffffff", "#fef08a", "#38bdf8"]);
    } else if (canDoubleJump) {
      player.vy = jumpVelocity * 0.86;
      player.jumpsLeft = 0;
      player.squashX = 0.82;
      player.squashY = 1.24;
      Sound.jump(true);
      spawnBurst(
        player.x + player.width * 0.5,
        player.y + player.height * 0.82,
        14,
        ["#ff595e", "#ffca3a", "#4ade80", "#38bdf8", "#c084fc"]
      );
      addPopup("SUPER PULO! ✨", player.x + player.width * 0.6, player.y - 10, "#ffca3a");
    }

    player.jumpBufferTimer = 0;
  }

  function startGame() {
    Sound.ensureContext();
    state.phase = "playing";
    state.stars = 0;
    state.jumpsCleared = 0;
    state.partyStreak = 0;
    state.partyTimer = 0;
    state.hearts = 3;
    state.obstacles = [];
    state.collectibles = [];
    state.particles = [];
    state.popups = [];
    state.spawnTimer = 1.1;
    state.extraStarTimer = 2.0;

    player.y = state.groundY - player.height;
    player.vy = 0;
    player.onGround = true;
    player.jumpsLeft = 2;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.wobbleTimer = 0;
    player.invulnTimer = 0;
    player.runPhase = 0;
    player.lastStepFrame = -1;
    player.squashX = 1;
    player.squashY = 1;

    startOverlay.classList.add("hidden");
    gameoverOverlay.classList.add("hidden");
    partyBanner.classList.add("hidden");

    updateHud();
    Sound.startMusic();
    // Friendly starting cheer
    addPopup("VAMOS LÁ! 🚀", player.x + player.width * 0.6, player.y - 16, "#ffffff");
  }

  function setWorld(key) {
    if (!WORLDS[key]) return;
    state.worldKey = key;
    worldIconEl.textContent = WORLDS[key].icon;
    worldChips.forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.world === key);
    });
    // Add a fun splash of sparkles when switching world
    spawnBurst(state.width * 0.5, state.height * 0.4, 18, ["#ff595e", "#ffca3a", "#4ade80", "#38bdf8", "#ffffff"]);
  }

  function cycleWorld() {
    const idx = WORLD_ORDER.indexOf(state.worldKey);
    const next = WORLD_ORDER[(idx + 1) % WORLD_ORDER.length];
    setWorld(next);
    Sound.star();
  }

  function toggleSpeed() {
    state.fastMode = !state.fastMode;
    speedIconEl.textContent = state.fastMode ? "🐇" : "🐢";
    Sound.star();
    if (state.phase === "playing") {
      addPopup(
        state.fastMode ? "TURBO! 🐇" : "DEVAGAR! 🐢",
        state.width * 0.5,
        state.height * 0.32,
        "#ffffff"
      );
    }
  }

  function toggleMode() {
    state.challengeMode = !state.challengeMode;
    modeIconEl.textContent = state.challengeMode ? "❤️" : "♾️";
    heartsPillEl.classList.toggle("hidden", !state.challengeMode);
    if (state.challengeMode && state.hearts <= 0) {
      state.hearts = 3;
    }
    updateHud();
    Sound.star();
    if (state.phase === "playing") {
      addPopup(
        state.challengeMode ? "MODO 3 VIDAS ❤️" : "MODO LIVRE 🌈",
        state.width * 0.5,
        state.height * 0.32,
        "#ffffff"
      );
    }
  }

  function updateHud() {
    scoreValueEl.textContent = String(state.stars);
    jumpsValueEl.textContent = String(state.jumpsCleared);
    const pct = state.partyTimer > 0 ? 100 : Math.min(100, (state.partyStreak / 5) * 100);
    partyFillEl.style.width = `${pct}%`;

    if (state.challengeMode) {
      heartsPillEl.classList.remove("hidden");
      heartsValueEl.textContent = "❤️".repeat(Math.max(0, state.hearts)) + "🤍".repeat(Math.max(0, 3 - state.hearts));
    } else {
      heartsPillEl.classList.add("hidden");
    }
  }

  // -------------------- SPAWNERS --------------------
  function spawnObstacle() {
    const world = WORLDS[state.worldKey];
    const kind = world.obstacles[Math.floor(Math.random() * world.obstacles.length)];

    // Friendly, chunky, clearly readable obstacle sizes (never too tall for a 3-year-old's jump!)
    const s = state.scale;
    const baseW = (kind === "dino" ? 68 : kind === "shark" ? 72 : kind === "bear" ? 64 : 58) * s;
    const baseH =
      (kind === "snowman" ? 70 : kind === "cone" ? 60 : kind === "shark" ? 56 : kind === "bear" ? 66 : 64) * s;

    const obs = {
      kind,
      x: state.width + baseW + 30,
      y: state.groundY - baseH,
      w: baseW,
      h: baseH,
      passed: false,
      bounced: false,
      vx: 0,
      vy: 0,
      rot: 0,
      bobPhase: Math.random() * Math.PI * 2,
    };

    state.obstacles.push(obs);

    // Spawn a guiding golden star / lightning bolt / lightsaber right above the obstacle so toddlers naturally jump for it!
    const arcHeight = baseH + 72 * s;
    const roll = Math.random();
    state.collectibles.push({
      kind: roll < 0.62 ? "star" : roll < 0.84 ? "bolt" : "saber",
      x: obs.x + obs.w * 0.5,
      y: state.groundY - arcHeight,
      r: 22 * s,
      phase: Math.random() * Math.PI * 2,
      collected: false,
    });
  }

  function spawnBonusStar() {
    const s = state.scale;
    const high = Math.random() < 0.55;
    const roll = Math.random();
    state.collectibles.push({
      kind: roll < 0.7 ? "star" : roll < 0.88 ? "bolt" : "saber",
      x: state.width + 60,
      y: state.groundY - (high ? 130 : 54) * s,
      r: 21 * s,
      phase: Math.random() * Math.PI * 2,
      collected: false,
    });
  }

  function spawnFootstepDust() {
    const dustColor =
      state.worldKey === "lava"
        ? "#fde047"
        : state.worldKey === "ice"
          ? "#e0f2fe"
          : "#ffffff";
    const footX = player.x + player.width * 0.34;
    const footY = state.groundY - 4;
    for (let i = 0; i < 3; i++) {
      state.particles.push({
        x: footX + (Math.random() - 0.5) * 14 * state.scale,
        y: footY - Math.random() * 6 * state.scale,
        vx: -(75 + Math.random() * 90) * state.scale,
        vy: -(25 + Math.random() * 55) * state.scale,
        size: (6 + Math.random() * 6) * state.scale,
        color: dustColor,
        life: 0.28 + Math.random() * 0.16,
        maxLife: 0.44,
        shape: "circle",
        rot: 0,
      });
    }
  }

  function spawnBurst(x, y, count, colors) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 90 + Math.random() * 210;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: 5 + Math.random() * 7,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
        shape: Math.random() < 0.5 ? "circle" : "star",
        rot: Math.random() * Math.PI * 2,
      });
    }
  }

  function spawnConfettiRain(count = 16) {
    const colors = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#c084fc", "#ffffff"];
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x: Math.random() * state.width,
        y: -15 - Math.random() * 40,
        vx: (Math.random() - 0.5) * 90,
        vy: 130 + Math.random() * 140,
        size: 7 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1.8 + Math.random() * 0.8,
        maxLife: 2.6,
        shape: "confetti",
        rot: Math.random() * Math.PI * 2,
      });
    }
  }

  function addPopup(text, x, y, color = "#ffffff") {
    state.popups.push({
      text,
      x: Math.max(70, Math.min(state.width - 70, x)),
      y: Math.max(75, y),
      vy: -68,
      life: 1.05,
      maxLife: 1.05,
      color,
    });
  }

  // -------------------- UPDATE LOOP --------------------
  function update(dt) {
    state.time += dt;

    if (state.gameoverCooldown > 0) {
      state.gameoverCooldown = Math.max(0, state.gameoverCooldown - dt);
    }

    const speed = state.phase === "playing" ? getBaseSpeed() : 70;
    state.scrollX += speed * dt;

    // Update clouds
    for (const c of state.clouds) {
      c.x -= (c.speed + (state.phase === "playing" ? speed * 0.08 : 0)) * dt;
      if (c.x + c.size * 2.5 < 0) {
        c.x = state.width + c.size * 2;
        c.y = 26 + Math.random() * (state.groundY * 0.36);
      }
    }

    // Update snow (for Ice world)
    if (WORLDS[state.worldKey].hasSnow) {
      for (const f of state.snowflakes) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.y > state.height) {
          f.y = -6;
          f.x = Math.random() * state.width;
        }
        if (f.x < -6) f.x = state.width + 6;
      }
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.shape !== "confetti") {
        p.vy += 420 * dt;
      } else {
        p.rot += 5 * dt;
      }
    }

    // Update floating text popups
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      if (pop.life <= 0) {
        state.popups.splice(i, 1);
      }
    }

    // Idle animation on start screen
    if (state.phase !== "playing") {
      player.runPhase += dt * 7;
      player.y = state.groundY - player.height;
      return;
    }

    // Party mode celebration timer
    if (state.partyTimer > 0) {
      state.partyTimer -= dt;
      if (Math.random() < 0.35) {
        spawnConfettiRain(2);
      }
      // Rainbow sparkle trail behind Danny!
      if (Math.random() < 0.5) {
        const colors = ["#ff595e", "#ffca3a", "#4ade80", "#38bdf8", "#c084fc"];
        state.particles.push({
          x: player.x + player.width * 0.2,
          y: player.y + player.height * (0.3 + Math.random() * 0.5),
          vx: -speed * 0.35,
          vy: (Math.random() - 0.5) * 40,
          size: 6 + Math.random() * 5,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 0.45,
          maxLife: 0.45,
          shape: "star",
          rot: Math.random() * Math.PI,
        });
      }
      if (state.partyTimer <= 0) {
        state.partyTimer = 0;
        partyBanner.classList.add("hidden");
        updateHud();
      }
    }

    // Player physics (super floaty & forgiving!)
    const gravity = 1580 * state.scale;
    player.vy += gravity * dt;
    player.y += player.vy * dt;

    if (player.coyoteTimer > 0) player.coyoteTimer -= dt;
    if (player.jumpBufferTimer > 0) player.jumpBufferTimer -= dt;
    if (player.wobbleTimer > 0) player.wobbleTimer -= dt;
    if (player.invulnTimer > 0) player.invulnTimer -= dt;

    const floorY = state.groundY - player.height;
    if (player.y >= floorY) {
      if (!player.onGround) {
        // Soft bouncy landing squash
        player.squashX = 1.16;
        player.squashY = 0.86;
        spawnBurst(player.x + player.width * 0.45, state.groundY - 3, 5, ["#ffffff", "#e2e8f0"]);
      }
      player.y = floorY;
      player.vy = 0;
      player.onGround = true;
      player.jumpsLeft = 2;
      player.coyoteTimer = 0.13;

      if (player.jumpBufferTimer > 0) {
        tryExecuteJump();
      }
    } else {
      player.onGround = false;
    }

    // Smoothly return squash/stretch back to 1
    player.squashX += (1 - player.squashX) * Math.min(1, dt * 12);
    player.squashY += (1 - player.squashY) * Math.min(1, dt * 12);

    // Run cycle animation & footstep dust puffs
    if (player.onGround) {
      const baseFps = state.fastMode ? 15 : 11.5;
      const fps = state.partyTimer > 0 ? baseFps * 1.12 : baseFps;
      player.runPhase += dt * fps;
      const frameIdx = Math.floor(player.runPhase) % RUN_FRAME_COUNT;
      // Spawn cute cartoon footstep dust puffs on landing/contact frames (1 and 4)!
      if ((frameIdx === 1 || frameIdx === 4) && player.lastStepFrame !== frameIdx) {
        player.lastStepFrame = frameIdx;
        spawnFootstepDust();
      } else if (frameIdx !== 1 && frameIdx !== 4) {
        player.lastStepFrame = -1;
      }
    }

    // Spawn obstacles with wide, friendly toddler spacing
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      const minGap = state.fastMode ? 1.55 : 2.35;
      const randGap = state.fastMode ? 0.9 : 1.1;
      state.spawnTimer = minGap + Math.random() * randGap;
    }

    // Spawn occasional fun bonus star
    state.extraStarTimer -= dt;
    if (state.extraStarTimer <= 0) {
      spawnBonusStar();
      state.extraStarTimer = 2.4 + Math.random() * 1.8;
    }

    // Forgiving player hitbox (smaller than visual sticker so close calls favor the child!)
    const pBox = {
      x: player.x + player.width * 0.24,
      y: player.y + player.height * 0.18,
      w: player.width * 0.52,
      h: player.height * 0.72,
    };

    // Update obstacles
    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const obs = state.obstacles[i];

      if (obs.bounced) {
        // Silly cartoon bounce away after bump!
        obs.x += obs.vx * dt;
        obs.y += obs.vy * dt;
        obs.vy += 900 * dt;
        obs.rot += 7 * dt;
        if (obs.y > state.height + 150 || obs.x > state.width + 200) {
          state.obstacles.splice(i, 1);
        }
        continue;
      }

      obs.x -= speed * dt;
      obs.bobPhase += dt * 4.5;

      // Remove off-screen obstacles
      if (obs.x + obs.w < -80) {
        state.obstacles.splice(i, 1);
        continue;
      }

      // Check clean jump-over!
      if (!obs.passed && obs.x + obs.w < player.x + player.width * 0.2) {
        obs.passed = true;
        state.jumpsCleared++;
        state.stars++;
        state.partyStreak++;
        Sound.cleared();

        const word = PRAISE_WORDS[Math.floor(Math.random() * PRAISE_WORDS.length)];
        addPopup(word, player.x + player.width * 0.65, player.y - 12, "#fef08a");
        spawnBurst(player.x + player.width * 0.5, player.y + player.height * 0.4, 10, [
          "#ffca3a",
          "#4ade80",
          "#38bdf8",
          "#ffffff",
        ]);

        // Every 5 jumps -> RAINBOW DANNY GO! PARTY!
        if (state.partyStreak >= 5) {
          state.partyStreak = 0;
          state.partyTimer = 4.2;
          partyBanner.classList.remove("hidden");
          Sound.party();
          spawnConfettiRain(28);
        }
        updateHud();
      }

      // Forgiving obstacle hitbox
      const oBox = {
        x: obs.x + obs.w * 0.18,
        y: obs.y + obs.h * 0.2,
        w: obs.w * 0.64,
        h: obs.h * 0.72,
      };

      if (player.invulnTimer <= 0 && rectsOverlap(pBox, oBox)) {
        handleObstacleBump(obs);
      }
    }

    // Update collectibles (stars & lightning bolts)
    for (let i = state.collectibles.length - 1; i >= 0; i--) {
      const col = state.collectibles[i];
      col.x -= speed * dt;
      col.phase += dt * 5;

      if (col.x + col.r < -60) {
        state.collectibles.splice(i, 1);
        continue;
      }

      // Generous pickup radius
      const cx = player.x + player.width * 0.5;
      const cy = player.y + player.height * 0.5;
      const dx = cx - col.x;
      const dy = cy - col.y;
      const hitDist = player.width * 0.55 + col.r;

      if (dx * dx + dy * dy <= hitDist * hitDist) {
        const isSaber = col.kind === "saber";
        state.stars += isSaber ? 3 : col.kind === "bolt" ? 2 : 1;
        Sound.star();
        spawnBurst(col.x, col.y, isSaber ? 18 : 12, isSaber
          ? ["#38bdf8", "#7dd3fc", "#ffffff", "#a5f3fc"]
          : ["#fef08a", "#facc15", "#ffffff", "#38bdf8"]);
        addPopup(
          isSaber ? "+3 SABRE DE LUZ! ⚔️" : col.kind === "bolt" ? "+2 ⚡" : "+1 ⭐",
          col.x,
          col.y - 10,
          isSaber ? "#7dd3fc" : "#fef08a"
        );
        if (isSaber && window.DannyHub && typeof window.DannyHub.playVoice === "function") {
          window.DannyHub.playVoice("name-saber");
        }
        updateHud();
        state.collectibles.splice(i, 1);
      }
    }
  }

  function handleObstacleBump(obs) {
    Sound.bump();
    obs.bounced = true;
    obs.passed = true;
    obs.vx = 280 * state.scale;
    obs.vy = -420 * state.scale;

    player.wobbleTimer = 0.6;
    player.invulnTimer = 1.1;
    player.squashX = 1.2;
    player.squashY = 0.82;

    spawnBurst(obs.x + obs.w * 0.5, obs.y + obs.h * 0.5, 14, ["#ffca3a", "#ff595e", "#ffffff"]);

    if (!state.challengeMode) {
      // MODO LIVRE (3 anos): Nunca perde! Só um "OPS! 😜" engraçadinho e continua!
      addPopup("OPS! 😜", player.x + player.width * 0.6, player.y - 14, "#ffffff");
      // Small friendly hop
      if (player.onGround) {
        player.vy = -320 * Math.sqrt(state.scale);
        player.onGround = false;
      }
      return;
    }

    // MODO 3 VIDAS
    state.hearts = Math.max(0, state.hearts - 1);
    state.partyStreak = 0;
    updateHud();

    if (state.hearts <= 0) {
      state.phase = "gameover";
      state.gameoverCooldown = 0.45;
      Sound.stopMusic();
      partyBanner.classList.add("hidden");
      finalStarsEl.textContent = String(state.stars);
      finalJumpsEl.textContent = String(state.jumpsCleared);
      gameoverOverlay.classList.remove("hidden");
      spawnConfettiRain(24);
    } else {
      addPopup("OPS! ❤️", player.x + player.width * 0.6, player.y - 14, "#ff595e");
    }
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // -------------------- RENDERING --------------------
  function draw() {
    const W = state.width;
    const H = state.height;
    const world = WORLDS[state.worldKey];

    // 1. Sky Gradient (with rainbow shimmer during Party Mode!)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, state.groundY);
    if (state.partyTimer > 0) {
      const hue = (state.time * 120) % 360;
      skyGrad.addColorStop(0, `hsl(${hue}, 85%, 65%)`);
      skyGrad.addColorStop(1, `hsl(${(hue + 55) % 360}, 95%, 84%)`);
    } else {
      skyGrad.addColorStop(0, world.skyTop);
      skyGrad.addColorStop(1, world.skyBottom);
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Smiling Sun
    drawSun(W * 0.84, Math.max(76, state.groundY * 0.22), Math.max(24, Math.min(44, W * 0.05)));

    // 3. Rainbow arch in Park world (or during Party!)
    if (world.hasRainbow || state.partyTimer > 0) {
      drawRainbow(W * 0.5, state.groundY + 10, Math.min(W * 0.44, state.groundY * 0.78));
    }

    // 4. Fluffy Clouds
    for (const c of state.clouds) {
      drawCloud(c.x, c.y, c.size);
    }

    // 5. Parallax Hills / Volcanoes / Snowy Peaks
    drawParallaxHills(world);

    // 6. Ground
    drawGround(world);

    // 7. Collectibles (Stars & Bolts)
    for (const col of state.collectibles) {
      drawCollectible(col);
    }

    // 8. Obstacles
    for (const obs of state.obstacles) {
      drawObstacle(obs);
    }

    // 9. Danny Go! Sticker Player
    drawPlayer();

    // 10. Snowflakes (Ice World)
    if (world.hasSnow) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      for (const f of state.snowflakes) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 11. Particles & Confetti
    drawParticles();

    // 12. Floating Praise Popups
    drawPopups();
  }

  function drawSun(x, y, r) {
    ctx.save();
    ctx.translate(x, y);

    // Rotating rays
    ctx.save();
    ctx.rotate(state.time * 0.4);
    ctx.strokeStyle = "rgba(255, 232, 102, 0.85)";
    ctx.lineWidth = Math.max(4, r * 0.16);
    ctx.lineCap = "round";
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r * 1.25), Math.sin(a) * (r * 1.25));
      ctx.lineTo(Math.cos(a) * (r * 1.62), Math.sin(a) * (r * 1.62));
      ctx.stroke();
    }
    ctx.restore();

    // Sun body
    ctx.fillStyle = "#fde047";
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute smiling sun face
    ctx.fillStyle = "#92400e";
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.1, r * 0.1, 0, Math.PI * 2);
    ctx.arc(r * 0.28, -r * 0.1, r * 0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = Math.max(2.5, r * 0.08);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, r * 0.06, r * 0.34, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    ctx.restore();
  }

  function drawRainbow(cx, cy, radius) {
    const colors = [
      "rgba(255, 89, 94, 0.34)",
      "rgba(255, 202, 58, 0.34)",
      "rgba(138, 201, 38, 0.34)",
      "rgba(25, 130, 196, 0.34)",
      "rgba(139, 92, 246, 0.34)",
    ];
    const band = Math.max(8, radius * 0.065);
    ctx.save();
    colors.forEach((color, idx) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = band;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(20, radius - idx * band), Math.PI, 0);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawCloud(x, y, s) {
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.beginPath();
    ctx.arc(x, y, s * 0.55, 0, Math.PI * 2);
    ctx.arc(x + s * 0.5, y - s * 0.18, s * 0.65, 0, Math.PI * 2);
    ctx.arc(x + s * 1.1, y, s * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawParallaxHills(world) {
    const W = state.width;
    const gY = state.groundY;

    // Far hills
    ctx.fillStyle = world.hillBack;
    const span1 = 360;
    const off1 = (state.scrollX * 0.14) % span1;
    ctx.beginPath();
    ctx.moveTo(0, gY);
    for (let x = -span1; x <= W + span1; x += span1) {
      const px = x - off1;
      if (state.worldKey === "park") {
        ctx.quadraticCurveTo(px + span1 * 0.5, gY - 125 * state.scale, px + span1, gY);
      } else {
        // Mountains / Volcano peaks
        ctx.lineTo(px + span1 * 0.5, gY - 135 * state.scale);
        ctx.lineTo(px + span1, gY);
      }
    }
    ctx.lineTo(W, gY);
    ctx.closePath();
    ctx.fill();

    // Near hills
    ctx.fillStyle = world.hillFront;
    const span2 = 260;
    const off2 = (state.scrollX * 0.28) % span2;
    ctx.beginPath();
    ctx.moveTo(0, gY);
    for (let x = -span2; x <= W + span2; x += span2) {
      const px = x - off2;
      ctx.quadraticCurveTo(px + span2 * 0.5, gY - 72 * state.scale, px + span2, gY);
    }
    ctx.lineTo(W, gY);
    ctx.closePath();
    ctx.fill();
  }

  function drawGround(world) {
    const W = state.width;
    const H = state.height;
    const gY = state.groundY;
    const topBand = Math.max(18, 24 * state.scale);

    // Lower earth/lava/ice fill
    ctx.fillStyle = world.groundMain;
    ctx.fillRect(0, gY, W, H - gY);

    // Top surface strip
    ctx.fillStyle = world.groundTop;
    ctx.fillRect(0, gY, W, topBand);

    // Crisp cartoon white/highlight edge
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.fillRect(0, gY, W, 5);

    // Scrolling speed stripes / tufts so movement feels super lively!
    const step = 76;
    const offset = state.scrollX % step;
    ctx.fillStyle = world.groundStripe;
    for (let x = -step; x < W + step; x += step) {
      const px = x - offset;
      ctx.beginPath();
      ctx.roundRect(px, gY + topBand + 12, 34, 12, 6);
      ctx.fill();
    }

    // Playful bubbling lava dots in Lava World
    if (world.hasLavaBubbles) {
      ctx.fillStyle = "#fde047";
      for (const b of state.lavaBubbles) {
        const bx = ((b.x - state.scrollX * 0.6) % (W + 40) + W + 40) % (W + 40) - 20;
        const pulse = (Math.sin(state.time * 4 + b.phase) + 1) * 0.5;
        ctx.beginPath();
        ctx.arc(bx, gY + topBand * 0.55, b.size * (0.4 + pulse * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawPlayer() {
    const isAir = !player.onGround;
    const isPlaying = state.phase === "playing";
    const frameIdx = Math.floor(player.runPhase) % RUN_FRAME_COUNT;
    const cycleAngle = (player.runPhase / RUN_FRAME_COUNT) * Math.PI * 2;

    const usingRunFrames = !isAir && sprites.runFramesLoaded === RUN_FRAME_COUNT;
    let img = null;
    if (isAir && sprites.jumpLoaded) {
      img = sprites.jump;
    } else if (usingRunFrames) {
      img = sprites.runFrames[frameIdx];
    } else if (sprites.runLoaded) {
      img = sprites.run;
    }

    // Rhythmic stride bounce & elastic squash/stretch synced to the 6 run frames!
    // Frames 0 & 3 are mid-stride flight peaks; frames 1-2 & 4-5 are ground contact/passing.
    const stridePhase = cycleAngle - Math.PI / 6;
    const bobAmp = usingRunFrames ? (isPlaying ? 5 : 2.5) : (isPlaying ? 10 : 5);
    const runBob = player.onGround
      ? Math.abs(Math.cos(stridePhase)) * bobAmp * state.scale
      : 0;
    const stridePulse = player.onGround && isPlaying ? Math.cos(stridePhase * 2) : 0;
    const runSquashX = 1 - stridePulse * 0.045;
    const runSquashY = 1 + stridePulse * 0.05;
    const strideSurgeX = player.onGround && isPlaying ? Math.sin(cycleAngle) * 4 * state.scale : 0;

    // Ground shadow that pulses in sync with every running step AND shrinks when jumping!
    const heightAboveGround = Math.max(0, state.groundY - (player.y + player.height) + runBob);
    const shadowScale = Math.max(0.32, 1 - heightAboveGround / (240 * state.scale));
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.22)";
    ctx.beginPath();
    ctx.ellipse(
      player.x + player.width * 0.48 + strideSurgeX * 0.4,
      state.groundY + 4,
      player.width * 0.39 * shadowScale,
      8 * state.scale * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    // Subtle animated comic speed lines behind Danny while running!
    if (isPlaying && player.onGround) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.52)";
      ctx.lineWidth = Math.max(2, 3 * state.scale);
      ctx.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        const phase = (state.time * 9 + i * 0.37) % 1;
        const ly = player.y + player.height * (0.28 + i * 0.24);
        const lx = player.x - (10 + phase * 36) * state.scale;
        const len = (14 + (1 - phase) * 18) * state.scale;
        ctx.globalAlpha = (1 - phase) * 0.55;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx - len, ly);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    const cx = player.x + player.width * 0.5 + strideSurgeX;
    const bottomY = player.y + player.height;

    ctx.translate(cx, bottomY - runBob);

    // Energetic forward sprint lean + lively step rocking (or joyful tilt in mid-air!)
    let angle = 0;
    if (player.wobbleTimer > 0) {
      angle = Math.sin(player.wobbleTimer * 28) * 0.28;
    } else if (isAir) {
      angle = Math.max(-0.24, Math.min(0.2, player.vy * 0.0003)) + Math.sin(state.time * 12) * 0.04;
    } else if (isPlaying) {
      const forwardLean = state.fastMode ? 0.09 : 0.055;
      angle = forwardLean + Math.sin(cycleAngle) * 0.075;
    } else {
      angle = Math.sin(cycleAngle) * 0.045;
    }

    ctx.rotate(angle);
    ctx.scale(player.squashX * runSquashX, player.squashY * runSquashY);

    // Gentle blink during brief invulnerability in 3-Hearts mode
    if (state.challengeMode && player.invulnTimer > 0 && Math.floor(player.invulnTimer * 12) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    // Rainbow Party Aura glow!
    if (state.partyTimer > 0) {
      ctx.shadowColor = "#fde047";
      ctx.shadowBlur = 22;
    }

    if (img) {
      // Preserve image aspect ratio cleanly anchored at feet
      const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      const drawH = usingRunFrames ? player.height * 1.04 : player.height;
      const drawW = drawH * aspect;
      const footOffset = usingRunFrames ? drawH * 0.022 : 0;
      ctx.drawImage(img, -drawW * 0.5, -drawH + footOffset, drawW, drawH);
    } else {
      // Friendly fallback badge if sprite is still loading
      ctx.fillStyle = "#18b8c8";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(-player.width * 0.4, -player.height, player.width * 0.8, player.height, 24);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawCollectible(col) {
    const bob = Math.sin(col.phase) * 6 * state.scale;
    ctx.save();
    ctx.translate(col.x, col.y + bob);

    if (col.kind === "saber" && friendReady("saber")) {
      // Glowing Danny Go! lightsaber power-up (worth 3 stars!)
      ctx.rotate(Math.sin(col.phase * 0.8) * 0.3);
      const pulse = 1 + Math.sin(col.phase * 2) * 0.06;
      const d = col.r * 3.1 * pulse;
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 16;
      ctx.drawImage(friendSprites.saber, -d / 2, -d / 2, d, d);
    } else if (col.kind === "star") {
      ctx.rotate(Math.sin(col.phase * 0.6) * 0.18);
      drawStarShape(0, 0, 5, col.r, col.r * 0.48, "#facc15", "#ffffff", 4);
      // Cute star eyes
      ctx.fillStyle = "#78350f";
      ctx.beginPath();
      ctx.arc(-col.r * 0.2, -col.r * 0.05, col.r * 0.1, 0, Math.PI * 2);
      ctx.arc(col.r * 0.2, -col.r * 0.05, col.r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Danny Go! Energy Lightning Bolt
      const r = col.r;
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(r * 0.15, -r);
      ctx.lineTo(-r * 0.55, r * 0.1);
      ctx.lineTo(0, r * 0.1);
      ctx.lineTo(-r * 0.2, r);
      ctx.lineTo(r * 0.55, -r * 0.12);
      ctx.lineTo(0, -r * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawObstacle(obs) {
    ctx.save();
    const cx = obs.x + obs.w * 0.5;
    const cy = obs.y + obs.h * 0.5;
    const bob = obs.bounced ? 0 : Math.sin(obs.bobPhase) * 2.5 * state.scale;

    ctx.translate(cx, cy + bob);
    if (obs.bounced) ctx.rotate(obs.rot);

    // Subtle ground shadow when not bounced
    if (!obs.bounced) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.2)";
      ctx.beginPath();
      ctx.ellipse(0, obs.h * 0.5 - bob + 2, obs.w * 0.42, 6 * state.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const w = obs.w;
    const h = obs.h;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    switch (obs.kind) {
      case "cone":
        drawCuteCone(w, h);
        break;
      case "drum":
        drawCuteDrum(w, h);
        break;
      case "duck":
        drawCuteDuck(w, h);
        break;
      case "dino":
        drawCuteDino(w, h);
        break;
      case "volcano":
        drawCuteVolcano(w, h);
        break;
      case "lavaRock":
        drawCuteLavaRock(w, h);
        break;
      case "snowman":
        drawCuteSnowman(w, h);
        break;
      case "penguin":
        drawCutePenguin(w, h);
        break;
      case "iceCube":
        drawCuteIceCube(w, h);
        break;
      case "shark":
        drawCuteShark(w, h);
        break;
      case "bear":
        if (friendReady("bear")) drawFriendObstacle(friendSprites.bear, h, 1.36);
        else drawCuteDino(w, h);
        break;
      case "robot":
        if (friendReady("robot")) drawFriendObstacle(friendSprites.robot, h, 1.34);
        else drawCuteIceCube(w, h);
        break;
      default:
        drawCuteCone(w, h);
    }

    ctx.restore();
  }

  // Draws an illustrated Danny Go! friend standing on the ground (ctx is centered on the obstacle box)
  function drawFriendObstacle(img, h, sizeFactor) {
    const d = h * sizeFactor;
    ctx.drawImage(img, -d / 2, h * 0.5 - d * 0.95, d, d);
  }

  // Helper: cute sticker-style face for obstacles (always friendly & funny for 3-year-olds!)
  function drawCuteFace(x, y, scale) {
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(x - 7 * scale, y - 2 * scale, 3.2 * scale, 0, Math.PI * 2);
    ctx.arc(x + 7 * scale, y - 2 * scale, 3.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x - 8 * scale, y - 3.2 * scale, 1.2 * scale, 0, Math.PI * 2);
    ctx.arc(x + 6 * scale, y - 3.2 * scale, 1.2 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = Math.max(2, 2.5 * scale);
    ctx.beginPath();
    ctx.arc(x, y + 2 * scale, 5.5 * scale, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }

  function drawCuteCone(w, h) {
    // White sticker outline feel
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7;
    ctx.fillStyle = "#fb923c";
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.48);
    ctx.lineTo(w * 0.42, h * 0.42);
    ctx.lineTo(-w * 0.42, h * 0.42);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();

    // Base
    ctx.fillStyle = "#f97316";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-w * 0.48, h * 0.34, w * 0.96, h * 0.16, 6);
    ctx.stroke();
    ctx.fill();

    // White stripe
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(-w * 0.18, -h * 0.08);
    ctx.lineTo(w * 0.18, -h * 0.08);
    ctx.lineTo(w * 0.25, h * 0.1);
    ctx.lineTo(-w * 0.25, h * 0.1);
    ctx.closePath();
    ctx.fill();

    drawCuteFace(0, h * 0.18, w / 60);
  }

  function drawCuteDrum(w, h) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7;
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.roundRect(-w * 0.44, -h * 0.36, w * 0.88, h * 0.82, 12);
    ctx.stroke();
    ctx.fill();

    // Yellow zigzag stripes
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-w * 0.4, -h * 0.18);
    ctx.lineTo(-w * 0.2, h * 0.38);
    ctx.lineTo(0, -h * 0.18);
    ctx.lineTo(w * 0.2, h * 0.38);
    ctx.lineTo(w * 0.4, -h * 0.18);
    ctx.stroke();

    // Drum top
    ctx.fillStyle = "#fef9c3";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.34, w * 0.45, h * 0.14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();

    drawCuteFace(0, h * 0.08, w / 60);
  }

  function drawCuteDuck(w, h) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7;
    ctx.fillStyle = "#facc15";
    // Body
    ctx.beginPath();
    ctx.ellipse(w * 0.04, h * 0.16, w * 0.42, h * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
    // Head
    ctx.beginPath();
    ctx.arc(-w * 0.12, -h * 0.18, w * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
    // Orange beak
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.ellipse(-w * 0.4, -h * 0.16, w * 0.14, h * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eye
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(-w * 0.18, -h * 0.22, 4 * state.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-w * 0.19, -h * 0.24, 1.5 * state.scale, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCuteDino(w, h) {
    const bodyColor = state.worldKey === "lava" ? "#fb7185" : "#22c55e";
    const bellyColor = state.worldKey === "lava" ? "#fde047" : "#bbf7d0";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7;
    ctx.fillStyle = bodyColor;

    // Rounded cute dinosaur silhouette
    ctx.beginPath();
    ctx.roundRect(-w * 0.32, -h * 0.44, w * 0.64, h * 0.88, 22);
    ctx.stroke();
    ctx.fill();

    // Cute spikes on back
    ctx.fillStyle = "#facc15";
    for (let i = 0; i < 3; i++) {
      const sy = -h * 0.28 + i * h * 0.22;
      ctx.beginPath();
      ctx.moveTo(w * 0.3, sy);
      ctx.lineTo(w * 0.46, sy + h * 0.07);
      ctx.lineTo(w * 0.3, sy + h * 0.14);
      ctx.closePath();
      ctx.fill();
    }

    // Belly
    ctx.fillStyle = bellyColor;
    ctx.beginPath();
    ctx.ellipse(-w * 0.1, h * 0.14, w * 0.18, h * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    drawCuteFace(-w * 0.06, -h * 0.18, w / 65);
  }

  function drawCuteVolcano(w, h) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7;
    ctx.fillStyle = "#7c2d12";
    ctx.beginPath();
    ctx.moveTo(-w * 0.18, -h * 0.44);
    ctx.lineTo(w * 0.18, -h * 0.44);
    ctx.lineTo(w * 0.48, h * 0.46);
    ctx.lineTo(-w * 0.48, h * 0.46);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();

    // Lava splash crown
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(0, -h * 0.44, w * 0.2, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.moveTo(-w * 0.18, -h * 0.42);
    ctx.lineTo(w * 0.18, -h * 0.42);
    ctx.lineTo(w * 0.12, -h * 0.16);
    ctx.lineTo(0, -h * 0.28);
    ctx.lineTo(-w * 0.12, -h * 0.14);
    ctx.closePath();
    ctx.fill();

    drawCuteFace(0, h * 0.14, w / 62);
  }

  function drawCuteLavaRock(w, h) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7;
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(0, h * 0.04, w * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();

    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(0, -h * 0.36, w * 0.16, 0, Math.PI * 2);
    ctx.fill();

    drawCuteFace(0, h * 0.06, w / 58);
  }

  function drawCuteSnowman(w, h) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 6;
    ctx.fillStyle = "#f8fafc";
    // Bottom ball
    ctx.beginPath();
    ctx.arc(0, h * 0.18, w * 0.38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
    // Top ball
    ctx.beginPath();
    ctx.arc(0, -h * 0.2, w * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();

    // Red scarf
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.roundRect(-w * 0.26, -h * 0.02, w * 0.52, h * 0.11, 6);
    ctx.fill();

    // Carrot nose
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.moveTo(-w * 0.04, -h * 0.2);
    ctx.lineTo(-w * 0.3, -h * 0.16);
    ctx.lineTo(-w * 0.04, -h * 0.13);
    ctx.closePath();
    ctx.fill();

    // Eyes
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(-w * 0.1, -h * 0.26, 3 * state.scale, 0, Math.PI * 2);
    ctx.arc(w * 0.08, -h * 0.26, 3 * state.scale, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCutePenguin(w, h) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7;
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.ellipse(0, h * 0.04, w * 0.38, h * 0.44, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();

    // White belly
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(-w * 0.04, h * 0.12, w * 0.24, h * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Beak
    ctx.fillStyle = "#fb923c";
    ctx.beginPath();
    ctx.moveTo(-w * 0.22, -h * 0.12);
    ctx.lineTo(-w * 0.42, -h * 0.06);
    ctx.lineTo(-w * 0.22, 0);
    ctx.closePath();
    ctx.fill();

    // Eyes
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-w * 0.14, -h * 0.2, 5 * state.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(-w * 0.16, -h * 0.2, 2.5 * state.scale, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCuteIceCube(w, h) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7;
    ctx.fillStyle = "#7dd3fc";
    ctx.beginPath();
    ctx.roundRect(-w * 0.42, -h * 0.42, w * 0.84, h * 0.86, 14);
    ctx.stroke();
    ctx.fill();

    // Glossy shine
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.roundRect(-w * 0.3, -h * 0.32, w * 0.22, h * 0.44, 8);
    ctx.fill();

    drawCuteFace(w * 0.04, h * 0.06, w / 58);
  }

  function drawCuteShark(w, h) {
    // Danny Go!'s iconic "Shark in the Water!" cute friendly shark fin!
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7;
    ctx.fillStyle = "#0284c7";
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, h * 0.44);
    ctx.quadraticCurveTo(-w * 0.22, -h * 0.46, w * 0.18, -h * 0.44);
    ctx.quadraticCurveTo(w * 0.05, 0, w * 0.44, h * 0.44);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();

    drawCuteFace(-w * 0.04, h * 0.16, w / 66);
  }

  function drawParticles() {
    for (const p of state.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.6)));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.shape === "star") {
        drawStarShape(0, 0, 5, p.size, p.size * 0.45, p.color, null, 0);
      } else if (p.shape === "confetti") {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawPopups() {
    for (const pop of state.popups) {
      const alpha = Math.max(0, Math.min(1, pop.life / (pop.maxLife * 0.5)));
      ctx.save();
      ctx.globalAlpha = alpha;
      const fontSize = Math.round(Math.max(20, 28 * state.scale));
      ctx.font = `700 ${fontSize}px "Fredoka", "Comic Sans MS", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#1e293b";
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  function drawStarShape(cx, cy, spikes, outerR, innerR, fill, stroke, lineW) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    if (stroke && lineW > 0) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineW;
      ctx.lineJoin = "round";
      ctx.stroke();
    }
    ctx.fillStyle = fill;
    ctx.fill();
  }

  // -------------------- EVENT LISTENERS --------------------
  let isGameActive = false;

  window.addEventListener("resize", () => {
    if (isGameActive) resizeCanvas();
  });
  window.addEventListener("orientationchange", () => {
    setTimeout(() => {
      if (isGameActive) resizeCanvas();
    }, 120);
  });

  // Keyboard controls (ESPAÇO is the main key!)
  window.addEventListener("keydown", (e) => {
    if (!isGameActive) return;
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Enter") {
      e.preventDefault();
      if (!e.repeat) {
        triggerJump();
      }
    }
  });

  // Tap/Click directly on the canvas to jump (zero delay for mobile!)
  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    triggerJump();
  });

  // Giant Bottom Jump Button
  btnJump.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    triggerJump();
  });

  // Start & Replay buttons
  btnPlay.addEventListener("click", () => startGame());
  btnReplay.addEventListener("click", () => startGame());

  // World chips on start screen
  worldChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      Sound.ensureContext();
      setWorld(chip.dataset.world);
      Sound.star();
    });
  });

  // HUD icon buttons
  btnWorld.addEventListener("click", cycleWorld);
  btnSpeed.addEventListener("click", toggleSpeed);
  btnMode.addEventListener("click", toggleMode);
  btnSound.addEventListener("click", () => Sound.toggle());

  // Prevent context menu / pull-to-refresh accidental gestures for toddlers on mobile
  document.addEventListener("contextmenu", (e) => e.preventDefault());

  // -------------------- MAIN LOOP --------------------
  let lastTime = performance.now();

  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    if (isGameActive) {
      update(dt);
      draw();
    }
    requestAnimationFrame(loop);
  }

  // Expose lifecycle API for the Game Selection Menu (hub.js)
  window.DannyPulaGame = {
    enter() {
      isGameActive = true;
      state.phase = "start";
      state.obstacles = [];
      state.collectibles = [];
      state.particles = [];
      state.popups = [];
      startOverlay.classList.remove("hidden");
      gameoverOverlay.classList.add("hidden");
      partyBanner.classList.add("hidden");
      resizeCanvas();
      updateHud();
    },
    exit() {
      isGameActive = false;
      state.phase = "start";
      Sound.stopMusic();
      partyBanner.classList.add("hidden");
    },
    setSoundEnabled(val) {
      Sound.setEnabled(val);
    },
    isSoundEnabled() {
      return Sound.isEnabled();
    },
  };

  // Boot!
  updateHud();
  requestAnimationFrame(loop);
})();
