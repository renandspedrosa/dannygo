/* ============================================================================
   MUNDO DO DANNY GO! — HUB DE JOGOS EDUCATIVOS (3 ANOS)
   Menu de seleção + Cores e Formas + Conte com o Danny + Memória do Danny
   ============================================================================ */

(() => {
  "use strict";

  // -------------------- SHARED AUDIO & VOICE (PT-BR, MOBILE-SAFE) --------------------
  const HubAudio = (() => {
    let enabled = true;
    let htmlAudioUnlocked = false;
    let speechUnlocked = false;
    let ptVoice = null;
    let activeUtterance = null;

    // Tiny silent WAV (1 sample, 8kHz mono PCM) to switch iOS Safari from ambient to playback
    const SILENT_WAV = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

    function loadVoices() {
      if (!("speechSynthesis" in window)) return;
      try {
        const voices = window.speechSynthesis.getVoices() || [];
        // Prefer local (offline) pt-BR voice; remote/cloud voices often fail silently on mobile
        ptVoice =
          voices.find((v) => v.localService && /^pt[-_]BR/i.test(v.lang)) ||
          voices.find((v) => v.localService && /^pt/i.test(v.lang)) ||
          null;
      } catch (_) {}
    }

    if ("speechSynthesis" in window) {
      loadVoices();
      if (typeof window.speechSynthesis.addEventListener === "function") {
        window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
      } else {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }

    function getSharedCtx() {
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

    function unlockMobileAudio() {
      if (!enabled) return;
      try {
        if (navigator.audioSession) {
          navigator.audioSession.type = "playback";
        }
      } catch (_) {}

      const ac = getSharedCtx();
      if (ac) {
        if (ac.state !== "running") {
          ac.resume().catch(() => {});
        }
        // Play a 1-sample silent buffer synchronously inside the user gesture (iOS unlock)
        try {
          const buf = ac.createBuffer(1, 1, 22050);
          const src = ac.createBufferSource();
          src.buffer = buf;
          src.connect(ac.destination);
          src.start(0);
        } catch (_) {}
      }

      // Unlock HTML5 <audio> playback session once (allows Web Audio on iPhone even with silent switch)
      if (!htmlAudioUnlocked) {
        htmlAudioUnlocked = true;
        try {
          const a = new Audio(SILENT_WAV);
          a.setAttribute("playsinline", "");
          a.volume = 0.01;
          const p = a.play();
          if (p && typeof p.catch === "function") {
            p.catch(() => {
              htmlAudioUnlocked = false;
            });
          }
        } catch (_) {
          htmlAudioUnlocked = false;
        }
      }

      // Unlock speechSynthesis once on a trusted user gesture (needed on iOS Safari & Android Chrome)
      if (!speechUnlocked && "speechSynthesis" in window) {
        speechUnlocked = true;
        try {
          const synth = window.speechSynthesis;
          if (!synth.speaking && !synth.pending) {
            const u = new SpeechSynthesisUtterance(" ");
            u.lang = "pt-BR";
            u.volume = 0;
            u.rate = 10;
            synth.speak(u);
          }
        } catch (_) {
          speechUnlocked = false;
        }
      }
    }

    // Unlock on the very first touch/click/key anywhere on mobile & desktop
    ["touchstart", "touchend", "pointerdown", "click", "keydown"].forEach((evt) => {
      document.addEventListener(evt, unlockMobileAudio, { capture: true, passive: true });
    });

    // Re-resume AudioContext when returning to the browser tab on mobile
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && enabled && window.__dannyAudioCtx && window.__dannyAudioCtx.state !== "running") {
        window.__dannyAudioCtx.resume().catch(() => {});
      }
    });

    function ensureCtx() {
      if (!enabled) return null;
      const ac = getSharedCtx();
      if (!ac) return null;
      if (ac.state !== "running") {
        ac.resume().catch(() => {});
      }
      return ac;
    }

    function scheduleTone(ac, freq, dur, type, vol, freqEnd, delay) {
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

    function tone(freq, dur, type = "sine", vol = 0.18, freqEnd = null, delay = 0) {
      const ac = ensureCtx();
      if (!ac) return;
      if (ac.state !== "running") {
        ac.resume()
          .then(() => {
            if (enabled && ac.state === "running") {
              scheduleTone(ac, freq, dur, type, vol, freqEnd, delay);
            }
          })
          .catch(() => {});
        return;
      }
      scheduleTone(ac, freq, dur, type, vol, freqEnd, delay);
    }

    function pop() {
      tone(520, 0.09, "sine", 0.18, 760);
    }

    function flip() {
      tone(380, 0.08, "triangle", 0.16, 580);
    }

    function countNote(n) {
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const f = scale[Math.max(0, Math.min(scale.length - 1, n - 1))];
      tone(f, 0.18, "triangle", 0.2);
    }

    function gentleOops() {
      tone(280, 0.14, "sine", 0.16, 200);
      tone(210, 0.16, "triangle", 0.14, 240, 0.09);
    }

    function success() {
      tone(523.25, 0.11, "triangle", 0.2, null, 0);
      tone(659.25, 0.11, "triangle", 0.2, null, 0.08);
      tone(783.99, 0.14, "triangle", 0.2, null, 0.16);
      tone(1046.5, 0.24, "sine", 0.22, null, 0.24);
    }

    function fanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 880.0, 1046.5];
      notes.forEach((n, i) => {
        tone(n, i === notes.length - 1 ? 0.3 : 0.14, "triangle", 0.2, null, i * 0.09);
      });
    }

    let activeVoiceSources = [];
    let activeHtmlVoice = null;
    let voiceSeqToken = 0;
    const voiceBufferCache = new Map();

    function stopSpeech() {
      voiceSeqToken++;
      activeVoiceSources.forEach((src) => {
        try {
          src.stop();
        } catch (_) {}
      });
      activeVoiceSources = [];
      if (activeHtmlVoice) {
        try {
          activeHtmlVoice.pause();
          activeHtmlVoice.currentTime = 0;
        } catch (_) {}
        activeHtmlVoice = null;
      }
      activeUtterance = null;
      window.__dannyUtter = null;
      if ("speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch (_) {}
      }
    }

    async function loadVoiceBuffer(ac, clipId) {
      if (voiceBufferCache.has(clipId)) {
        return voiceBufferCache.get(clipId);
      }
      const res = await fetch(`./assets/voice/${clipId}.wav`);
      if (!res.ok) throw new Error(`Voice ${clipId} HTTP ${res.status}`);
      const arr = await res.arrayBuffer();
      const buf = await ac.decodeAudioData(arr);
      voiceBufferCache.set(clipId, buf);
      return buf;
    }

    function playHtmlVoiceSeq(clipIds, token, fallbackText) {
      let idx = 0;
      const playNext = () => {
        if (!enabled || token !== voiceSeqToken || idx >= clipIds.length) return;
        const audio = new Audio(`./assets/voice/${clipIds[idx]}.wav`);
        audio.setAttribute("playsinline", "");
        activeHtmlVoice = audio;
        idx++;
        audio.onended = playNext;
        audio.onerror = () => {
          if (idx === 1 && fallbackText) speak(fallbackText);
        };
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            if (idx === 1 && fallbackText) speak(fallbackText);
          });
        }
      };
      playNext();
    }

    function playVoice(clipIds, fallbackText = "") {
      if (!enabled) return;
      const list = Array.isArray(clipIds) ? clipIds.filter(Boolean) : [clipIds].filter(Boolean);
      if (list.length === 0) {
        if (fallbackText) speak(fallbackText);
        return;
      }

      stopSpeech();
      const token = ++voiceSeqToken;
      const ac = ensureCtx();

      if (!ac || typeof fetch !== "function") {
        playHtmlVoiceSeq(list, token, fallbackText);
        return;
      }

      const startPlayback = async () => {
        try {
          if (ac.state !== "running") {
            await ac.resume();
          }
          const buffers = await Promise.all(list.map((id) => loadVoiceBuffer(ac, id)));
          if (!enabled || token !== voiceSeqToken) return;

          let when = ac.currentTime + 0.02;
          buffers.forEach((buf, i) => {
            const src = ac.createBufferSource();
            src.buffer = buf;
            const gain = ac.createGain();
            gain.gain.value = 1.15;
            src.connect(gain);
            gain.connect(ac.destination);
            src.start(when);
            activeVoiceSources.push(src);
            src.onended = () => {
              activeVoiceSources = activeVoiceSources.filter((s) => s !== src);
            };
            // Slight overlap trims trailing silence when chaining two words (e.g. shape + color)
            when += Math.max(0.15, buf.duration - (i < buffers.length - 1 ? 0.14 : 0));
          });
        } catch (_) {
          if (enabled && token === voiceSeqToken) {
            playHtmlVoiceSeq(list, token, fallbackText);
          }
        }
      };

      startPlayback();
    }

    function speak(text) {
      if (!enabled || !text || !("speechSynthesis" in window)) return;
      try {
        const synth = window.speechSynthesis;
        if (!ptVoice) loadVoices();

        // Cancel only if already speaking/pending, then speak synchronously to preserve mobile gesture!
        if (synth.speaking || synth.pending) {
          synth.cancel();
        }
        if (synth.paused) {
          synth.resume();
        }

        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "pt-BR";
        if (ptVoice) utter.voice = ptVoice;
        utter.rate = 0.95;
        utter.pitch = 1.08;
        utter.volume = 1;

        // Keep strong reference so Chrome Android / Safari iOS don't GC the utterance mid-speech
        activeUtterance = utter;
        window.__dannyUtter = utter;
        utter.onend = () => {
          if (activeUtterance === utter) activeUtterance = null;
        };
        utter.onerror = () => {
          if (activeUtterance === utter) activeUtterance = null;
        };

        speechUnlocked = true;
        synth.speak(utter);
      } catch (_) {}
    }

    function setEnabled(val, fromPula = false) {
      enabled = Boolean(val);
      if (!enabled) {
        stopSpeech();
      } else {
        unlockMobileAudio();
      }
      document.querySelectorAll(".sound-icon-sync").forEach((el) => {
        el.textContent = enabled ? "🔊" : "🔇";
      });
      if (!fromPula && window.DannyPulaGame && typeof window.DannyPulaGame.setSoundEnabled === "function") {
        window.DannyPulaGame.setSoundEnabled(enabled);
      }
      if (window.DannyGlowGame && typeof window.DannyGlowGame.setSoundEnabled === "function") {
        window.DannyGlowGame.setSoundEnabled(enabled);
      }
      if (window.DannyLavaBoatGame && typeof window.DannyLavaBoatGame.setSoundEnabled === "function") {
        window.DannyLavaBoatGame.setSoundEnabled(enabled);
      }
    }

    function toggle() {
      setEnabled(!enabled);
      if (enabled) pop();
    }

    return { tone, pop, flip, countNote, gentleOops, success, fanfare, speak, playVoice, stopSpeech, setEnabled, toggle, unlockMobileAudio };
  })();

  // -------------------- SHARED CONFETTI & HELPERS --------------------
  const confettiLayer = document.getElementById("confetti-layer");
  const PRAISES = ["ISSO AÍ! 🎉", "MUITO BEM! ⭐", "DANNY GO! 🚀", "ARRASOU! 🌈", "BRAVO! 💛"];

  function spawnConfetti(count = 26) {
    const colors = ["#ff595e", "#ffca3a", "#4ade80", "#38bdf8", "#c084fc", "#fb923c"];
    for (let i = 0; i < count; i++) {
      const piece = document.createElement("div");
      piece.className = "confetti-piece";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.setProperty("--dx", `${(Math.random() - 0.5) * 180}px`);
      piece.style.setProperty("--rot", `${360 + Math.random() * 540}deg`);
      piece.style.animationDelay = `${Math.random() * 0.25}s`;
      confettiLayer.appendChild(piece);
      setTimeout(() => piece.remove(), 1700);
    }
  }
  window.__spawnDannyConfetti = spawnConfetti;

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function randomPraise() {
    return PRAISES[Math.floor(Math.random() * PRAISES.length)];
  }

  function celebrateDanny(imgEl) {
    if (!imgEl) return;
    imgEl.src = "./assets/danny-jump.png";
    imgEl.classList.remove("celebrate");
    void imgEl.offsetWidth;
    imgEl.classList.add("celebrate");
    setTimeout(() => {
      imgEl.src = "./assets/danny-run.png";
      imgEl.classList.remove("celebrate");
    }, 950);
  }

  // ==================== JOGO 2: CORES E FORMAS DO DANNY! ====================
  const ColorsGame = (() => {
    const COLORS = [
      { id: "red", name: "VERMELHO", fem: "VERMELHA", hex: "#ef4444", stroke: "#b91c1c" },
      { id: "blue", name: "AZUL", fem: "AZUL", hex: "#38bdf8", stroke: "#0284c7" },
      { id: "yellow", name: "AMARELO", fem: "AMARELA", hex: "#facc15", stroke: "#ca8a04" },
      { id: "green", name: "VERDE", fem: "VERDE", hex: "#4ade80", stroke: "#15803d" },
      { id: "orange", name: "LARANJA", fem: "LARANJA", hex: "#fb923c", stroke: "#c2410c" },
      { id: "purple", name: "ROXO", fem: "ROXA", hex: "#a855f7", stroke: "#6b21a8" },
    ];

    const SHAPES = [
      { id: "circle", name: "CÍRCULO", article: "o", gender: "m" },
      { id: "square", name: "QUADRADO", article: "o", gender: "m" },
      { id: "triangle", name: "TRIÂNGULO", article: "o", gender: "m" },
      { id: "star", name: "ESTRELA", article: "a", gender: "f" },
      { id: "heart", name: "CORAÇÃO", article: "o", gender: "m" },
    ];

    const starsEl = document.getElementById("colors-stars");
    const dannyEl = document.getElementById("colors-danny");
    const previewEl = document.getElementById("colors-target-preview");
    const promptEl = document.getElementById("colors-prompt-text");
    const feedbackEl = document.getElementById("colors-feedback");
    const choicesEl = document.getElementById("colors-choices");
    const speakBtn = document.getElementById("colors-btn-speak");
    const modeBtns = document.querySelectorAll("[data-colors-mode]");

    let mode = "colors"; // "colors" | "shapes" | "both"
    let stars = 0;
    let currentPromptSpeech = "";
    let currentPromptClips = [];
    let locked = false;
    let wrongAttempts = 0;
    let nextTimer = null;

    function colorWordClip(colorId, gender) {
      if (colorId === "red") return gender === "f" ? "w-red-f" : "w-red-m";
      if (colorId === "yellow") return gender === "f" ? "w-yellow-f" : "w-yellow-m";
      if (colorId === "purple") return gender === "f" ? "w-purple-f" : "w-purple-m";
      return `w-${colorId}`;
    }

    function renderShapeSVG(shapeId, fill, stroke, withFace = true) {
      let body = "";
      let faceY = 54;
      switch (shapeId) {
        case "circle":
          body = `<circle cx="50" cy="50" r="40" fill="${fill}" stroke="${stroke}" stroke-width="6" />`;
          break;
        case "square":
          body = `<rect x="14" y="14" width="72" height="72" rx="16" fill="${fill}" stroke="${stroke}" stroke-width="6" />`;
          break;
        case "triangle":
          body = `<polygon points="50,10 90,86 10,86" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="6" />`;
          faceY = 66;
          break;
        case "star":
          body = `<polygon points="50,8 62,35 92,38 69,58 76,88 50,72 24,88 31,58 8,38 38,35" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="5" />`;
          faceY = 56;
          break;
        case "heart":
          body = `<path d="M50 86 C20 66 10 46 10 31 C10 18 20 10 32 10 C40 10 46 15 50 22 C54 15 60 10 68 10 C80 10 90 18 90 31 C90 46 80 66 50 86 Z" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="6" />`;
          faceY = 48;
          break;
      }

      const face = withFace
        ? `<circle cx="38" cy="${faceY - 6}" r="4.2" fill="#1e293b"/>
           <circle cx="62" cy="${faceY - 6}" r="4.2" fill="#1e293b"/>
           <circle cx="36.8" cy="${faceY - 7.5}" r="1.5" fill="#ffffff"/>
           <circle cx="60.8" cy="${faceY - 7.5}" r="1.5" fill="#ffffff"/>
           <path d="M40 ${faceY + 4} Q50 ${faceY + 14} 60 ${faceY + 4}" fill="none" stroke="#1e293b" stroke-width="4" stroke-linecap="round"/>`
        : "";

      return `<svg viewBox="0 0 100 100" aria-hidden="true">${body}${face}</svg>`;
    }

    function nextRound() {
      clearTimeout(nextTimer);
      locked = false;
      wrongAttempts = 0;
      feedbackEl.textContent = "Toque na figurinha certa! 👆";

      let options = [];
      let target = null;

      if (mode === "colors") {
        const pickedColors = shuffle(COLORS).slice(0, 3);
        const commonShape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
        options = pickedColors.map((c) => ({
          color: c,
          shape: commonShape,
          label: c.name,
        }));
        target = options[Math.floor(Math.random() * options.length)];
        promptEl.textContent = `Ache a cor ${target.color.fem}!`;
        currentPromptSpeech = `Ache a cor ${target.color.fem.toLowerCase()}!`;
        currentPromptClips = [`cor-${target.color.id}`];
        previewEl.innerHTML = `<div style="width:40px;height:40px;border-radius:50%;background:${target.color.hex};border:4px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.18)"></div>`;
      } else if (mode === "shapes") {
        const pickedShapes = shuffle(SHAPES).slice(0, 3);
        const pickedColors = shuffle(COLORS).slice(0, 3);
        options = pickedShapes.map((s, idx) => ({
          color: pickedColors[idx],
          shape: s,
          label: s.name,
        }));
        target = options[Math.floor(Math.random() * options.length)];
        promptEl.textContent = `Ache ${target.shape.article} ${target.shape.name}!`;
        currentPromptSpeech = `Ache ${target.shape.article} ${target.shape.name.toLowerCase()}!`;
        currentPromptClips = [`forma-${target.shape.id}`];
        previewEl.innerHTML = renderShapeSVG(target.shape.id, "#94a3b8", "#475569", false);
      } else {
        // Misturado (cor + forma)
        const pickedColors = shuffle(COLORS).slice(0, 3);
        const pickedShapes = shuffle(SHAPES).slice(0, 3);
        options = [0, 1, 2].map((i) => ({
          color: pickedColors[i],
          shape: pickedShapes[i],
          label: `${pickedShapes[i].name}`,
        }));
        target = options[Math.floor(Math.random() * options.length)];
        const colorWord = target.shape.gender === "f" ? target.color.fem : target.color.name;
        promptEl.textContent = `Ache ${target.shape.article} ${target.shape.name} ${colorWord}!`;
        currentPromptSpeech = `Ache ${target.shape.article} ${target.shape.name.toLowerCase()} ${colorWord.toLowerCase()}!`;
        currentPromptClips = [`forma-${target.shape.id}`, colorWordClip(target.color.id, target.shape.gender)];
        previewEl.innerHTML = renderShapeSVG(target.shape.id, target.color.hex, target.color.stroke, false);
      }

      choicesEl.innerHTML = "";
      options.forEach((opt) => {
        const isCorrect = opt === target;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-card";
        btn.dataset.correct = isCorrect ? "1" : "0";
        btn.innerHTML = `
          ${renderShapeSVG(opt.shape.id, opt.color.hex, opt.color.stroke, true)}
          <span class="choice-label">${opt.label}</span>
        `;
        btn.addEventListener("click", () => handleChoice(btn, isCorrect));
        choicesEl.appendChild(btn);
      });

      HubAudio.playVoice(currentPromptClips, currentPromptSpeech);
    }

    function handleChoice(btn, isCorrect) {
      if (locked) return;
      if (isCorrect) {
        locked = true;
        stars++;
        starsEl.textContent = String(stars);
        btn.classList.add("correct");
        const praise = randomPraise();
        feedbackEl.textContent = praise;
        HubAudio.success();
        HubAudio.playVoice(stars % 2 === 0 ? "praise-2" : "praise-1", "Isso aí! Muito bem!");
        celebrateDanny(dannyEl);
        spawnConfetti(22);
        nextTimer = setTimeout(nextRound, 1600);
      } else {
        wrongAttempts++;
        btn.classList.remove("wrong");
        void btn.offsetWidth;
        btn.classList.add("wrong");
        feedbackEl.textContent = "Quase! Tenta outra figurinha! 😊";
        HubAudio.gentleOops();
        if (wrongAttempts >= 2) {
          const rightBtn = choicesEl.querySelector('[data-correct="1"]');
          if (rightBtn) rightBtn.classList.add("hint-glow");
        }
      }
    }

    const promptBubble = speakBtn.closest(".speech-bubble");
    if (promptBubble) {
      promptBubble.style.cursor = "pointer";
      promptBubble.addEventListener("click", () => {
        HubAudio.pop();
        HubAudio.playVoice(currentPromptClips, currentPromptSpeech);
      });
    } else {
      speakBtn.addEventListener("click", () => {
        HubAudio.pop();
        HubAudio.playVoice(currentPromptClips, currentPromptSpeech);
      });
    }

    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.colorsMode;
        modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
        HubAudio.pop();
        nextRound();
      });
    });

    function enter() {
      nextRound();
    }

    function exit() {
      clearTimeout(nextTimer);
      HubAudio.stopSpeech();
    }

    return { enter, exit };
  })();

  // ==================== JOGO 3: CONTE COM O DANNY! ====================
  const CountGame = (() => {
    const CRITTERS = [
      { id: "bear", img: "./assets/characters/urso.svg", singular: "urso", plural: "ursos", question: "Quantos" },
      { id: "saber", img: "./assets/characters/sabre.svg", singular: "sabre de luz", plural: "sabres de luz", question: "Quantos" },
      { id: "dino", img: "./assets/characters/dino.svg", singular: "dinossauro", plural: "dinossauros", question: "Quantos" },
      { id: "shark", img: "./assets/characters/tubarao.svg", singular: "tubarão", plural: "tubarões", question: "Quantos" },
      { id: "robot", img: "./assets/characters/robo.svg", singular: "robô", plural: "robôs", question: "Quantos" },
      { id: "rocket", img: "./assets/characters/foguete.svg", singular: "foguete", plural: "foguetes", question: "Quantos" },
      { id: "duck", emoji: "🦆", singular: "patinho", plural: "patinhos", question: "Quantos" },
      { id: "penguin", emoji: "🐧", singular: "pinguim", plural: "pinguins", question: "Quantos" },
      { id: "star", emoji: "⭐", singular: "estrela", plural: "estrelas", question: "Quantas" },
      { id: "drum", emoji: "🥁", singular: "tambor", plural: "tambores", question: "Quantos" },
    ];
    let lastCritterId = "";

    const NUM_WORDS = ["", "um", "dois", "três", "quatro", "cinco"];

    const starsEl = document.getElementById("count-stars");
    const dannyEl = document.getElementById("count-danny");
    const promptEl = document.getElementById("count-prompt-text");
    const feedbackEl = document.getElementById("count-feedback");
    const crittersEl = document.getElementById("count-critters");
    const optionsEl = document.getElementById("count-options");
    const speakBtn = document.getElementById("count-btn-speak");

    let stars = 0;
    let targetCount = 1;
    let lastCount = 0;
    let currentCritter = CRITTERS[0];
    let countedSoFar = 0;
    let locked = false;
    let wrongAttempts = 0;
    let currentPromptSpeech = "";
    let nextTimer = null;

    function nextRound() {
      clearTimeout(nextTimer);
      locked = false;
      countedSoFar = 0;
      wrongAttempts = 0;

      // Pick a number 1..5 different from the previous round
      let n = 1 + Math.floor(Math.random() * 5);
      if (n === lastCount) n = (n % 5) + 1;
      targetCount = n;
      lastCount = n;

      // Prefer the illustrated Danny Go! friends (70%) and avoid repeating the same one twice
      const illustrated = CRITTERS.filter((c) => c.img);
      const critterPool = Math.random() < 0.7 ? illustrated : CRITTERS;
      const candidates = critterPool.filter((c) => c.id !== lastCritterId);
      currentCritter = candidates[Math.floor(Math.random() * candidates.length)];
      lastCritterId = currentCritter.id;
      promptEl.textContent = `${currentCritter.question} ${currentCritter.plural} você vê?`;
      feedbackEl.textContent = "Toque nos bichinhos para contar junto! 👆";
      currentPromptSpeech = `${currentCritter.question} ${currentCritter.plural} você vê? Vamos contar!`;

      // Render tappable critters
      crittersEl.innerHTML = "";
      for (let i = 0; i < targetCount; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "critter-btn";
        btn.innerHTML = currentCritter.img
          ? `<img src="${currentCritter.img}" alt="" aria-hidden="true" draggable="false" />`
          : `<span aria-hidden="true">${currentCritter.emoji}</span>`;
        btn.setAttribute("aria-label", currentCritter.singular);
        btn.addEventListener("click", () => {
          if (locked) return;
          if (!btn.classList.contains("counted")) {
            countedSoFar++;
            btn.classList.add("counted");
            const badge = document.createElement("span");
            badge.className = "critter-badge";
            badge.textContent = String(countedSoFar);
            btn.appendChild(badge);
            HubAudio.countNote(countedSoFar);
            HubAudio.playVoice(`num-${countedSoFar}`, NUM_WORDS[countedSoFar]);
            if (countedSoFar === targetCount) {
              feedbackEl.textContent = `Contamos ${targetCount}! Agora toque no número ${targetCount} 👇`;
            } else {
              feedbackEl.textContent = `Contando: ${countedSoFar}...`;
            }
          } else {
            HubAudio.pop();
          }
        });
        crittersEl.appendChild(btn);
      }

      // Build 3 unique number choices (1..5) including targetCount
      const pool = shuffle([1, 2, 3, 4, 5].filter((v) => v !== targetCount)).slice(0, 2);
      const choices = shuffle([targetCount, ...pool]);

      optionsEl.innerHTML = "";
      choices.forEach((num) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "number-btn";
        btn.dataset.correct = num === targetCount ? "1" : "0";
        const dotsHtml = Array.from({ length: num }, () => '<span class="number-dot"></span>').join("");
        btn.innerHTML = `
          <span class="number-digit">${num}</span>
          <span class="number-dots" aria-hidden="true">${dotsHtml}</span>
        `;
        btn.addEventListener("click", () => handleNumberChoice(btn, num === targetCount));
        optionsEl.appendChild(btn);
      });

      HubAudio.playVoice(`count-${currentCritter.id}`, currentPromptSpeech);
    }

    function handleNumberChoice(btn, isCorrect) {
      if (locked) return;
      if (isCorrect) {
        locked = true;
        stars++;
        starsEl.textContent = String(stars);
        btn.classList.add("correct");
        const noun = targetCount === 1 ? currentCritter.singular : currentCritter.plural;
        feedbackEl.textContent = `${randomPraise()} São ${targetCount} ${noun}!`;
        HubAudio.success();
        HubAudio.playVoice(["praise-1", `num-${targetCount}`], `Isso aí! ${NUM_WORDS[targetCount]} ${noun}!`);
        celebrateDanny(dannyEl);
        spawnConfetti(24);
        nextTimer = setTimeout(nextRound, 1850);
      } else {
        wrongAttempts++;
        btn.classList.remove("wrong");
        void btn.offsetWidth;
        btn.classList.add("wrong");
        feedbackEl.textContent = "Quase! Toca nos bichinhos para contar! 😊";
        HubAudio.gentleOops();
        if (wrongAttempts >= 2) {
          const rightBtn = optionsEl.querySelector('[data-correct="1"]');
          if (rightBtn) rightBtn.classList.add("hint-glow");
        }
      }
    }

    const promptBubble = speakBtn.closest(".speech-bubble");
    if (promptBubble) {
      promptBubble.style.cursor = "pointer";
      promptBubble.addEventListener("click", () => {
        HubAudio.pop();
        HubAudio.playVoice(`count-${currentCritter.id}`, currentPromptSpeech);
      });
    } else {
      speakBtn.addEventListener("click", () => {
        HubAudio.pop();
        HubAudio.playVoice(`count-${currentCritter.id}`, currentPromptSpeech);
      });
    }

    function enter() {
      nextRound();
    }

    function exit() {
      clearTimeout(nextTimer);
      HubAudio.stopSpeech();
    }

    return { enter, exit };
  })();

  // ==================== JOGO 4: MEMÓRIA DO DANNY! ====================
  const MemoryGame = (() => {
    const CARD_DECK = [
      { id: "danny-jump", img: "./assets/danny-jump.png", label: "Danny!", voice: "name-danny" },
      { id: "danny-run", img: "./assets/danny-run-0.png", label: "Correr!", voice: "name-run" },
      { id: "bear", img: "./assets/characters/urso.svg", label: "Urso", voice: "name-bear" },
      { id: "saber", img: "./assets/characters/sabre.svg", label: "Sabre de Luz", voice: "name-saber" },
      { id: "dino", img: "./assets/characters/dino.svg", label: "Dino", voice: "name-dino" },
      { id: "shark", img: "./assets/characters/tubarao.svg", label: "Tubarão", voice: "name-shark" },
      { id: "robot", img: "./assets/characters/robo.svg", label: "Robô", voice: "name-robot" },
      { id: "rocket", img: "./assets/characters/foguete.svg", label: "Foguete", voice: "name-rocket" },
      { id: "duck", emoji: "🦆", label: "Patinho", voice: "name-duck" },
      { id: "penguin", emoji: "🐧", label: "Pinguim", voice: "name-penguin" },
      { id: "volcano", emoji: "🌋", label: "Vulcão", voice: "name-volcano" },
      { id: "star", emoji: "⭐", label: "Estrela", voice: "name-star" },
    ];
    // Characters with illustrations come first so small boards always show the Danny Go! friends
    const FEATURED_IDS = ["danny-jump", "bear", "saber", "dino", "shark", "robot", "rocket", "danny-run"];

    const starsEl = document.getElementById("memory-stars");
    const dannyEl = document.getElementById("memory-danny");
    const feedbackEl = document.getElementById("memory-feedback");
    const gridEl = document.getElementById("memory-grid");
    const winOverlay = document.getElementById("memory-win-overlay");
    const playAgainBtn = document.getElementById("memory-btn-play-again");
    const restartBtn = document.getElementById("memory-btn-restart");
    const minusBtn = document.getElementById("memory-btn-minus");
    const plusBtn = document.getElementById("memory-btn-plus");
    const cardCountEl = document.getElementById("memory-card-count");

    const MIN_PAIRS = 2; // 4 cartas
    const DEFAULT_PAIRS = 3; // 6 cartas (padrão)
    const MAX_PAIRS = CARD_DECK.length; // 24 cartas

    let pairCount = DEFAULT_PAIRS;
    let stars = 0;
    let firstCard = null;
    let secondCard = null;
    let busy = false;
    let matchedPairs = 0;
    let flipTimer = null;

    function updateStepperUI() {
      if (cardCountEl) cardCountEl.textContent = `🃏 ${pairCount * 2} cartas`;
      if (minusBtn) minusBtn.disabled = pairCount <= MIN_PAIRS;
      if (plusBtn) plusBtn.disabled = pairCount >= MAX_PAIRS;
    }

    function buildBoard() {
      clearTimeout(flipTimer);
      firstCard = null;
      secondCard = null;
      busy = false;
      matchedPairs = 0;
      winOverlay.classList.add("hidden");
      feedbackEl.textContent = "Vire duas cartinhas iguais! 👆";
      updateStepperUI();

      gridEl.className = `memory-grid pairs-${pairCount}`;
      const featured = shuffle(CARD_DECK.filter((c) => FEATURED_IDS.includes(c.id)));
      const others = shuffle(CARD_DECK.filter((c) => !FEATURED_IDS.includes(c.id)));
      const chosen = [...featured, ...others].slice(0, pairCount);
      const deck = shuffle([...chosen, ...chosen]);

      gridEl.innerHTML = "";
      deck.forEach((item) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "mem-card";
        card.dataset.cardId = item.id;
        card.setAttribute("aria-label", "Carta virada");

        const artHtml = item.img
          ? `<img src="${item.img}" alt="${item.label}" />`
          : `<span class="mem-emoji" aria-hidden="true">${item.emoji}</span>`;

        card.innerHTML = `
          <div class="mem-card-inner">
            <div class="mem-face mem-front"></div>
            <div class="mem-face mem-back">
              ${artHtml}
              <span class="mem-label">${item.label}</span>
            </div>
          </div>
        `;
        card.addEventListener("click", () => handleCardTap(card, item));
        gridEl.appendChild(card);
      });
    }

    function handleCardTap(card, item) {
      if (busy || card.classList.contains("flipped") || card.classList.contains("matched")) {
        return;
      }

      card.classList.add("flipped");
      HubAudio.flip();

      if (!firstCard) {
        firstCard = { card, item };
        feedbackEl.textContent = `${item.label}! Onde está o outro igual?`;
        return;
      }

      secondCard = { card, item };
      busy = true;

      if (firstCard.item.id === secondCard.item.id) {
        // Match!
        firstCard.card.classList.add("matched");
        secondCard.card.classList.add("matched");
        matchedPairs++;
        stars++;
        starsEl.textContent = String(stars);
        feedbackEl.textContent = `${randomPraise()} Par de ${item.label}!`;
        HubAudio.success();
        if (item.voice) {
          setTimeout(() => HubAudio.playVoice(item.voice, item.label), 380);
        }
        celebrateDanny(dannyEl);
        spawnConfetti(16);

        firstCard = null;
        secondCard = null;
        busy = false;

        if (matchedPairs >= pairCount) {
          flipTimer = setTimeout(() => {
            HubAudio.fanfare();
            HubAudio.playVoice("memory-win", "Parabéns! Você achou todos os pares!");
            spawnConfetti(36);
            winOverlay.classList.remove("hidden");
          }, 550);
        }
      } else {
        feedbackEl.textContent = "Quase! Vamos tentar de novo! 😊";
        flipTimer = setTimeout(() => {
          if (firstCard) firstCard.card.classList.remove("flipped");
          if (secondCard) secondCard.card.classList.remove("flipped");
          firstCard = null;
          secondCard = null;
          busy = false;
        }, 1050);
      }
    }

    if (minusBtn) {
      minusBtn.addEventListener("click", () => {
        if (pairCount <= MIN_PAIRS) return;
        pairCount--;
        HubAudio.pop();
        buildBoard();
      });
    }

    if (plusBtn) {
      plusBtn.addEventListener("click", () => {
        if (pairCount >= MAX_PAIRS) return;
        pairCount++;
        HubAudio.pop();
        buildBoard();
      });
    }

    restartBtn.addEventListener("click", () => {
      HubAudio.pop();
      buildBoard();
    });

    playAgainBtn.addEventListener("click", () => {
      HubAudio.pop();
      buildBoard();
    });

    function enter() {
      buildBoard();
    }

    function exit() {
      clearTimeout(flipTimer);
      HubAudio.stopSpeech();
    }

    return { enter, exit };
  })();

  // ==================== SCREEN ROUTER ====================
  const screens = {
    menu: document.getElementById("menu-screen"),
    pula: document.getElementById("app"),
    colors: document.getElementById("game-colors"),
    count: document.getElementById("game-count"),
    memory: document.getElementById("game-memory"),
    glow: document.getElementById("game-glow"),
    lava: document.getElementById("game-lava"),
    animals: document.getElementById("game-animals"),
    sizes: document.getElementById("game-sizes"),
    shadows: document.getElementById("game-shadows"),
    vowels: document.getElementById("game-vowels"),
    math: document.getElementById("game-math"),
    reading: document.getElementById("game-reading"),
  };

  let activeScreen = "menu";

  function showScreen(name) {
    if (!screens[name]) return;

    // Cleanly exit previous screen
    if (activeScreen === "pula" && window.DannyPulaGame) window.DannyPulaGame.exit();
    if (activeScreen === "colors") ColorsGame.exit();
    if (activeScreen === "count") CountGame.exit();
    if (activeScreen === "memory") MemoryGame.exit();
    if (activeScreen === "glow" && window.DannyGlowGame) window.DannyGlowGame.exit();
    if (activeScreen === "lava" && window.DannyLavaBoatGame) window.DannyLavaBoatGame.exit();
    if (window.DannyEduGames && window.DannyEduGames[activeScreen]) {
      window.DannyEduGames[activeScreen].exit();
    }

    Object.entries(screens).forEach(([key, el]) => {
      if (el) el.classList.toggle("hidden", key !== name);
    });

    activeScreen = name;

    // Enter new screen
    if (name === "pula" && window.DannyPulaGame) window.DannyPulaGame.enter();
    if (name === "colors") ColorsGame.enter();
    if (name === "count") CountGame.enter();
    if (name === "memory") MemoryGame.enter();
    if (name === "glow" && window.DannyGlowGame) window.DannyGlowGame.enter();
    if (name === "lava" && window.DannyLavaBoatGame) window.DannyLavaBoatGame.enter();
    if (window.DannyEduGames && window.DannyEduGames[name]) {
      window.DannyEduGames[name].enter();
    }
  }

  // Menu game cards
  document.querySelectorAll(".game-card[data-game]").forEach((card) => {
    card.addEventListener("click", () => {
      HubAudio.pop();
      showScreen(card.dataset.game);
    });
  });

  // Home buttons (in Pula-Pula and in educational games)
  const btnHomePula = document.getElementById("btn-home-pula");
  if (btnHomePula) {
    btnHomePula.addEventListener("click", () => {
      HubAudio.pop();
      showScreen("menu");
    });
  }

  document.querySelectorAll('[data-action="go-menu"]').forEach((btn) => {
    btn.addEventListener("click", () => {
      HubAudio.pop();
      showScreen("menu");
    });
  });

  // Sound toggle buttons across Menu and Educational Games
  const menuBtnSound = document.getElementById("menu-btn-sound");
  if (menuBtnSound) {
    menuBtnSound.addEventListener("click", () => HubAudio.toggle());
  }
  document.querySelectorAll('[data-action="toggle-sound"]').forEach((btn) => {
    btn.addEventListener("click", () => HubAudio.toggle());
  });

  // ESC returns to Menu on PC
  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape" && activeScreen !== "menu") {
      HubAudio.pop();
      showScreen("menu");
    }
  });

  // Expose Hub sync hook for game.js & edu-games.js
  window.DannyHub = {
    showScreen,
    setSoundEnabled: HubAudio.setEnabled,
    playVoice: HubAudio.playVoice,
    audio: HubAudio,
    randomPraise,
    celebrateDanny,
  };

  // ==================== PWA: SERVICE WORKER & INSTALL APP ====================
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  const btnInstallApp = document.getElementById("btn-install-app");
  const installOverlay = document.getElementById("install-overlay");
  const installStepsEl = document.getElementById("install-steps");
  const btnCloseInstall = document.getElementById("btn-close-install");
  let deferredInstallPrompt = null;

  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const isMobile = isIOS || /Android/i.test(navigator.userAgent);

  if (btnInstallApp && !isStandalone && isMobile) {
    // On iOS & Android show the button right away so parents can always create the shortcut
    btnInstallApp.classList.remove("hidden");
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (btnInstallApp && !isStandalone) {
      btnInstallApp.classList.remove("hidden");
    }
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    if (btnInstallApp) btnInstallApp.classList.add("hidden");
    if (installOverlay) installOverlay.classList.add("hidden");
  });

  if (btnInstallApp) {
    btnInstallApp.addEventListener("click", async () => {
      HubAudio.pop();
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        try {
          await deferredInstallPrompt.userChoice;
        } catch (_) {}
        deferredInstallPrompt = null;
        return;
      }

      if (installStepsEl) {
        if (isIOS) {
          installStepsEl.innerHTML = `
            <li>Toque no botão <strong>Compartilhar (⬆️)</strong> na barra do Safari.</li>
            <li>Role para baixo e toque em <strong>Adicionar à Tela de Início (+)</strong>.</li>
            <li>Toque em <strong>Adicionar</strong> no canto superior direito!</li>
          `;
        } else {
          installStepsEl.innerHTML = `
            <li>Toque nos <strong>3 pontinhos (⋮)</strong> no canto superior do navegador.</li>
            <li>Toque em <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</li>
            <li>Confirme tocando em <strong>Instalar</strong>!</li>
          `;
        }
      }
      if (installOverlay) installOverlay.classList.remove("hidden");
    });
  }

  if (btnCloseInstall && installOverlay) {
    btnCloseInstall.addEventListener("click", () => {
      HubAudio.pop();
      installOverlay.classList.add("hidden");
    });
    installOverlay.addEventListener("click", (e) => {
      if (e.target === installOverlay) {
        installOverlay.classList.add("hidden");
      }
    });
  }

  // Start on the Game Selection Menu
  showScreen("menu");
})();
