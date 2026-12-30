 /* ============================================================================
   MUNDO DO DANNY GO! — NOVOS JOGOS EDUCATIVOS (3 ANOS)
   7. Som dos Bichos!  8. Grande e Pequeno!  9. Ache a Sombra!  10. Vogais!
   ============================================================================ */

(() => {
  "use strict";

  function hub() {
    return window.DannyHub || {};
  }

  function audio() {
    return (hub().audio) || {
      pop() {},
      countNote() {},
      gentleOops() {},
      success() {},
      fanfare() {},
      speak() {},
      playVoice() {},
      stopSpeech() {},
      tone() {},
      unlockMobileAudio() {},
    };
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function randomPraise() {
    return typeof hub().randomPraise === "function" ? hub().randomPraise() : "ISSO AÍ! 🎉";
  }

  function celebrateDanny(imgEl) {
    if (typeof hub().celebrateDanny === "function") hub().celebrateDanny(imgEl);
  }

  function spawnConfetti(count = 22) {
    if (typeof window.__spawnDannyConfetti === "function") window.__spawnDannyConfetti(count);
  }

  function bindBubbleReplay(speakBtn, callback) {
    if (!speakBtn) return;
    const bubble = speakBtn.closest(".speech-bubble");
    if (bubble) {
      bubble.style.cursor = "pointer";
      bubble.addEventListener("click", callback);
    } else {
      speakBtn.addEventListener("click", callback);
    }
  }

  // ==================== JOGO 7: SOM DOS BICHOS! ====================
  const AnimalsGame = (() => {
    const ANIMALS = [
      {
        id: "dog",
        name: "Cachorro",
        emoji: "🐶",
        soundLabel: "Au! Au!",
        speech: "Au! Au! Au!",
        color: "#fef3c7",
        border: "#f59e0b",
        sfx(a) {
          a.tone(360, 0.11, "sawtooth", 0.13, 520, 0);
          a.tone(380, 0.12, "sawtooth", 0.13, 560, 0.16);
        },
      },
      {
        id: "cat",
        name: "Gatinho",
        emoji: "🐱",
        soundLabel: "Miau! Miau!",
        speech: "Miau! Miau!",
        color: "#fce7f3",
        border: "#ec4899",
        sfx(a) {
          a.tone(620, 0.24, "sine", 0.16, 860, 0);
          a.tone(840, 0.24, "sine", 0.14, 520, 0.22);
        },
      },
      {
        id: "cow",
        name: "Vaquinha",
        emoji: "🐄",
        soundLabel: "Muuu!",
        speech: "Muuuuu!",
        color: "#e0f2fe",
        border: "#0284c7",
        sfx(a) {
          a.tone(170, 0.42, "sawtooth", 0.12, 130, 0);
        },
      },
      {
        id: "duck",
        name: "Patinho",
        emoji: "🦆",
        soundLabel: "Quá! Quá!",
        speech: "Quá! Quá! Quá!",
        color: "#fef9c3",
        border: "#eab308",
        sfx(a) {
          a.tone(520, 0.1, "square", 0.1, 360, 0);
          a.tone(520, 0.1, "square", 0.1, 360, 0.14);
          a.tone(540, 0.12, "square", 0.1, 350, 0.28);
        },
      },
      {
        id: "chick",
        name: "Pintinho",
        emoji: "🐥",
        soundLabel: "Piu! Piu!",
        speech: "Piu! Piu! Piu!",
        color: "#fef08a",
        border: "#ca8a04",
        sfx(a) {
          a.tone(1100, 0.09, "sine", 0.15, 1480, 0);
          a.tone(1150, 0.09, "sine", 0.15, 1520, 0.13);
          a.tone(1200, 0.1, "sine", 0.15, 1600, 0.26);
        },
      },
      {
        id: "lion",
        name: "Leão",
        emoji: "🦁",
        soundLabel: "Roooar!",
        speech: "Roooar!",
        color: "#ffedd5",
        border: "#ea580c",
        sfx(a) {
          a.tone(210, 0.36, "sawtooth", 0.14, 95, 0);
        },
      },
      {
        id: "sheep",
        name: "Ovelhinha",
        emoji: "🐑",
        soundLabel: "Mééé!",
        speech: "Méééé!",
        color: "#f3e8ff",
        border: "#9333ea",
        sfx(a) {
          a.tone(420, 0.12, "triangle", 0.15, 480, 0);
          a.tone(460, 0.12, "triangle", 0.15, 410, 0.11);
          a.tone(440, 0.16, "triangle", 0.15, 390, 0.22);
        },
      },
      {
        id: "elephant",
        name: "Elefante Kent",
        img: "./assets/kent-elephant.png",
        soundLabel: "Fuuu!",
        speech: "Fuuuuu!",
        color: "#cffafe",
        border: "#0891b2",
        sfx(a) {
          a.tone(320, 0.16, "sawtooth", 0.13, 660, 0);
          a.tone(660, 0.24, "triangle", 0.15, 520, 0.15);
        },
      },
    ];

    const starsEl = document.getElementById("animals-stars");
    const dannyEl = document.getElementById("animals-danny");
    const promptEl = document.getElementById("animals-prompt-text");
    const feedbackEl = document.getElementById("animals-feedback");
    const soundBanner = document.getElementById("animals-sound-banner");
    const soundTextEl = document.getElementById("animals-sound-text");
    const choicesEl = document.getElementById("animals-choices");
    const speakBtn = document.getElementById("animals-btn-speak");
    const modeBtns = document.querySelectorAll("[data-animals-mode]");

    let mode = "quiz"; // "quiz" | "explore"
    let stars = 0;
    let target = ANIMALS[0];
    let lastAnimalId = "";
    let locked = false;
    let wrongAttempts = 0;
    let nextTimer = null;

    function playAnimalCall(animal, includeQuestion = false) {
      const a = audio();
      a.unlockMobileAudio();
      if (animal.sfx) animal.sfx(a);
      const clipId = includeQuestion ? `ask-animal-${animal.id}` : `animal-${animal.id}`;
      const fallback = includeQuestion
        ? `${animal.speech} Que bicho faz ${animal.soundLabel}?`
        : `${animal.name}! ${animal.speech}`;
      a.playVoice(clipId, fallback);
    }

    function renderArt(animal) {
      return animal.img
        ? `<img src="${animal.img}" alt="${animal.name}" class="animal-card-img" draggable="false" />`
        : `<span class="animal-card-emoji" aria-hidden="true">${animal.emoji}</span>`;
    }

    function renderExplore() {
      clearTimeout(nextTimer);
      locked = false;
      soundBanner.classList.add("hidden");
      promptEl.textContent = "Toque nos bichinhos para ouvir! 🐾";
      feedbackEl.textContent = "Qual som você quer ouvir agora? 🔊";
      choicesEl.className = "choices-grid animals-grid explore-mode";
      choicesEl.innerHTML = "";

      ANIMALS.forEach((animal) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-card animal-card";
        btn.style.background = animal.color;
        btn.style.borderColor = "#ffffff";
        btn.innerHTML = `
          ${renderArt(animal)}
          <span class="choice-label">${animal.name}</span>
          <span class="animal-chip-sound">${animal.soundLabel}</span>
        `;
        btn.addEventListener("click", () => {
          btn.classList.remove("animal-bounce");
          void btn.offsetWidth;
          btn.classList.add("animal-bounce");
          feedbackEl.textContent = `${animal.name} faz: ${animal.soundLabel} 🎵`;
          playAnimalCall(animal, false);
          celebrateDanny(dannyEl);
        });
        choicesEl.appendChild(btn);
      });

      audio().playVoice("animals-explore", "Toque nos bichinhos para ouvir o som!");
    }

    function nextRound() {
      clearTimeout(nextTimer);
      if (mode === "explore") {
        renderExplore();
        return;
      }

      locked = false;
      wrongAttempts = 0;
      soundBanner.classList.remove("hidden");

      const pool = ANIMALS.filter((a) => a.id !== lastAnimalId);
      target = pool[Math.floor(Math.random() * pool.length)];
      lastAnimalId = target.id;

      const others = shuffle(ANIMALS.filter((a) => a.id !== target.id)).slice(0, 2);
      const options = shuffle([target, ...others]);

      promptEl.textContent = "Que bicho faz esse som? 🎵";
      feedbackEl.textContent = "Toque no bichinho certo! 👆";
      soundTextEl.textContent = target.soundLabel;

      choicesEl.className = "choices-grid animals-grid";
      choicesEl.innerHTML = "";

      options.forEach((animal) => {
        const isCorrect = animal.id === target.id;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-card animal-card";
        btn.style.background = animal.color;
        btn.dataset.correct = isCorrect ? "1" : "0";
        btn.innerHTML = `
          ${renderArt(animal)}
          <span class="choice-label">${animal.name}</span>
        `;
        btn.addEventListener("click", () => handleChoice(btn, animal, isCorrect));
        choicesEl.appendChild(btn);
      });

      playAnimalCall(target, true);
    }

    function handleChoice(btn, animal, isCorrect) {
      if (locked) return;
      const a = audio();
      if (isCorrect) {
        locked = true;
        stars++;
        starsEl.textContent = String(stars);
        btn.classList.add("correct");
        feedbackEl.textContent = `${randomPraise()} É o ${animal.name}: ${animal.soundLabel}`;
        a.success();
        a.playVoice(["praise-1", `animal-${animal.id}`], `Isso aí! ${animal.name}! ${animal.speech}`);
        celebrateDanny(dannyEl);
        spawnConfetti(22);
        nextTimer = setTimeout(nextRound, 2100);
      } else {
        wrongAttempts++;
        btn.classList.remove("wrong");
        void btn.offsetWidth;
        btn.classList.add("wrong");
        feedbackEl.textContent = `Esse é o ${animal.name}! Tenta outro bichinho! 😊`;
        a.gentleOops();
        if (wrongAttempts >= 2) {
          const rightBtn = choicesEl.querySelector('[data-correct="1"]');
          if (rightBtn) rightBtn.classList.add("hint-glow");
        }
      }
    }

    function replayCurrent() {
      audio().pop();
      if (mode === "explore") {
        audio().playVoice("animals-explore", "Toque nos bichinhos para ouvir o som!");
      } else {
        soundBanner.classList.remove("animal-bounce");
        void soundBanner.offsetWidth;
        soundBanner.classList.add("animal-bounce");
        playAnimalCall(target, true);
      }
    }

    bindBubbleReplay(speakBtn, replayCurrent);
    if (soundBanner) soundBanner.addEventListener("click", replayCurrent);

    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.animalsMode;
        modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
        audio().pop();
        nextRound();
      });
    });

    return {
      enter() {
        nextRound();
      },
      exit() {
        clearTimeout(nextTimer);
        audio().stopSpeech();
      },
    };
  })();

  // ==================== JOGO 8: GRANDE E PEQUENO! ====================
  const SizesGame = (() => {
    const ITEMS = [
      { id: "kent", name: "Elefante", img: "./assets/kent-elephant.png" },
      { id: "dino", name: "Dinossauro", img: "./assets/characters/dino.svg" },
      { id: "bear", name: "Urso", img: "./assets/characters/urso.svg" },
      { id: "rocket", name: "Foguete", img: "./assets/characters/foguete.svg" },
      { id: "shark", name: "Tubarão", img: "./assets/characters/tubarao.svg" },
      { id: "robot", name: "Robô", img: "./assets/characters/robo.svg" },
      { id: "danny", name: "Danny Go", img: "./assets/danny-jump.png" },
      { id: "pap-pap", name: "Pap Pap", img: "./assets/characters/pap-pap.png" },
    ];

    const LEVELS = [
      { rank: 1, key: "sm", label: "PEQUENO" },
      { rank: 2, key: "md", label: "MÉDIO" },
      { rank: 3, key: "lg", label: "GRANDE" },
    ];

    const starsEl = document.getElementById("sizes-stars");
    const dannyEl = document.getElementById("sizes-danny");
    const previewEl = document.getElementById("sizes-target-preview");
    const promptEl = document.getElementById("sizes-prompt-text");
    const feedbackEl = document.getElementById("sizes-feedback");
    const choicesEl = document.getElementById("sizes-choices");
    const speakBtn = document.getElementById("sizes-btn-speak");
    const modeBtns = document.querySelectorAll("[data-sizes-mode]");

    let mode = "compare"; // "compare" | "order"
    let stars = 0;
    let lastItemId = "";
    let wantBiggest = true;
    let expectedRank = 1;
    let currentSpeech = "";
    let currentClip = "size-big";
    let locked = false;
    let wrongAttempts = 0;
    let nextTimer = null;

    function previewBadge(type) {
      if (type === "big") {
        return `<div class="size-preview-dot big"></div>`;
      }
      if (type === "small") {
        return `<div class="size-preview-dot small"></div>`;
      }
      return `<div class="size-preview-stairs"><span></span><span></span><span></span></div>`;
    }

    function nextRound() {
      clearTimeout(nextTimer);
      locked = false;
      wrongAttempts = 0;
      expectedRank = 1;

      const candidates = ITEMS.filter((it) => it.id !== lastItemId);
      const item = candidates[Math.floor(Math.random() * candidates.length)];
      lastItemId = item.id;

      const shuffledLevels = shuffle(LEVELS);

      if (mode === "compare") {
        wantBiggest = Math.random() < 0.5;
        const word = wantBiggest ? "MAIOR" : "MENOR";
        const targetRank = wantBiggest ? 3 : 1;
        promptEl.textContent = `Qual ${item.name} é o ${word}?`;
        feedbackEl.textContent = wantBiggest
          ? "Toque no bem GRANDÃO! 🐘"
          : "Toque no bem PEQUENININHO! 🐭";
        currentSpeech = `Qual ${item.name} é o ${word.toLowerCase()}?`;
        currentClip = wantBiggest ? "size-big" : "size-small";
        previewEl.innerHTML = previewBadge(wantBiggest ? "big" : "small");

        choicesEl.innerHTML = "";
        shuffledLevels.forEach((lvl) => {
          const isCorrect = lvl.rank === targetRank;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-card size-card";
          btn.dataset.correct = isCorrect ? "1" : "0";
          btn.innerHTML = `
            <div class="size-art-box">
              <img src="${item.img}" alt="${item.name} ${lvl.label}" class="size-img size-${lvl.key}" draggable="false" />
            </div>
          `;
          btn.addEventListener("click", () => handleCompareTap(btn, isCorrect));
          choicesEl.appendChild(btn);
        });
      } else {
        // Ordem: do pequeno (1) até o grande (3)
        promptEl.textContent = `Toque do PEQUENO até o GRANDE! 📏`;
        feedbackEl.textContent = "Primeiro toque no bem PEQUENININHO! 1️⃣";
        currentSpeech = "Vamos colocar em ordem! Toque primeiro no menor, até chegar no maior!";
        currentClip = "size-order";
        previewEl.innerHTML = previewBadge("order");

        choicesEl.innerHTML = "";
        shuffledLevels.forEach((lvl) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-card size-card";
          btn.dataset.rank = String(lvl.rank);
          btn.innerHTML = `
            <div class="size-art-box">
              <img src="${item.img}" alt="${item.name} ${lvl.label}" class="size-img size-${lvl.key}" draggable="false" />
            </div>
          `;
          btn.addEventListener("click", () => handleOrderTap(btn, lvl));
          choicesEl.appendChild(btn);
        });
      }

      audio().playVoice(currentClip, currentSpeech);
    }

    function handleCompareTap(btn, isCorrect) {
      if (locked) return;
      const a = audio();
      if (isCorrect) {
        locked = true;
        stars++;
        starsEl.textContent = String(stars);
        btn.classList.add("correct");
        feedbackEl.textContent = `${randomPraise()} Você achou o ${wantBiggest ? "MAIOR" : "MENOR"}!`;
        a.success();
        a.playVoice(stars % 2 === 0 ? "praise-2" : "praise-1", "Isso aí! Muito bem!");
        celebrateDanny(dannyEl);
        spawnConfetti(22);
        nextTimer = setTimeout(nextRound, 1650);
      } else {
        wrongAttempts++;
        btn.classList.remove("wrong");
        void btn.offsetWidth;
        btn.classList.add("wrong");
        feedbackEl.textContent = wantBiggest
          ? "Quase! Procure o bem GRANDÃO! 😊"
          : "Quase! Procure o bem PEQUENININHO! 😊";
        a.gentleOops();
        if (wrongAttempts >= 2) {
          const rightBtn = choicesEl.querySelector('[data-correct="1"]');
          if (rightBtn) rightBtn.classList.add("hint-glow");
        }
      }
    }

    function handleOrderTap(btn, lvl) {
      if (locked || btn.classList.contains("size-picked")) return;
      const a = audio();

      if (lvl.rank === expectedRank) {
        wrongAttempts = 0;
        choicesEl.querySelectorAll(".hint-glow").forEach((el) => el.classList.remove("hint-glow"));
        btn.classList.add("size-picked", "correct");
        const badge = document.createElement("span");
        badge.className = "size-order-badge";
        badge.textContent = String(expectedRank);
        btn.appendChild(badge);
        a.countNote(expectedRank * 2 - 1);

        if (expectedRank === 1) {
          feedbackEl.textContent = "1! Pequeno! Agora toque no MÉDIO! 2️⃣";
          a.playVoice("size-step-1", "Pequeno! Agora toque no médio!");
          expectedRank = 2;
        } else if (expectedRank === 2) {
          feedbackEl.textContent = "2! Médio! Agora toque no GRANDÃO! 3️⃣";
          a.playVoice("size-step-2", "Médio! Agora toque no grande!");
          expectedRank = 3;
        } else {
          locked = true;
          stars++;
          starsEl.textContent = String(stars);
          feedbackEl.textContent = `${randomPraise()} Pequeno, Médio e Grande! 🎉`;
          a.success();
          a.playVoice(stars % 2 === 0 ? "praise-2" : "praise-1", "Muito bem! Pequeno, médio e grande!");
          celebrateDanny(dannyEl);
          spawnConfetti(26);
          nextTimer = setTimeout(nextRound, 1850);
        }
      } else {
        wrongAttempts++;
        btn.classList.remove("wrong");
        void btn.offsetWidth;
        btn.classList.add("wrong");
        a.gentleOops();
        const neededLabel = expectedRank === 1 ? "PEQUENO" : expectedRank === 2 ? "MÉDIO" : "GRANDE";
        feedbackEl.textContent = `Quase! Agora é o ${neededLabel}! 😊`;
        if (wrongAttempts >= 2) {
          const rightBtn = choicesEl.querySelector(`[data-rank="${expectedRank}"]`);
          if (rightBtn) rightBtn.classList.add("hint-glow");
        }
      }
    }

    bindBubbleReplay(speakBtn, () => {
      audio().pop();
      audio().playVoice(currentClip, currentSpeech);
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.sizesMode;
        modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
        audio().pop();
        nextRound();
      });
    });

    return {
      enter() {
        nextRound();
      },
      exit() {
        clearTimeout(nextTimer);
        audio().stopSpeech();
      },
    };
  })();

  // ==================== JOGO 9: ACHE A SOMBRA! ====================
  const ShadowsGame = (() => {
    const FRIENDS = [
      { id: "dino", name: "Dinossauro", img: "./assets/characters/dino.svg", voice: "name-dino" },
      { id: "kent", name: "Elefante Kent", img: "./assets/kent-elephant.png", voice: "name-kent" },
      { id: "bear", name: "Urso", img: "./assets/characters/urso.svg", voice: "name-bear" },
      { id: "rocket", name: "Foguete", img: "./assets/characters/foguete.svg", voice: "name-rocket" },
      { id: "shark", name: "Tubarão", img: "./assets/characters/tubarao.svg", voice: "name-shark" },
      { id: "robot", name: "Robô", img: "./assets/characters/robo.svg", voice: "name-robot" },
      { id: "saber", name: "Sabre de Luz", img: "./assets/characters/sabre.svg", voice: "name-saber" },
      { id: "danny", name: "Danny Go", img: "./assets/danny-jump.png", voice: "name-danny" },
      { id: "pap-pap", name: "Pap Pap", img: "./assets/characters/pap-pap.png", voice: "name-pappap" },
      { id: "bearhead", name: "Bearhead", img: "./assets/characters/bearhead.svg", voice: "name-bearhead" },
    ];

    const starsEl = document.getElementById("shadows-stars");
    const dannyEl = document.getElementById("shadows-danny");
    const feedbackEl = document.getElementById("shadows-feedback");
    const spotlightEl = document.getElementById("shadows-spotlight");
    const targetImgEl = document.getElementById("shadows-target-img");
    const targetNameEl = document.getElementById("shadows-target-name");
    const choicesEl = document.getElementById("shadows-choices");
    const speakBtn = document.getElementById("shadows-btn-speak");

    let stars = 0;
    let target = FRIENDS[0];
    let lastId = "";
    let locked = false;
    let wrongAttempts = 0;
    let nextTimer = null;

    function nextRound() {
      clearTimeout(nextTimer);
      locked = false;
      wrongAttempts = 0;

      const pool = FRIENDS.filter((f) => f.id !== lastId);
      target = pool[Math.floor(Math.random() * pool.length)];
      lastId = target.id;

      const others = shuffle(FRIENDS.filter((f) => f.id !== target.id)).slice(0, 2);
      const options = shuffle([target, ...others]);

      spotlightEl.classList.remove("revealed");
      targetImgEl.src = target.img;
      targetImgEl.classList.add("is-silhouette");
      targetNameEl.textContent = "";
      targetNameEl.classList.add("hidden");
      feedbackEl.textContent = "Toque no amiguinho igual à sombra! 👆";

      choicesEl.innerHTML = "";
      options.forEach((friend) => {
        const isCorrect = friend.id === target.id;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-card shadow-choice-card";
        btn.dataset.correct = isCorrect ? "1" : "0";
        btn.innerHTML = `
          <img src="${friend.img}" alt="${friend.name}" class="shadow-choice-img" draggable="false" />
          <span class="choice-label">${friend.name}</span>
        `;
        btn.addEventListener("click", () => handleTap(btn, friend, isCorrect));
        choicesEl.appendChild(btn);
      });

      audio().playVoice("shadow-ask", "De quem é essa sombra?");
    }

    function handleTap(btn, friend, isCorrect) {
      if (locked) return;
      const a = audio();
      if (isCorrect) {
        locked = true;
        stars++;
        starsEl.textContent = String(stars);
        btn.classList.add("correct");
        spotlightEl.classList.add("revealed");
        targetImgEl.classList.remove("is-silhouette");
        targetNameEl.textContent = `✨ ${friend.name}!`;
        targetNameEl.classList.remove("hidden");
        feedbackEl.textContent = `${randomPraise()} É o ${friend.name}!`;
        a.success();
        a.playVoice(["praise-1", friend.voice], `Isso aí! É o ${friend.name}!`);
        celebrateDanny(dannyEl);
        spawnConfetti(24);
        nextTimer = setTimeout(nextRound, 1950);
      } else {
        wrongAttempts++;
        btn.classList.remove("wrong");
        void btn.offsetWidth;
        btn.classList.add("wrong");
        feedbackEl.textContent = "Quase! Olhe bem o formato da sombra! 🔎";
        a.gentleOops();
        if (wrongAttempts >= 2) {
          const rightBtn = choicesEl.querySelector('[data-correct="1"]');
          if (rightBtn) rightBtn.classList.add("hint-glow");
        }
      }
    }

    bindBubbleReplay(speakBtn, () => {
      audio().pop();
      audio().playVoice("shadow-ask", "De quem é essa sombra?");
    });

    return {
      enter() {
        nextRound();
      },
      exit() {
        clearTimeout(nextTimer);
        audio().stopSpeech();
      },
    };
  })();

  // ==================== JOGO 10: VOGAIS DO DANNY! (A-E-I-O-U) ====================
  const VowelsGame = (() => {
    const VOWELS = [
      {
        letter: "A",
        word: "Abelha",
        emoji: "🐝",
        bg: "#ffe4e6",
        color: "#e11d48",
        note: 1,
        speech: "A! A de Abelha!",
      },
      {
        letter: "E",
        word: "Elefante",
        img: "./assets/kent-elephant.png",
        bg: "#e0f2fe",
        color: "#0284c7",
        note: 2,
        speech: "E! E de Elefante!",
      },
      {
        letter: "I",
        word: "Ilha",
        emoji: "🏝️",
        bg: "#dcfce7",
        color: "#16a34a",
        note: 3,
        speech: "I! I de Ilha!",
      },
      {
        letter: "O",
        word: "Ovelha",
        emoji: "🐑",
        bg: "#ffedd5",
        color: "#ea580c",
        note: 4,
        speech: "O! O de Ovelha!",
      },
      {
        letter: "U",
        word: "Urso",
        img: "./assets/characters/urso.svg",
        bg: "#f3e8ff",
        color: "#9333ea",
        note: 5,
        speech: "U! U de Urso!",
      },
    ];

    const starsEl = document.getElementById("vowels-stars");
    const dannyEl = document.getElementById("vowels-danny");
    const previewEl = document.getElementById("vowels-target-preview");
    const promptEl = document.getElementById("vowels-prompt-text");
    const feedbackEl = document.getElementById("vowels-feedback");
    const choicesEl = document.getElementById("vowels-choices");
    const speakBtn = document.getElementById("vowels-btn-speak");
    const modeBtns = document.querySelectorAll("[data-vowels-mode]");

    let mode = "quiz"; // "quiz" | "explore"
    let stars = 0;
    let target = VOWELS[0];
    let lastLetter = "";
    let currentSpeech = "";
    let currentClip = "ask-vowel-a";
    let locked = false;
    let wrongAttempts = 0;
    let nextTimer = null;

    function renderIcon(v, cls = "vowel-pic") {
      return v.img
        ? `<img src="${v.img}" alt="${v.word}" class="${cls}" draggable="false" />`
        : `<span class="${cls}-emoji" aria-hidden="true">${v.emoji}</span>`;
    }

    function renderExplore() {
      clearTimeout(nextTimer);
      locked = false;
      previewEl.innerHTML = "";
      promptEl.textContent = "Toque nas vogais A, E, I, O, U! 🔤";
      feedbackEl.textContent = "Cada letrinha tem um som e um amigo! 🎵";
      currentSpeech = "Toque nas vogais A, E, I, O, U para brincar!";
      currentClip = "vowels-explore";

      choicesEl.className = "vowels-grid explore-vowels";
      choicesEl.innerHTML = "";

      VOWELS.forEach((v) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-card vowel-card";
        btn.style.background = v.bg;
        btn.innerHTML = `
          <span class="vowel-big-letter" style="color:${v.color}">${v.letter}</span>
          ${renderIcon(v)}
          <span class="choice-label">${v.word}</span>
        `;
        btn.addEventListener("click", () => {
          btn.classList.remove("animal-bounce");
          void btn.offsetWidth;
          btn.classList.add("animal-bounce");
          feedbackEl.textContent = `${v.letter} de ${v.word}! 🌟`;
          audio().countNote(v.note);
          audio().playVoice(`vowel-${v.letter.toLowerCase()}`, v.speech);
          celebrateDanny(dannyEl);
        });
        choicesEl.appendChild(btn);
      });

      audio().playVoice(currentClip, currentSpeech);
    }

    function nextRound() {
      clearTimeout(nextTimer);
      if (mode === "explore") {
        renderExplore();
        return;
      }

      locked = false;
      wrongAttempts = 0;

      const pool = VOWELS.filter((v) => v.letter !== lastLetter);
      target = pool[Math.floor(Math.random() * pool.length)];
      lastLetter = target.letter;

      const others = shuffle(VOWELS.filter((v) => v.letter !== target.letter)).slice(0, 2);
      const options = shuffle([target, ...others]);

      promptEl.textContent = `Ache a letra ${target.letter} de ${target.word}!`;
      feedbackEl.textContent = "Toque na letrinha certa! 👆";
      currentSpeech = `Ache a letra ${target.letter}, de ${target.word}!`;
      currentClip = `ask-vowel-${target.letter.toLowerCase()}`;
      previewEl.innerHTML = `<span class="vowel-preview-badge" style="background:${target.bg};color:${target.color}">${target.letter}</span>`;

      choicesEl.className = "vowels-grid";
      choicesEl.innerHTML = "";

      options.forEach((v) => {
        const isCorrect = v.letter === target.letter;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-card vowel-card";
        btn.style.background = v.bg;
        btn.dataset.correct = isCorrect ? "1" : "0";
        btn.innerHTML = `
          <span class="vowel-big-letter" style="color:${v.color}">${v.letter}</span>
          ${renderIcon(v)}
          <span class="choice-label">${v.word}</span>
        `;
        btn.addEventListener("click", () => handleChoice(btn, v, isCorrect));
        choicesEl.appendChild(btn);
      });

      audio().playVoice(currentClip, currentSpeech);
    }

    function handleChoice(btn, v, isCorrect) {
      if (locked) return;
      const a = audio();
      if (isCorrect) {
        locked = true;
        stars++;
        starsEl.textContent = String(stars);
        btn.classList.add("correct");
        feedbackEl.textContent = `${randomPraise()} ${v.letter} de ${v.word}!`;
        a.success();
        a.playVoice(["praise-1", `vowel-${v.letter.toLowerCase()}`], `Isso aí! ${v.speech}`);
        celebrateDanny(dannyEl);
        spawnConfetti(22);
        nextTimer = setTimeout(nextRound, 2000);
      } else {
        wrongAttempts++;
        btn.classList.remove("wrong");
        void btn.offsetWidth;
        btn.classList.add("wrong");
        feedbackEl.textContent = `Essa é a letra ${v.letter}! Procure a letra ${target.letter}! 😊`;
        a.gentleOops();
        if (wrongAttempts >= 2) {
          const rightBtn = choicesEl.querySelector('[data-correct="1"]');
          if (rightBtn) rightBtn.classList.add("hint-glow");
        }
      }
    }

    bindBubbleReplay(speakBtn, () => {
      audio().pop();
      audio().playVoice(currentClip, currentSpeech);
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.vowelsMode;
        modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
        audio().pop();
        nextRound();
      });
    });

    return {
      enter() {
        nextRound();
      },
      exit() {
        clearTimeout(nextTimer);
        audio().stopSpeech();
      },
    };
  })();

  // ==================== JOGO 11: SOMAS DO DANNY! (4-5 ANOS) ====================
  const MathGame = (() => {
    const FRIENDS = [
      { id: "dino", name: "dinossauros", img: "./assets/characters/dino.svg" },
      { id: "bear", name: "ursos", img: "./assets/characters/urso.svg" },
      { id: "rocket", name: "foguetes", img: "./assets/characters/foguete.svg" },
      { id: "shark", name: "tubarões", img: "./assets/characters/tubarao.svg" },
      { id: "robot", name: "robôs", img: "./assets/characters/robo.svg" },
      { id: "kent", name: "elefantes", img: "./assets/kent-elephant.png" },
      { id: "saber", name: "sabres", img: "./assets/characters/sabre.svg" },
    ];

    const NUM_WORDS = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez"];

    const starsEl = document.getElementById("math-stars");
    const dannyEl = document.getElementById("math-danny");
    const promptEl = document.getElementById("math-prompt-text");
    const feedbackEl = document.getElementById("math-feedback");
    const boardEl = document.getElementById("math-board");
    const optionsEl = document.getElementById("math-options");
    const speakBtn = document.getElementById("math-btn-speak");
    const modeBtns = document.querySelectorAll("[data-math-mode]");

    let mode = "add"; // "add" | "sub"
    let stars = 0;
    let lastKey = "";
    let lastFriendId = "";
    let currentClips = [];
    let currentSpeech = "";
    let countedSoFar = 0;
    let answer = 2;
    let locked = false;
    let wrongAttempts = 0;
    let nextTimer = null;

    function makeFriendTile(friend, crossed = false) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = crossed ? "math-item crossed" : "math-item";
      btn.innerHTML = `<img src="${friend.img}" alt="" aria-hidden="true" draggable="false" />${
        crossed ? '<span class="math-cross" aria-hidden="true">✕</span>' : ""
      }`;
      btn.setAttribute("aria-label", crossed ? "Removido" : friend.name);

      if (!crossed) {
        btn.addEventListener("click", () => {
          if (locked) return;
          if (!btn.classList.contains("counted")) {
            countedSoFar++;
            btn.classList.add("counted");
            const badge = document.createElement("span");
            badge.className = "critter-badge";
            badge.textContent = String(countedSoFar);
            btn.appendChild(badge);
            audio().countNote(Math.min(6, countedSoFar));
            if (countedSoFar <= 10) {
              audio().playVoice(`num-${countedSoFar}`, NUM_WORDS[countedSoFar]);
            }
            if (countedSoFar === answer) {
              feedbackEl.textContent = `Deu ${answer}! Agora toque no número ${answer}! 👇`;
            } else {
              feedbackEl.textContent = `Contando: ${countedSoFar}...`;
            }
          } else {
            audio().pop();
          }
        });
      }
      return btn;
    }

    function nextRound() {
      clearTimeout(nextTimer);
      locked = false;
      countedSoFar = 0;
      wrongAttempts = 0;

      const friendPool = FRIENDS.filter((f) => f.id !== lastFriendId);
      const friend = friendPool[Math.floor(Math.random() * friendPool.length)];
      lastFriendId = friend.id;

      let a = 1;
      let b = 1;
      for (let tries = 0; tries < 12; tries++) {
        if (mode === "add") {
          // Contas simples até 5 (dedinhos de uma mão!)
          a = 1 + Math.floor(Math.random() * 4); // 1..4
          b = 1 + Math.floor(Math.random() * (5 - a)); // garante a + b <= 5
          answer = a + b;
        } else {
          // Subtração simples começando até 5, sobrando 1..4
          a = 2 + Math.floor(Math.random() * 4); // 2..5
          b = 1 + Math.floor(Math.random() * Math.min(2, a - 1)); // tira 1 ou 2
          answer = a - b;
        }
        const key = `${mode}-${a}-${b}`;
        if (key !== lastKey) {
          lastKey = key;
          break;
        }
      }

      const opSymbol = mode === "add" ? "+" : "−";
      const opClip = mode === "add" ? "math-plus" : "math-minus";
      const opWord = mode === "add" ? "mais" : "menos";

      promptEl.textContent = `${a} ${opSymbol} ${b} = ?`;
      feedbackEl.textContent =
        mode === "add"
          ? "Toque nos bichinhos para somar todos juntos! 👆"
          : "Conte só os bichinhos que ficaram! 👆";

      currentClips = [`num-${a}`, opClip, `num-${b}`, "math-equals"];
      currentSpeech = `${NUM_WORDS[a]} ${opWord} ${NUM_WORDS[b]}, quanto dá?`;

      // Render visual math board
      boardEl.innerHTML = "";
      if (mode === "add") {
        const g1 = document.createElement("div");
        g1.className = "math-group";
        for (let i = 0; i < a; i++) g1.appendChild(makeFriendTile(friend, false));

        const opEl = document.createElement("div");
        opEl.className = "math-op-sign";
        opEl.textContent = "+";

        const g2 = document.createElement("div");
        g2.className = "math-group";
        for (let i = 0; i < b; i++) g2.appendChild(makeFriendTile(friend, false));

        boardEl.append(g1, opEl, g2);
      } else {
        const gAll = document.createElement("div");
        gAll.className = "math-group math-group-wide";
        for (let i = 0; i < answer; i++) gAll.appendChild(makeFriendTile(friend, false));
        for (let i = 0; i < b; i++) gAll.appendChild(makeFriendTile(friend, true));
        boardEl.appendChild(gAll);
      }

      // Build 3 unique number choices (1..5) including answer
      const distractors = shuffle([1, 2, 3, 4, 5].filter((n) => n !== answer)).slice(0, 2);
      const choices = shuffle([answer, ...distractors]);

      optionsEl.innerHTML = "";
      choices.forEach((num) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "number-btn math-num-btn";
        btn.dataset.correct = num === answer ? "1" : "0";
        const dotsHtml = Array.from({ length: num }, () => '<span class="number-dot"></span>').join("");
        btn.innerHTML = `
          <span class="number-digit">${num}</span>
          <span class="number-dots math-dots" aria-hidden="true">${dotsHtml}</span>
        `;
        btn.addEventListener("click", () => handleChoice(btn, num === answer));
        optionsEl.appendChild(btn);
      });

      audio().playVoice(currentClips, currentSpeech);
    }

    function handleChoice(btn, isCorrect) {
      if (locked) return;
      const a = audio();
      if (isCorrect) {
        locked = true;
        stars++;
        starsEl.textContent = String(stars);
        btn.classList.add("correct");
        promptEl.textContent = promptEl.textContent.replace("?", String(answer));
        feedbackEl.textContent = `${randomPraise()} A resposta é ${answer}! 🎉`;
        a.success();
        a.playVoice(["praise-1", `num-${answer}`], `Isso aí! ${NUM_WORDS[answer]}!`);
        celebrateDanny(dannyEl);
        spawnConfetti(26);
        nextTimer = setTimeout(nextRound, 2000);
      } else {
        wrongAttempts++;
        btn.classList.remove("wrong");
        void btn.offsetWidth;
        btn.classList.add("wrong");
        feedbackEl.textContent = "Quase! Toque nos bichinhos para contar! 😊";
        a.gentleOops();
        if (wrongAttempts >= 2) {
          const rightBtn = optionsEl.querySelector('[data-correct="1"]');
          if (rightBtn) rightBtn.classList.add("hint-glow");
        }
      }
    }

    bindBubbleReplay(speakBtn, () => {
      audio().pop();
      audio().playVoice(currentClips, currentSpeech);
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.mathMode;
        modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
        audio().pop();
        nextRound();
      });
    });

    return {
      enter() {
        nextRound();
      },
      exit() {
        clearTimeout(nextTimer);
        audio().stopSpeech();
      },
    };
  })();

  // ==================== JOGO 12: LENDO COM O DANNY! (ALFABETIZAÇÃO) ====================
  const ReadingGame = (() => {
    const WORDS = [
      { id: "pato", word: "PATO", emoji: "🦆", syls: [{ text: "PA", clip: "sil-pa" }, { text: "TO", clip: "sil-to" }] },
      { id: "gato", word: "GATO", emoji: "🐱", syls: [{ text: "GA", clip: "sil-ga" }, { text: "TO", clip: "sil-to" }] },
      { id: "bola", word: "BOLA", emoji: "⚽", syls: [{ text: "BO", clip: "sil-bo" }, { text: "LA", clip: "sil-la" }] },
      { id: "casa", word: "CASA", emoji: "🏠", syls: [{ text: "CA", clip: "sil-ca" }, { text: "SA", clip: "sil-za" }] },
      { id: "vaca", word: "VACA", emoji: "🐄", syls: [{ text: "VA", clip: "sil-va" }, { text: "CA", clip: "sil-ca" }] },
      { id: "sapo", word: "SAPO", emoji: "🐸", syls: [{ text: "SA", clip: "sil-sa" }, { text: "PO", clip: "sil-po" }] },
      { id: "dado", word: "DADO", emoji: "🎲", syls: [{ text: "DA", clip: "sil-da" }, { text: "DO", clip: "sil-do" }] },
      { id: "pera", word: "PERA", emoji: "🍐", syls: [{ text: "PE", clip: "sil-pe" }, { text: "RA", clip: "sil-ra" }] },
      { id: "uva", word: "UVA", emoji: "🍇", syls: [{ text: "U", clip: "sil-u" }, { text: "VA", clip: "sil-va" }] },
      { id: "urso", word: "URSO", img: "./assets/characters/urso.svg", syls: [{ text: "UR", clip: "sil-ur" }, { text: "SO", clip: "sil-so" }] },
      { id: "bolo", word: "BOLO", emoji: "🎂", syls: [{ text: "BO", clip: "sil-bo2" }, { text: "LO", clip: "sil-lo" }] },
      { id: "fogo", word: "FOGO", emoji: "🔥", syls: [{ text: "FO", clip: "sil-fo" }, { text: "GO", clip: "sil-go" }] },
      { id: "lua", word: "LUA", emoji: "🌙", syls: [{ text: "LU", clip: "sil-lu" }, { text: "A", clip: "sil-a" }] },
      { id: "robo", word: "ROBÔ", img: "./assets/characters/robo.svg", syls: [{ text: "RO", clip: "sil-ro" }, { text: "BÔ", clip: "sil-bo2" }] },
      { id: "dino", word: "DINO", img: "./assets/characters/dino.svg", syls: [{ text: "DI", clip: "sil-di" }, { text: "NO", clip: "sil-no" }] },
      { id: "lobo", word: "LOBO", emoji: "🐺", syls: [{ text: "LO", clip: "sil-lo" }, { text: "BO", clip: "sil-bo2" }] },
      { id: "foca", word: "FOCA", emoji: "🦭", syls: [{ text: "FO", clip: "sil-fo2" }, { text: "CA", clip: "sil-ca" }] },
      { id: "lata", word: "LATA", emoji: "🥫", syls: [{ text: "LA", clip: "sil-la" }, { text: "TA", clip: "sil-ta" }] },
      { id: "mala", word: "MALA", emoji: "🧳", syls: [{ text: "MA", clip: "sil-ma" }, { text: "LA", clip: "sil-la" }] },
      { id: "cama", word: "CAMA", emoji: "🛏️", syls: [{ text: "CA", clip: "sil-ca" }, { text: "MA", clip: "sil-ma" }] },
      { id: "pipa", word: "PIPA", emoji: "🪁", syls: [{ text: "PI", clip: "sil-pi" }, { text: "PA", clip: "sil-pa" }] },
      { id: "vovo", word: "VOVÓ", emoji: "👵", syls: [{ text: "VO", clip: "sil-vo" }, { text: "VÓ", clip: "sil-vo2" }] },
      { id: "bota", word: "BOTA", emoji: "👢", syls: [{ text: "BO", clip: "sil-bo" }, { text: "TA", clip: "sil-ta" }] },
      { id: "copo", word: "COPO", emoji: "🥤", syls: [{ text: "CO", clip: "sil-co" }, { text: "PO", clip: "sil-po" }] },
    ];

    const starsEl = document.getElementById("reading-stars");
    const dannyEl = document.getElementById("reading-danny");
    const promptEl = document.getElementById("reading-prompt-text");
    const feedbackEl = document.getElementById("reading-feedback");
    const wordBoxEl = document.getElementById("reading-word-box");
    const choicesEl = document.getElementById("reading-choices");
    const speakBtn = document.getElementById("reading-btn-speak");
    const modeBtns = document.querySelectorAll("[data-reading-mode]");

    let mode = "read"; // "read" | "complete"
    let stars = 0;
    let target = WORDS[0];
    let wordQueue = [];
    let lastWordId = "";
    let locked = false;
    let wrongAttempts = 0;
    let nextTimer = null;

    function pickNextWord() {
      if (wordQueue.length === 0) {
        wordQueue = shuffle(WORDS);
        if (wordQueue.length > 1 && wordQueue[0].id === lastWordId) {
          wordQueue.push(wordQueue.shift());
        }
      }
      const next = wordQueue.shift();
      lastWordId = next.id;
      return next;
    }

    function renderArt(item, cls = "read-pic") {
      return item.img
        ? `<img src="${item.img}" alt="${item.word}" class="${cls}" draggable="false" />`
        : `<span class="${cls}-emoji" aria-hidden="true">${item.emoji}</span>`;
    }

    function nextRound() {
      clearTimeout(nextTimer);
      locked = false;
      wrongAttempts = 0;

      target = pickNextWord();

      wordBoxEl.innerHTML = "";
      choicesEl.innerHTML = "";

      if (mode === "read") {
        promptEl.textContent = "Leia a palavra e ache a figura! 📖";
        feedbackEl.textContent = "Toque nos pedacinhos para ouvir cada sílaba! 👆";

        // Interactive syllable tiles
        const sylRow = document.createElement("div");
        sylRow.className = "read-syl-row";
        target.syls.forEach((syl, idx) => {
          const tile = document.createElement("button");
          tile.type = "button";
          tile.className = `read-syl-tile syl-color-${idx}`;
          tile.textContent = syl.text;
          tile.addEventListener("click", () => {
            tile.classList.remove("animal-bounce");
            void tile.offsetWidth;
            tile.classList.add("animal-bounce");
            audio().playVoice(syl.clip, syl.text);
          });
          sylRow.appendChild(tile);
        });
        wordBoxEl.appendChild(sylRow);

        // 3 picture choices (no labels so the child practices reading!)
        const others = shuffle(WORDS.filter((w) => w.id !== target.id)).slice(0, 2);
        const options = shuffle([target, ...others]);

        options.forEach((item) => {
          const isCorrect = item.id === target.id;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-card read-choice-card";
          btn.dataset.correct = isCorrect ? "1" : "0";
          btn.innerHTML = renderArt(item, "read-pic");
          btn.setAttribute("aria-label", item.word);
          btn.addEventListener("click", () => handleReadChoice(btn, isCorrect));
          choicesEl.appendChild(btn);
        });

        audio().playVoice("read-ask-word", "Leia a palavra e toque na figura certa!");
      } else {
        // Mode "complete": show picture + [ ? ] + second syllable; pick the starting syllable!
        promptEl.textContent = `Qual pedacinho começa ${target.word}? 🧩`;
        feedbackEl.textContent = "Toque no pedacinho que falta! 👆";

        const picBtn = document.createElement("button");
        picBtn.type = "button";
        picBtn.className = "read-clue-pic";
        picBtn.innerHTML = renderArt(target, "read-clue-art");
        picBtn.setAttribute("aria-label", `Ouvir ${target.word}`);
        picBtn.addEventListener("click", () => {
          picBtn.classList.remove("animal-bounce");
          void picBtn.offsetWidth;
          picBtn.classList.add("animal-bounce");
          audio().playVoice(`word-${target.id}`, target.word);
        });

        const sylRow = document.createElement("div");
        sylRow.className = "read-syl-row";

        const blankTile = document.createElement("div");
        blankTile.id = "reading-blank-tile";
        blankTile.className = "read-syl-tile syl-blank";
        blankTile.textContent = "?";

        const secondSyl = target.syls[1];
        const secondTile = document.createElement("button");
        secondTile.type = "button";
        secondTile.className = "read-syl-tile syl-color-1";
        secondTile.textContent = secondSyl.text;
        secondTile.addEventListener("click", () => {
          secondTile.classList.remove("animal-bounce");
          void secondTile.offsetWidth;
          secondTile.classList.add("animal-bounce");
          audio().playVoice(secondSyl.clip, secondSyl.text);
        });

        sylRow.append(blankTile, secondTile);
        wordBoxEl.append(picBtn, sylRow);

        // 3 distinct starting syllable choices
        const correctSyl = target.syls[0];
        const otherSyls = shuffle(
          WORDS.map((w) => w.syls[0]).filter((s) => s.text !== correctSyl.text)
        );
        const uniqueOthers = [];
        for (const s of otherSyls) {
          if (!uniqueOthers.some((u) => u.text === s.text)) {
            uniqueOthers.push(s);
          }
          if (uniqueOthers.length >= 2) break;
        }
        const sylOptions = shuffle([correctSyl, ...uniqueOthers]);

        sylOptions.forEach((syl) => {
          const isCorrect = syl.text === correctSyl.text;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-card read-syl-choice";
          btn.dataset.correct = isCorrect ? "1" : "0";
          btn.innerHTML = `<span class="read-choice-text">${syl.text}</span>`;
          btn.addEventListener("click", () => handleCompleteChoice(btn, syl, isCorrect));
          choicesEl.appendChild(btn);
        });

        audio().playVoice(["read-ask-start", `word-${target.id}`], `Qual pedacinho começa ${target.word}?`);
      }
    }

    function handleReadChoice(btn, isCorrect) {
      if (locked) return;
      const a = audio();
      if (isCorrect) {
        locked = true;
        stars++;
        starsEl.textContent = String(stars);
        btn.classList.add("correct");
        feedbackEl.textContent = `${randomPraise()} Você leu: ${target.word}! 🎉`;
        a.success();
        a.playVoice(["praise-1", `word-${target.id}`], `Isso aí! ${target.word}!`);
        celebrateDanny(dannyEl);
        spawnConfetti(26);
        nextTimer = setTimeout(nextRound, 2000);
      } else {
        wrongAttempts++;
        btn.classList.remove("wrong");
        void btn.offsetWidth;
        btn.classList.add("wrong");
        feedbackEl.textContent = "Quase! Toque nas sílabas lá em cima para ler! 📖";
        a.gentleOops();
        if (wrongAttempts >= 2) {
          const rightBtn = choicesEl.querySelector('[data-correct="1"]');
          if (rightBtn) rightBtn.classList.add("hint-glow");
        }
      }
    }

    function handleCompleteChoice(btn, syl, isCorrect) {
      if (locked) return;
      const a = audio();
      if (isCorrect) {
        locked = true;
        stars++;
        starsEl.textContent = String(stars);
        btn.classList.add("correct");
        const blank = document.getElementById("reading-blank-tile");
        if (blank) {
          blank.textContent = syl.text;
          blank.classList.remove("syl-blank");
          blank.classList.add("syl-color-0", "animal-bounce");
        }
        feedbackEl.textContent = `${randomPraise()} ${target.syls[0].text}-${target.syls[1].text} = ${target.word}! 🎉`;
        a.success();
        a.playVoice(["praise-1", `word-${target.id}`], `Isso aí! ${target.word}!`);
        celebrateDanny(dannyEl);
        spawnConfetti(26);
        nextTimer = setTimeout(nextRound, 2050);
      } else {
        wrongAttempts++;
        btn.classList.remove("wrong");
        void btn.offsetWidth;
        btn.classList.add("wrong");
        feedbackEl.textContent = `Esse faz "${syl.text}"! Tenta outro pedacinho! 😊`;
        a.playVoice(syl.clip, syl.text);
        if (wrongAttempts >= 2) {
          const rightBtn = choicesEl.querySelector('[data-correct="1"]');
          if (rightBtn) rightBtn.classList.add("hint-glow");
        }
      }
    }

    bindBubbleReplay(speakBtn, () => {
      audio().pop();
      audio().playVoice(`word-${target.id}`, target.word);
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.readingMode;
        modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
        audio().pop();
        nextRound();
      });
    });

    return {
      enter() {
        nextRound();
      },
      exit() {
        clearTimeout(nextTimer);
        audio().stopSpeech();
      },
    };
  })();

  window.DannyEduGames = {
    animals: AnimalsGame,
    sizes: SizesGame,
    shadows: ShadowsGame,
    vowels: VowelsGame,
    math: MathGame,
    reading: ReadingGame,
  };
})();
