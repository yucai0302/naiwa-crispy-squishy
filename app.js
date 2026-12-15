(() => {
  const FLAVORS = {
    caramel: {
      name: "焦糖脆壳",
      crumbs: ["#fbbf24", "#f59e0b", "#d97706", "#fef08a", "#fffbeb"],
      words: ["咔嚓!", "酥脆~", "嘎吱!", "脆崩!"]
    },
    mint: {
      name: "薄荷冰壳",
      crumbs: ["#6ee7b7", "#34d399", "#10b981", "#d1fae5", "#ffffff"],
      words: ["咔嚓!", "冰脆!", "碎冰~", "清脆!"]
    },
    berry: {
      name: "草莓糖霜",
      crumbs: ["#fda4af", "#fb7185", "#f43f5e", "#ffe4e6", "#ffffff"],
      words: ["咔嚓!", "糖壳脆!", "甜脆~", "噗叽!"]
    },
    choco: {
      name: "黑巧脆皮",
      crumbs: ["#b45309", "#92400e", "#78350f", "#d6a374", "#451a03"],
      words: ["咔嚓!", "脆巧!", "嘎嘣!", "酥香~"]
    }
  };

  const BARE_WORDS = ["Duang~", "Q弹!", "揉揉~", "软乎乎!", "咕叽~"];

  // Sprite sheet config from 奶娃hub (data/pet.json)
  const SPRITE_META = {
    frameW: 192,
    frameH: 208,
    anims: {
      idle: { row: 0, durations: [280, 110, 110, 140, 140, 320] },
      cheer: { row: 4, durations: [120, 120, 120, 120, 240] },
      fear: { row: 9, durations: [90, 90, 90, 90, 90, 90, 90, 110] }
    }
  };

  // DOM refs
  const stageCard = document.getElementById("stageCard");
  const toyPad = document.getElementById("toyPad");
  const toyRig = document.getElementById("toyRig");
  const toyBody = document.getElementById("toyBody");
  const toyImg = document.getElementById("toyImg");
  const toySprite = document.getElementById("toySprite");
  const toyShadow = document.getElementById("toyShadow");
  const crispySheen = document.getElementById("crispySheen");
  const crackSvg = document.getElementById("crackSvg");
  const pressDent = document.getElementById("pressDent");
  const fxCanvas = document.getElementById("fxCanvas");
  const fxCtx = fxCanvas.getContext("2d");
  const spriteCtx = toySprite.getContext("2d");

  const squishCountEl = document.getElementById("squishCount");
  const comboBadge = document.getElementById("comboBadge");
  const comboNumEl = document.getElementById("comboNum");
  const speechBubble = document.getElementById("speechBubble");
  const shellLabel = document.getElementById("shellLabel");
  const shellPct = document.getElementById("shellPct");
  const shellFill = document.getElementById("shellFill");
  const reglazeBtn = document.getElementById("reglazeBtn");

  const toggleSfxBtn = document.getElementById("toggleSfx");
  const toggleVoiceBtn = document.getElementById("toggleVoice");
  const skinGroup = document.getElementById("skinGroup");
  const flavorGroup = document.getElementById("flavorGroup");
  const feelGroup = document.getElementById("feelGroup");

  const audio = new window.NaiwaAudioEngine();

  // App state
  const state = {
    skin: "classic",
    flavor: "caramel",
    feel: "bouncy", // "bouncy" | "slow"
    shell: 100, // 0..100
    squishCount: Number(localStorage.getItem("naiwa_squish_count") || 0),
    combo: 0,
    comboTimer: null,
    speechTimer: null,
    isDown: false,
    pointerId: null,
    lastKneadPos: null,
    kneadDist: 0,
    cracks: [],
    // Spring-damper physics state
    sx: 1,
    sy: 1,
    tx: 0,
    ty: 0,
    rot: 0,
    skew: 0,
    vx: 0,
    vy: 0,
    vtx: 0,
    vty: 0,
    vrot: 0,
    vskew: 0,
    targetSx: 1,
    targetSy: 1,
    targetTx: 0,
    targetTy: 0,
    targetRot: 0,
    targetSkew: 0,
    // Sprite animation
    spriteImg: null,
    spriteReady: false,
    spriteAnim: "idle",
    spriteFrame: 0,
    spriteElapsed: 0,
    cheerUntil: 0
  };

  // Particle system (crumbs + floating words)
  const particles = [];
  const floatTexts = [];

  // Preload sprite sheet
  const sheetImg = new Image();
  sheetImg.src = "assets/img/naifrog-sheet.webp";
  sheetImg.onload = () => {
    state.spriteImg = sheetImg;
    state.spriteReady = true;
  };

  squishCountEl.textContent = String(state.squishCount);

  function resizeCanvas() {
    const rect = stageCard.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = Math.floor(rect.width * dpr);
    fxCanvas.height = Math.floor(rect.height * dpr);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  // ---- Shell & Cracks ----
  function updateShellUI() {
    const pct = Math.max(0, Math.round(state.shell));
    const flavorInfo = FLAVORS[state.flavor];
    shellLabel.textContent = pct > 0 ? `${flavorInfo.name}完整度` : "脆壳已碎光 · 裸奔Q弹中";
    shellPct.textContent = `${pct}%`;
    shellFill.style.width = `${pct}%`;

    if (pct <= 0) {
      crispySheen.classList.add("shattered");
      reglazeBtn.classList.add("pulse");
    } else {
      crispySheen.classList.remove("shattered");
      crispySheen.style.opacity = String(0.35 + (pct / 100) * 0.6);
      reglazeBtn.classList.remove("pulse");
    }
  }

  function addCrackAt(normX, normY) {
    if (state.cracks.length >= 16) return;
    const cx = 65 + Math.max(0, Math.min(1, normX)) * 170;
    const cy = 60 + Math.max(0, Math.min(1, normY)) * 200;
    const branches = 2 + Math.floor(Math.random() * 3);

    const frag = document.createDocumentFragment();
    for (let b = 0; b < branches; b++) {
      let x = cx;
      let y = cy;
      let angle = Math.random() * Math.PI * 2;
      let d = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
      const segs = 2 + Math.floor(Math.random() * 3);
      for (let s = 0; s < segs; s++) {
        angle += (Math.random() - 0.5) * 0.95;
        const len = 14 + Math.random() * 22;
        x += Math.cos(angle) * len;
        y += Math.sin(angle) * len;
        d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
      }

      const hi = document.createElementNS("http://www.w3.org/2000/svg", "path");
      hi.setAttribute("d", d);
      hi.setAttribute("class", "crack-highlight");
      hi.setAttribute("transform", "translate(1.2, 1.2)");

      const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
      line.setAttribute("d", d);
      line.setAttribute("class", "crack-line");

      frag.appendChild(hi);
      frag.appendChild(line);
    }

    crackSvg.appendChild(frag);
    state.cracks.push(1);
  }

  function clearCracks() {
    crackSvg.innerHTML = "";
    state.cracks = [];
  }

  function reglazeShell() {
    state.shell = 100;
    clearCracks();
    crispySheen.classList.remove("shattered", "reglazing");
    void crispySheen.offsetWidth;
    crispySheen.classList.add("reglazing");
    updateShellUI();
    audio.playReglaze();

    const rect = stageCard.getBoundingClientRect();
    spawnSparkles(rect.width * 0.5, rect.height * 0.48, 16);
    spawnFloatText(rect.width * 0.5, rect.height * 0.34, "✨ 裹满脆皮!");

    // Cute hop
    state.vy = -1.8;
    state.vx = 1.6;
  }

  // ---- Particles & Floating Text ----
  function spawnCrumbs(x, y, count = 10, big = false) {
    const palette = FLAVORS[state.flavor].crumbs;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (big ? 3.2 : 1.8) + Math.random() * (big ? 6.4 : 4.2);
      particles.push({
        type: "crumb",
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (big ? 3.8 : 2.2),
        size: (big ? 5 : 3.5) + Math.random() * (big ? 7 : 5),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.35,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 1,
        decay: 0.018 + Math.random() * 0.018
      });
    }
  }

  function spawnSparkles(x, y, count = 12) {
    const palette = FLAVORS[state.flavor].crumbs;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const speed = 1.8 + Math.random() * 3.5;
      particles.push({
        type: "spark",
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: 4 + Math.random() * 5,
        rot: 0,
        vrot: 0.12,
        color: palette[i % palette.length],
        life: 1,
        decay: 0.025 + Math.random() * 0.015
      });
    }
  }

  function spawnFloatText(x, y, text) {
    floatTexts.push({
      x: x + (Math.random() - 0.5) * 44,
      y: y - 10 + (Math.random() - 0.5) * 16,
      vy: -1.45 - Math.random() * 0.5,
      text,
      life: 1,
      scale: 0.85 + Math.random() * 0.28
    });
  }

  function showSpeech(text, durationMs = 1500) {
    if (!text) return;
    speechBubble.textContent = text;
    speechBubble.classList.add("show");
    clearTimeout(state.speechTimer);
    state.speechTimer = setTimeout(() => {
      speechBubble.classList.remove("show");
    }, durationMs);
  }

  function bumpCombo() {
    state.combo += 1;
    state.squishCount += 1;
    squishCountEl.textContent = String(state.squishCount);
    localStorage.setItem("naiwa_squish_count", String(state.squishCount));

    if (state.combo >= 2) {
      comboNumEl.textContent = String(state.combo);
      comboBadge.classList.add("show", "pop");
      setTimeout(() => comboBadge.classList.remove("pop"), 130);
    }

    clearTimeout(state.comboTimer);
    state.comboTimer = setTimeout(() => {
      state.combo = 0;
      comboBadge.classList.remove("show");
    }, 1500);
  }

  // ---- Squish & Knead Logic ----
  function getLocalCoords(clientX, clientY) {
    const stageRect = stageCard.getBoundingClientRect();
    const bodyRect = toyBody.getBoundingClientRect();
    const fxX = clientX - stageRect.left;
    const fxY = clientY - stageRect.top;
    const normX = Math.max(0, Math.min(1, (clientX - bodyRect.left) / bodyRect.width));
    const normY = Math.max(0, Math.min(1, (clientY - bodyRect.top) / bodyRect.height));
    return { fxX, fxY, normX, normY, bodyRect };
  }

  function applySquishPose(normX, normY, depth = 1) {
    const dx = (normX - 0.5) * 2; // -1..1
    const dy = (normY - 0.5) * 2; // -1..1

    state.targetSx = 1 + 0.28 * depth;
    state.targetSy = 1 - 0.29 * depth;
    state.targetTy = 18 * depth;
    state.targetTx = dx * 12 * depth;
    state.targetRot = dx * 8 * depth;
    state.targetSkew = -dx * 9 * depth;

    pressDent.style.left = `${normX * 100}%`;
    pressDent.style.top = `${normY * 100}%`;
    pressDent.classList.add("active");
  }

  function damageShell(amount, fxX, fxY, normX, normY) {
    if (state.shell <= 0) return false;
    const prev = state.shell;
    state.shell = Math.max(0, state.shell - amount);
    addCrackAt(normX, normY);
    updateShellUI();

    if (prev > 0 && state.shell <= 0) {
      // Mega shatter + Naiwa's iconic classic laugh!
      clearCracks();
      audio.playShatter(state.flavor);
      spawnCrumbs(fxX, fxY, 34, true);
      spawnFloatText(fxX, fxY - 26, "💥 脆壳全碎啦!");
      state.cheerUntil = performance.now() + 2800;
      const line = audio.playClassicLaugh();
      if (line) showSpeech(line, 2800);
      return true;
    }
    return false;
  }

  function onPressStart(clientX, clientY) {
    const { fxX, fxY, normX, normY } = getLocalCoords(clientX, clientY);
    state.isDown = true;
    state.lastKneadPos = { x: clientX, y: clientY };
    state.kneadDist = 0;
    toyPad.classList.add("squishing");

    applySquishPose(normX, normY, 1.0);
    bumpCombo();

    const shellBefore = state.shell / 100;
    audio.playPress({ intensity: 0.9, shellRatio: shellBefore, flavor: state.flavor });

    const shattered = damageShell(12 + Math.random() * 7, fxX, fxY, normX, normY);

    if (!shattered) {
      if (shellBefore > 0.02) {
        spawnCrumbs(fxX, fxY, 9 + Math.floor(Math.random() * 6), false);
        const words = FLAVORS[state.flavor].words;
        spawnFloatText(fxX, fxY, words[Math.floor(Math.random() * words.length)]);
      } else {
        spawnSparkles(fxX, fxY, 5);
        spawnFloatText(fxX, fxY, BARE_WORDS[Math.floor(Math.random() * BARE_WORDS.length)]);
      }

      // Trigger real 奶娃hub voice line occasionally or on combo milestones
      if (state.combo % 5 === 0 || Math.random() < 0.24) {
        const line = audio.playVoice(false);
        if (line) showSpeech(line);
      }
    }
  }

  function onPressMove(clientX, clientY) {
    if (!state.isDown) return;
    const { fxX, fxY, normX, normY } = getLocalCoords(clientX, clientY);
    applySquishPose(normX, normY, 1.06);

    if (state.lastKneadPos) {
      const dist = Math.hypot(clientX - state.lastKneadPos.x, clientY - state.lastKneadPos.y);
      state.kneadDist += dist;
      state.lastKneadPos = { x: clientX, y: clientY };

      if (state.kneadDist >= 26) {
        state.kneadDist = 0;
        const shellRatio = state.shell / 100;
        audio.playKneadTick(shellRatio, state.flavor);

        if (shellRatio > 0.02) {
          spawnCrumbs(fxX, fxY, 4, false);
          damageShell(4.5, fxX, fxY, normX, normY);
        }
      }
    }
  }

  function onPressEnd() {
    if (!state.isDown) return;
    state.isDown = false;
    state.pointerId = null;
    state.lastKneadPos = null;
    toyPad.classList.remove("squishing");
    pressDent.classList.remove("active");

    state.targetSx = 1;
    state.targetSy = 1;
    state.targetTx = 0;
    state.targetTy = 0;
    state.targetRot = 0;
    state.targetSkew = 0;

    // Add elastic overshoot velocity in bouncy mode
    if (state.feel === "bouncy") {
      state.vx -= 2.2;
      state.vy += 2.6;
    }

    audio.playRebound(state.feel === "slow");
  }

  // Pointer Events
  toyPad.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    state.pointerId = e.pointerId;
    if (toyPad.setPointerCapture) {
      try {
        toyPad.setPointerCapture(e.pointerId);
      } catch (_) {}
    }
    onPressStart(e.clientX, e.clientY);
  });

  toyPad.addEventListener("pointermove", (e) => {
    if (state.isDown && (state.pointerId === null || e.pointerId === state.pointerId)) {
      onPressMove(e.clientX, e.clientY);
    }
  });

  window.addEventListener("pointerup", (e) => {
    if (state.isDown && (state.pointerId === null || e.pointerId === state.pointerId)) {
      onPressEnd();
    }
  });

  window.addEventListener("pointercancel", () => {
    if (state.isDown) onPressEnd();
  });

  // Keyboard support (Space to squish, R to reglaze)
  let spaceHeld = false;
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" && !spaceHeld) {
      e.preventDefault();
      spaceHeld = true;
      const rect = toyBody.getBoundingClientRect();
      onPressStart(
        rect.left + rect.width * (0.35 + Math.random() * 0.3),
        rect.top + rect.height * (0.4 + Math.random() * 0.25)
      );
    } else if (e.key === "r" || e.key === "R") {
      reglazeShell();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space" && spaceHeld) {
      spaceHeld = false;
      onPressEnd();
    }
  });

  // ---- Controls ----
  toggleSfxBtn.addEventListener("click", () => {
    audio.sfxEnabled = !audio.sfxEnabled;
    toggleSfxBtn.classList.toggle("active", audio.sfxEnabled);
    toggleSfxBtn.setAttribute("aria-pressed", String(audio.sfxEnabled));
    toggleSfxBtn.querySelector(".pill-icon").textContent = audio.sfxEnabled ? "🔊" : "🔇";
  });

  toggleVoiceBtn.addEventListener("click", () => {
    audio.voiceEnabled = !audio.voiceEnabled;
    toggleVoiceBtn.classList.toggle("active", audio.voiceEnabled);
    toggleVoiceBtn.setAttribute("aria-pressed", String(audio.voiceEnabled));
    toggleVoiceBtn.querySelector(".pill-icon").textContent = audio.voiceEnabled ? "🗣️" : "🤐";
    if (audio.voiceEnabled) {
      const line = audio.playVoice(false);
      if (line) showSpeech(line);
    }
  });

  reglazeBtn.addEventListener("click", reglazeShell);

  skinGroup.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-skin]");
    if (!btn) return;
    const skin = btn.dataset.skin;
    state.skin = skin;
    skinGroup.querySelectorAll(".choice-pill").forEach((el) => {
      el.classList.toggle("active", el === btn);
    });

    if (skin === "animated") {
      toyImg.classList.add("hidden");
      toySprite.classList.remove("hidden");
    } else {
      toySprite.classList.add("hidden");
      toyImg.classList.remove("hidden");
      toyImg.src = skin === "naidan" ? "assets/img/naidan.png" : "assets/img/naiwa.png";
    }

    // Little bounce on switch
    state.vy = 1.6;
    state.vx = -1.2;
  });

  flavorGroup.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-flavor]");
    if (!btn) return;
    const flavor = btn.dataset.flavor;
    state.flavor = flavor;
    document.body.dataset.flavor = flavor;
    flavorGroup.querySelectorAll(".flavor-pill").forEach((el) => {
      el.classList.toggle("active", el === btn);
    });
    reglazeShell();
  });

  feelGroup.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-feel]");
    if (!btn) return;
    state.feel = btn.dataset.feel;
    feelGroup.querySelectorAll(".feel-pill").forEach((el) => {
      el.classList.toggle("active", el === btn);
    });
  });

  // ---- Main Animation Loop ----
  let lastTime = performance.now();

  function stepSpring(val, vel, target, stiffness, damping, dt) {
    const force = (target - val) * stiffness;
    vel = (vel + force * dt) * Math.exp(-damping * dt);
    val += vel * dt;
    return [val, vel];
  }

  function renderSprite(now, dtMs) {
    if (state.skin !== "animated" || !state.spriteReady) return;

    let desiredAnim = "idle";
    if (state.isDown) {
      desiredAnim = "fear";
    } else if (now < state.cheerUntil) {
      desiredAnim = "cheer";
    }

    if (desiredAnim !== state.spriteAnim) {
      state.spriteAnim = desiredAnim;
      state.spriteFrame = 0;
      state.spriteElapsed = 0;
    }

    const anim = SPRITE_META.anims[state.spriteAnim];
    state.spriteElapsed += dtMs;
    const frameDur = anim.durations[state.spriteFrame] || 140;
    if (state.spriteElapsed >= frameDur) {
      state.spriteElapsed -= frameDur;
      state.spriteFrame = (state.spriteFrame + 1) % anim.durations.length;
    }

    const sx = state.spriteFrame * SPRITE_META.frameW;
    const sy = anim.row * SPRITE_META.frameH;

    spriteCtx.clearRect(0, 0, toySprite.width, toySprite.height);
    spriteCtx.drawImage(
      state.spriteImg,
      sx,
      sy,
      SPRITE_META.frameW,
      SPRITE_META.frameH,
      0,
      0,
      toySprite.width,
      toySprite.height
    );
  }

  function renderFx() {
    const rect = stageCard.getBoundingClientRect();
    fxCtx.clearRect(0, 0, rect.width, rect.height);

    // Draw crumbs & sparkles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.type === "crumb" ? 0.26 : 0.05;
      p.vx *= 0.985;
      p.rot += p.vrot;
      p.life -= p.decay;

      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      fxCtx.save();
      fxCtx.globalAlpha = Math.max(0, p.life);
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      fxCtx.fillStyle = p.color;

      if (p.type === "crumb") {
        // Irregular crispy shard polygon
        const s = p.size;
        fxCtx.beginPath();
        fxCtx.moveTo(-s * 0.5, -s * 0.35);
        fxCtx.lineTo(s * 0.55, -s * 0.2);
        fxCtx.lineTo(s * 0.35, s * 0.5);
        fxCtx.lineTo(-s * 0.4, s * 0.3);
        fxCtx.closePath();
        fxCtx.fill();
      } else {
        // 4-point sparkle
        const s = p.size;
        fxCtx.beginPath();
        fxCtx.moveTo(0, -s);
        fxCtx.quadraticCurveTo(0, 0, s, 0);
        fxCtx.quadraticCurveTo(0, 0, 0, s);
        fxCtx.quadraticCurveTo(0, 0, -s, 0);
        fxCtx.quadraticCurveTo(0, 0, 0, -s);
        fxCtx.fill();
      }
      fxCtx.restore();
    }

    // Draw floating onomatopoeia words
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.y += ft.vy;
      ft.vy *= 0.96;
      ft.life -= 0.024;
      if (ft.life <= 0) {
        floatTexts.splice(i, 1);
        continue;
      }

      fxCtx.save();
      fxCtx.globalAlpha = Math.min(1, ft.life * 1.4);
      fxCtx.font = `900 ${Math.round(20 * ft.scale)}px "Noto Sans SC", "Fredoka", sans-serif`;
      fxCtx.textAlign = "center";
      fxCtx.lineWidth = 5;
      fxCtx.strokeStyle = "rgba(255, 255, 255, 0.95)";
      fxCtx.strokeText(ft.text, ft.x, ft.y);
      fxCtx.fillStyle = "#3c2a1e";
      fxCtx.fillText(ft.text, ft.x, ft.y);
      fxCtx.restore();
    }
  }

  function tick(now) {
    const dtMs = Math.min(40, now - lastTime);
    const dt = dtMs / 1000;
    lastTime = now;

    // Physics parameters differ between pressing vs rebounding (bouncy vs slow-rebound)
    let stiffness = 240;
    let damping = 14;
    if (!state.isDown && state.feel === "slow") {
      stiffness = 28;
      damping = 8.5;
    } else if (!state.isDown && state.feel === "bouncy") {
      stiffness = 310;
      damping = 10.5;
    }

    [state.sx, state.vx] = stepSpring(state.sx, state.vx, state.targetSx, stiffness, damping, dt);
    [state.sy, state.vy] = stepSpring(state.sy, state.vy, state.targetSy, stiffness, damping, dt);
    [state.tx, state.vtx] = stepSpring(state.tx, state.vtx, state.targetTx, stiffness, damping, dt);
    [state.ty, state.vty] = stepSpring(state.ty, state.vty, state.targetTy, stiffness, damping, dt);
    [state.rot, state.vrot] = stepSpring(state.rot, state.vrot, state.targetRot, stiffness, damping, dt);
    [state.skew, state.vskew] = stepSpring(state.skew, state.vskew, state.targetSkew, stiffness, damping, dt);

    // Subtle idle breathing when not pressed
    const breath = state.isDown ? 0 : Math.sin(now * 0.0032) * 0.015;
    const finalSx = state.sx - breath * 0.7;
    const finalSy = state.sy + breath;

    toyRig.style.transform =
      `translate3d(${state.tx.toFixed(2)}px, ${state.ty.toFixed(2)}px, 0) ` +
      `rotate(${state.rot.toFixed(2)}deg) ` +
      `skewX(${state.skew.toFixed(2)}deg) ` +
      `scale(${finalSx.toFixed(4)}, ${finalSy.toFixed(4)})`;

    // Shadow reacts to squish
    const shadowScaleX = Math.max(0.8, finalSx * 1.05);
    const shadowOpacity = Math.min(1, 0.72 + (1 - finalSy) * 1.1);
    toyShadow.style.transform = `translateX(${(state.tx * 0.5).toFixed(1)}px) scale(${shadowScaleX.toFixed(3)}, 1)`;
    toyShadow.style.opacity = shadowOpacity.toFixed(3);

    renderSprite(now, dtMs);
    renderFx();

    requestAnimationFrame(tick);
  }

  updateShellUI();
  requestAnimationFrame(tick);
})();
