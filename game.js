(() => {
  "use strict";

  const canvas = document.getElementById("runnerCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d", { alpha: false });
  const intro = document.getElementById("runnerIntro");
  const playPanel = document.getElementById("runnerPlay");
  const finale = document.getElementById("runnerFinale");
  const pausePanel = document.getElementById("runnerPause");
  const overPanel = document.getElementById("runnerOver");
  const startButton = document.getElementById("runnerStart");
  const resumeButton = document.getElementById("runnerResume");
  const tryAgainButton = document.getElementById("runnerTryAgain");
  const replayButton = document.getElementById("runnerReplay");
  const jumpButton = document.getElementById("runnerJump");
  const slideButton = document.getElementById("runnerSlide");
  const pauseButton = document.getElementById("runnerPauseButton");
  const scoreNode = document.getElementById("runnerScore");
  const livesNode = document.getElementById("runnerLives");
  const stageNode = document.getElementById("runnerStage");
  const progressNode = document.getElementById("runnerProgress");
  const progressBar = document.querySelector(".runner-progress");
  const liveNode = document.getElementById("runnerLive");

  const WIDTH = 960;
  const HEIGHT = 540;
  const GROUND = 432;
  const PLAYER_X = 132;
  const FINISH_DISTANCE = 14500;
  const number = new Intl.NumberFormat("fa-IR", { useGrouping: false });
  const samImage = new Image();
  const melikaImage = new Image();
  samImage.src = "assets/sam-runner.png";
  melikaImage.src = "assets/melika-finish.png";

  const stages = [
    "مرحلهٔ ۱ · شروع مسیر",
    "مرحلهٔ ۲ · موانع",
    "مرحلهٔ ۳ · مسیر دشوار",
    "مرحلهٔ ۴ · نزدیک مِلیکا"
  ];
  const state = {
    active: false,
    paused: false,
    ended: false,
    distance: 0,
    speed: 250,
    hearts: 0,
    lives: 5,
    jumpHeight: 0,
    jumpVelocity: 0,
    sliding: false,
    invulnerable: 0,
    animation: 0,
    nextObstacle: 950,
    nextHeart: 420,
    obstacles: [],
    pickups: [],
    particles: [],
    lastTime: 0,
    raf: 0
  };

  function resizeCanvas() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(box.width * ratio);
    canvas.height = Math.round(box.height * ratio);
    ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
    render();
  }
  window.addEventListener("resize", resizeCanvas, { passive: true });
  if ("ResizeObserver" in window) new ResizeObserver(resizeCanvas).observe(canvas);

  function setHud() {
    scoreNode.textContent = number.format(state.hearts);
    livesNode.textContent = "♥ ".repeat(state.lives) + "♡ ".repeat(5 - state.lives);
    livesNode.setAttribute("aria-label", number.format(state.lives) + " جان باقی مانده");
    const progress = Math.min(100, Math.floor(state.distance / FINISH_DISTANCE * 100));
    progressNode.style.width = progress + "%";
    progressBar.setAttribute("aria-valuenow", String(progress));
    const stageIndex = Math.min(3, Math.floor(state.distance / FINISH_DISTANCE * 4));
    stageNode.textContent = stages[stageIndex];
  }

  function resetGame() {
    state.active = true;
    state.paused = false;
    state.ended = false;
    state.distance = 0;
    state.speed = 250;
    state.hearts = 0;
    state.lives = 5;
    state.jumpHeight = 0;
    state.jumpVelocity = 0;
    state.sliding = false;
    state.invulnerable = 0;
    state.animation = 0;
    state.nextObstacle = 950;
    state.nextHeart = 420;
    state.obstacles = [];
    state.pickups = [];
    state.particles = [];
    state.lastTime = 0;
    cancelAnimationFrame(state.raf);
    intro.hidden = true;
    finale.hidden = true;
    playPanel.hidden = false;
    pausePanel.hidden = true;
    overPanel.hidden = true;
    liveNode.textContent = "با پرش از موانع بگذر و قلب‌ها را جمع کن.";
    resizeCanvas();
    canvas.focus({ preventScroll: true });
    state.raf = requestAnimationFrame(tick);
  }

  function pauseGame() {
    if (!state.active || state.paused) return;
    state.paused = true;
    cancelAnimationFrame(state.raf);
    pausePanel.hidden = false;
    render();
    resumeButton.focus({ preventScroll: true });
  }

  function resumeGame() {
    if (!state.active || !state.paused) return;
    state.paused = false;
    state.lastTime = 0;
    pausePanel.hidden = true;
    state.raf = requestAnimationFrame(tick);
  }

  function endGame(won) {
    state.active = false;
    state.paused = false;
    state.ended = true;
    cancelAnimationFrame(state.raf);
    pausePanel.hidden = true;
    if (won) {
      playPanel.hidden = true;
      finale.hidden = false;
      finale.scrollIntoView({ behavior: "smooth", block: "center" });
      liveNode.textContent = "سام به ملیکا رسید. تولدت مبارک!";
    } else {
      overPanel.hidden = false;
      liveNode.textContent = "سه جانت تمام شد. می‌توانی دوباره تلاش کنی.";
      tryAgainButton.focus({ preventScroll: true });
    }
  }

  function jump() {
    if (!state.active || state.paused || state.jumpHeight > 0) return;
    state.jumpVelocity = 680;
    state.sliding = false;
  }

  function addParticles(x, y, color, amount) {
    const count = matchMedia("(prefers-reduced-motion: reduce)").matches ? Math.min(4, amount) : amount;
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const force = 35 + Math.random() * 115;
      state.particles.push({ x, y, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force - 25, life: .5 + Math.random() * .45, max: .95, color });
    }
  }

  function loseLife(obstacle) {
    if (obstacle.hit) return;
    obstacle.hit = true;
    if (state.invulnerable > 0) return;
    state.lives = Math.max(0, state.lives - 1);
    state.invulnerable = 1.15;
    addParticles(PLAYER_X + 36, GROUND - 65 - state.jumpHeight, "#c9878e", 9);
    setHud();
    liveNode.textContent = "یک مانع از مسیرت کم کرد؛ حواست به قدم بعدی باشه.";
    if (state.lives === 0) endGame(false);
  }

  function spawnObstacle() {
    const progress = state.distance / FINISH_DISTANCE;
    if (progress > .83) return;
    const roll = Math.random();
    let type = "box";
    if (roll > .76) type = "cloud";
    else if (roll > .48) type = "thorn";
    else if (roll > .25) type = "gap";
    const obstacle = { type, x: WIDTH + 40, hit: false };
    if (type === "box") Object.assign(obstacle, { width: 42, height: 48 });
    if (type === "thorn") Object.assign(obstacle, { width: 55, height: 54 });
    if (type === "gap") Object.assign(obstacle, { width: 82 + Math.random() * 22, height: 0 });
    if (type === "cloud") Object.assign(obstacle, { width: 62, height: 42, bob: Math.random() * 7 });
    state.obstacles.push(obstacle);
  }

  function spawnHeart() {
    const y = GROUND - 90 - Math.random() * 98;
    state.pickups.push({ x: WIDTH + 35, y, baseY: y, fall: 8 + Math.random() * 10, phase: Math.random() * 6, taken: false });
  }

  function tick(now) {
    if (!state.active || state.paused) return;
    if (!state.lastTime) state.lastTime = now;
    const dt = Math.min(.04, Math.max(0, (now - state.lastTime) / 1000));
    state.lastTime = now;
    update(dt);
    render();
    if (state.active && !state.paused) state.raf = requestAnimationFrame(tick);
  }

  function update(dt) {
    if (!state.active) return;
    const progress = state.distance / FINISH_DISTANCE;
    state.speed = 250 + Math.min(progress, .86) * 155;
    state.distance += state.speed * dt;
    state.animation += dt;
    state.invulnerable = Math.max(0, state.invulnerable - dt);

    if (state.jumpHeight > 0 || state.jumpVelocity > 0) {
      state.jumpVelocity -= 1660 * dt;
      state.jumpHeight += state.jumpVelocity * dt;
      if (state.jumpHeight <= 0) {
        state.jumpHeight = 0;
        state.jumpVelocity = 0;
      }
    }

    const currentProgress = state.distance / FINISH_DISTANCE;
    if (state.distance >= state.nextObstacle) {
      spawnObstacle();
      const interval = Math.max(670, 1000 - currentProgress * 210) + Math.random() * 430;
      state.nextObstacle += interval;
    }
    if (state.distance >= state.nextHeart) {
      spawnHeart();
      state.nextHeart += 470 + Math.random() * 260;
    }

    state.obstacles.forEach((obstacle) => { obstacle.x -= state.speed * dt; });
    state.pickups.forEach((heart) => {
      heart.x -= state.speed * dt;
      heart.phase += dt * 2;
      heart.y = Math.min(GROUND - 54, heart.baseY + Math.sin(heart.phase) * 17 + heart.fall * Math.min(1.2, state.animation * .04));
    });

    const playerLeft = PLAYER_X + 15;
    const playerRight = PLAYER_X + 62;
    const playerTop = GROUND - state.jumpHeight - (state.sliding ? 57 : 114);
    const playerBottom = GROUND - state.jumpHeight - 4;
    state.obstacles.forEach((obstacle) => {
      if (obstacle.hit || obstacle.x > playerRight || obstacle.x + obstacle.width < playerLeft) return;
      if (obstacle.type === "gap") {
        if (state.jumpHeight < 38) loseLife(obstacle);
        return;
      }
      let obstacleTop;
      let obstacleBottom;
      if (obstacle.type === "cloud") {
        obstacleTop = GROUND - 150 + Math.sin(state.animation * 3 + obstacle.bob) * 9;
        obstacleBottom = obstacleTop + obstacle.height;
      } else {
        obstacleTop = GROUND - obstacle.height;
        obstacleBottom = GROUND;
      }
      if (playerBottom > obstacleTop + 3 && playerTop < obstacleBottom - 2) loseLife(obstacle);
    });

    state.pickups.forEach((heart) => {
      if (heart.taken) return;
      const hx = PLAYER_X + 39;
      const hy = GROUND - 68 - state.jumpHeight - (state.sliding ? -10 : 0);
      if (Math.hypot(heart.x - hx, heart.y - hy) < 42) {
        heart.taken = true;
        state.hearts += 1;
        addParticles(heart.x, heart.y, "#d78391", 10);
        setHud();
        liveNode.textContent = "یک قلب دیگه برای ملیکا جمع شد؛ " + number.format(state.hearts) + " قلب.";
      }
    });

    state.particles.forEach((particle) => {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 140 * dt;
      particle.life -= dt;
    });
    state.particles = state.particles.filter((particle) => particle.life > 0);
    state.obstacles = state.obstacles.filter((obstacle) => obstacle.x + obstacle.width > -20);
    state.pickups = state.pickups.filter((heart) => heart.x > -35 && !heart.taken);
    setHud();
    if (state.distance >= FINISH_DISTANCE) endGame(true);
  }

  function hexRgb(hex) {
    const value = hex.replace("#", "");
    return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
  }
  function mixColor(a, b, t) {
    const one = hexRgb(a);
    const two = hexRgb(b);
    return "rgb(" + one.map((value, index) => Math.round(value + (two[index] - value) * t)).join(",") + ")";
  }
  function roundedRect(x, y, width, height, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, width, height, radius);
    } else {
      const r = Math.min(radius, width / 2, height / 2);
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + width - r, y);
      ctx.quadraticCurveTo(x + width, y, x + width, y + r);
      ctx.lineTo(x + width, y + height - r);
      ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
      ctx.lineTo(x + r, y + height);
      ctx.quadraticCurveTo(x, y + height, x, y + height - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
    }
    ctx.fill();
  }

  function drawBackground(progress) {
    const palette = [
      ["#fff7ed", "#f7d9d8"],
      ["#fff4e8", "#efc9c6"],
      ["#f8eee4", "#e7c7bf"],
      ["#fff4de", "#efc7bc"]
    ];
    const phase = Math.min(2.999, progress * 4);
    const index = Math.floor(phase);
    const blend = phase - index;
    const top = index < 3 ? mixColor(palette[index][0], palette[index + 1][0], blend) : palette[3][0];
    const bottom = index < 3 ? mixColor(palette[index][1], palette[index + 1][1], blend) : palette[3][1];
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND + 20);
    sky.addColorStop(0, top);
    sky.addColorStop(1, bottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    for (let i = 0; i < 14; i += 1) {
      const x = ((i * 167 - state.distance * .075) % (WIDTH + 80) + WIDTH + 80) % (WIDTH + 80);
      const y = 42 + (i * 59) % 205;
      ctx.globalAlpha = .24 + (Math.sin(state.animation * 1.5 + i) + 1) * .11;
      ctx.fillStyle = i % 3 === 0 ? "#fffefa" : "#c68c91";
      ctx.beginPath();
      ctx.arc(x, y, i % 4 === 0 ? 3 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const sunX = 760 - progress * 120;
    const sunGlow = ctx.createRadialGradient(sunX, 150, 10, sunX, 150, 132);
    sunGlow.addColorStop(0, "#fff9dfbb");
    sunGlow.addColorStop(1, "#fff9df00");
    ctx.fillStyle = sunGlow;
    ctx.fillRect(sunX - 140, 10, 280, 280);
    ctx.fillStyle = "#fff5d4b8";
    ctx.beginPath();
    ctx.arc(sunX, 150, 43, 0, Math.PI * 2);
    ctx.fill();

    drawHill(355, 22, 120, "#dfc7b9a8", .12);
    drawHill(385, 30, 175, "#cba99f85", .24);
    drawCity();

    ctx.fillStyle = "#d6b09d";
    ctx.fillRect(0, GROUND, WIDTH, HEIGHT - GROUND);
    const road = ctx.createLinearGradient(0, GROUND, 0, HEIGHT);
    road.addColorStop(0, "#ecd2bf");
    road.addColorStop(1, "#d9b9a6");
    ctx.fillStyle = road;
    ctx.fillRect(0, GROUND + 1, WIDTH, HEIGHT - GROUND);
    ctx.fillStyle = "#fff8ee";
    ctx.fillRect(0, GROUND, WIDTH, 5);
    ctx.globalAlpha = .35;
    for (let i = 0; i < 11; i += 1) {
      const x = ((i * 131 - state.distance * 1.2) % (WIDTH + 40) + WIDTH + 40) % (WIDTH + 40);
      ctx.fillStyle = i % 2 ? "#fff8ee" : "#bd8e81";
      ctx.fillRect(x, GROUND + 24 + (i % 3) * 22, 40, 3);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#b6847d";
    ctx.fillRect(0, GROUND - 3, WIDTH, 3);
  }

  function drawHill(base, amplitude, wavelength, color, ratio) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT);
    ctx.lineTo(0, base);
    for (let x = 0; x <= WIDTH + 25; x += 25) {
      const shift = state.distance * ratio;
      const y = base + Math.sin((x + shift) / wavelength) * amplitude + Math.sin((x - shift * .4) / (wavelength * .62)) * amplitude * .35;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.closePath();
    ctx.fill();
  }

  function drawCity() {
    for (let i = 0; i < 10; i += 1) {
      const unit = 152;
      const x = ((i * unit - state.distance * .38) % (WIDTH + unit) + WIDTH + unit) % (WIDTH + unit) - 25;
      const width = 52 + (i % 3) * 12;
      const height = 44 + (i * 23) % 43;
      const y = GROUND - height - 30;
      ctx.fillStyle = i % 2 ? "#b99589a6" : "#c4a3989a";
      ctx.fillRect(x, y, width, height);
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + width / 2, y - 15 - (i % 2) * 6);
      ctx.lineTo(x + width + 5, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f9e2d188";
      for (let row = 0; row < 2; row += 1) {
        ctx.fillRect(x + 10 + row * 20, y + 12, 7, 12);
      }
    }
  }

  function drawHeart(x, y, size, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 20, size / 20);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-19, -3, -11, -16, 0, -7);
    ctx.bezierCurveTo(11, -16, 19, -3, 0, 8);
    ctx.fill();
    ctx.restore();
  }

  function drawObstacle(obstacle) {
    const x = obstacle.x;
    if (obstacle.type === "gap") {
      const pit = ctx.createLinearGradient(0, GROUND, 0, GROUND + 65);
      pit.addColorStop(0, "#80645f");
      pit.addColorStop(1, "#4d3c41");
      ctx.fillStyle = pit;
      ctx.fillRect(x, GROUND - 1, obstacle.width, HEIGHT - GROUND + 1);
      ctx.fillStyle = "#fff7ed";
      ctx.fillRect(x - 5, GROUND - 3, 5, 7);
      ctx.fillRect(x + obstacle.width, GROUND - 3, 5, 7);
      ctx.fillStyle = "#d8b09e";
      ctx.fillRect(x + 8, GROUND + 15, obstacle.width - 16, 5);
      return;
    }
    if (obstacle.type === "box") {
      roundedRect(x, GROUND - 49, obstacle.width, 47, 7, "#bd8e82");
      roundedRect(x + 5, GROUND - 44, obstacle.width - 10, 37, 5, "#d7aa98");
      ctx.fillStyle = "#f4dfcf";
      ctx.fillRect(x + obstacle.width / 2 - 4, GROUND - 44, 8, 37);
      ctx.fillRect(x + 5, GROUND - 29, obstacle.width - 10, 6);
      ctx.fillStyle = "#fff1dd";
      ctx.beginPath(); ctx.arc(x + obstacle.width / 2, GROUND - 27, 7, 0, Math.PI * 2); ctx.fill();
      drawHeart(x + obstacle.width / 2, GROUND - 26, 9, "#c9828b", 1);
      return;
    }
    if (obstacle.type === "thorn") {
      ctx.fillStyle = "#9a817d";
      ctx.beginPath(); ctx.ellipse(x + 27, GROUND - 6, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 5; i += 1) {
        const cx = x + 7 + i * 10;
        const height = 22 + (i % 2) * 13;
        ctx.fillStyle = i % 2 ? "#799080" : "#8e987e";
        ctx.beginPath();
        ctx.moveTo(cx - 8, GROUND - 5);
        ctx.quadraticCurveTo(cx - 4, GROUND - height, cx, GROUND - height - 4);
        ctx.quadraticCurveTo(cx + 5, GROUND - height, cx + 9, GROUND - 5);
        ctx.fill();
        ctx.fillStyle = "#f1cbd0";
        ctx.beginPath(); ctx.arc(cx + 1, GROUND - height + 3, 4, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }
    const y = GROUND - 150 + Math.sin(state.animation * 3 + obstacle.bob) * 9;
    ctx.fillStyle = "#d4abb0";
    ctx.beginPath();
    ctx.arc(x + 20, y + 23, 19, 0, Math.PI * 2);
    ctx.arc(x + 38, y + 17, 23, 0, Math.PI * 2);
    ctx.arc(x + 51, y + 25, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff8ef";
    ctx.beginPath(); ctx.arc(x + 31, y + 20, 4, 0, Math.PI * 2); ctx.arc(x + 46, y + 20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#745b60";
    ctx.beginPath(); ctx.arc(x + 32, y + 21, 1.8, 0, Math.PI * 2); ctx.arc(x + 46, y + 21, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#9c6b77";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + 39, y + 27, 5, .25, Math.PI - .25); ctx.stroke();
    drawHeart(x + 38, y - 4, 8, "#c37f8b", .9);
  }

  function drawPhotoCircle(image, crop, x, y, radius, fallback) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = fallback;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    if (image.complete && image.naturalWidth) {
      const sx = image.naturalWidth * crop.x;
      const sy = image.naturalHeight * crop.y;
      const side = Math.min(image.naturalWidth * crop.sideX, image.naturalHeight * crop.sideY);
      ctx.drawImage(image, sx, sy, side, side, x - radius, y - radius, radius * 2, radius * 2);
    }
    ctx.restore();
    ctx.strokeStyle = "#fffaf2";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, y, radius + 1, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#ba8985";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, radius + 4, 0, Math.PI * 2); ctx.stroke();
  }

  const samCrop = { x: .24, y: 0, sideX: .68, sideY: .56 };
  const melikaCrop = { x: .12, y: .15, sideX: .82, sideY: .76 };

  function drawDestination(progress) {
    if (progress < .72) return;
    const reveal = Math.min(1, (progress - .72) / .12);
    const x = 850;
    const y = 316;
    ctx.save();
    ctx.globalAlpha = reveal;
    const glow = ctx.createRadialGradient(x, y, 20, x, y, 105);
    glow.addColorStop(0, "#fff8e8d9");
    glow.addColorStop(1, "#fff8e800");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 112, y - 112, 224, 224);
    ctx.fillStyle = "#b77f87";
    ctx.font = "16px sans-serif";
    ctx.textAlign = "center";
    ctx.direction = "rtl";
    ctx.fillText("مِلیکا", x, 405);
    drawPhotoCircle(melikaImage, melikaCrop, x, y, 47, "#dfc2b8");
    ctx.restore();
  }

  function drawSam() {
    const sliding = state.sliding && state.jumpHeight < 6;
    const foot = GROUND - state.jumpHeight;
    const swing = Math.sin(state.animation * 15) * (sliding ? 3 : 11);
    const center = PLAYER_X + 37;
    ctx.save();
    ctx.globalAlpha = state.invulnerable > 0 && Math.floor(state.animation * 12) % 2 === 0 ? .52 : 1;
    ctx.fillStyle = "#765d5540";
    ctx.beginPath(); ctx.ellipse(center, GROUND + 7, 43 - Math.min(20, state.jumpHeight * .09), 8, 0, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = "#493d3c";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(center - 7, foot - (sliding ? 22 : 31));
    ctx.lineTo(center - 13 + swing, foot - 7);
    ctx.moveTo(center + 8, foot - (sliding ? 22 : 31));
    ctx.lineTo(center + 15 - swing, foot - 7);
    ctx.stroke();
    ctx.strokeStyle = "#fff7ef";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(center - 13 + swing, foot - 7); ctx.lineTo(center - 1 + swing, foot - 3);
    ctx.moveTo(center + 15 - swing, foot - 7); ctx.lineTo(center + 27 - swing, foot - 3);
    ctx.stroke();

    ctx.fillStyle = "#4f4140";
    ctx.beginPath();
    ctx.moveTo(center - 24, foot - 73);
    ctx.quadraticCurveTo(center, foot - (sliding ? 72 : 88), center + 25, foot - 73);
    ctx.lineTo(center + 27, foot - 28);
    ctx.quadraticCurveTo(center, foot - 18, center - 27, foot - 30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#564746";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(center - 20, foot - 67); ctx.lineTo(center - 32 + swing * .45, foot - 39);
    ctx.moveTo(center + 20, foot - 65); ctx.lineTo(center + 31 - swing * .45, foot - 43);
    ctx.stroke();

    const headY = foot - (sliding ? 91 : 104);
    drawPhotoCircle(samImage, samCrop, center, headY, 27, "#967569");
    ctx.restore();
  }

  function drawProgressLabels(progress) {
    const labels = ["اسکی‌شهیر", "میان راه", "نزدیک‌تر", "شیراز"];
    const active = Math.min(3, Math.floor(progress * 4));
    ctx.save();
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.font = "12px sans-serif";
    labels.forEach((label, index) => {
      const x = 105 + index * 250;
      ctx.fillStyle = index <= active ? "#986f70" : "#aa9285";
      ctx.globalAlpha = index <= active ? .85 : .52;
      ctx.fillText(label, x, 35);
    });
    ctx.restore();
  }

  function render() {
    if (!ctx) return;
    const progress = Math.min(1, state.distance / FINISH_DISTANCE);
    drawBackground(progress);
    drawProgressLabels(progress);
    drawDestination(progress);
    state.obstacles.forEach(drawObstacle);
    state.pickups.forEach((heart) => {
      const alpha = .72 + (Math.sin(heart.phase * 2) + 1) * .12;
      drawHeart(heart.x, heart.y, 22, "#c97888", alpha);
      ctx.strokeStyle = "#fff5e8";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(heart.x, heart.y, 15 + Math.sin(heart.phase * 2) * 2, 0, Math.PI * 2); ctx.stroke();
    });
    drawSam();
    state.particles.forEach((particle) => {
      ctx.globalAlpha = Math.max(0, particle.life / particle.max);
      ctx.fillStyle = particle.color;
      ctx.beginPath(); ctx.arc(particle.x, particle.y, 3 + particle.life * 2, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function keyDown(event) {
    if (!state.active || state.paused) {
      if (event.key === "Escape" && state.active) resumeGame();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      pauseGame();
    } else if (event.code === "Space" || event.key === " " || event.key.toLowerCase() === "space" || event.key === "ArrowUp") {
      event.preventDefault();
      jump();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      state.sliding = true;
    }
  }

  function keyUp(event) {
    if (event.key === "ArrowDown") state.sliding = false;
  }

  startButton.addEventListener("click", resetGame);
  resumeButton.addEventListener("click", resumeGame);
  tryAgainButton.addEventListener("click", resetGame);
  replayButton.addEventListener("click", resetGame);
  jumpButton.addEventListener("click", jump);
  pauseButton.addEventListener("click", pauseGame);
  canvas.addEventListener("pointerdown", (event) => {
    if (state.active && !state.paused) {
      event.preventDefault();
      jump();
    }
  });
  slideButton.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    state.sliding = true;
    if (slideButton.setPointerCapture) slideButton.setPointerCapture(event.pointerId);
  });
  const releaseSlide = () => { state.sliding = false; };
  slideButton.addEventListener("pointerup", releaseSlide);
  slideButton.addEventListener("pointercancel", releaseSlide);
  slideButton.addEventListener("lostpointercapture", releaseSlide);
  slideButton.addEventListener("click", () => {
    state.sliding = true;
    window.setTimeout(releaseSlide, 440);
  });
  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.active && !state.paused) pauseGame();
  });

  samImage.addEventListener("load", render);
  melikaImage.addEventListener("load", render);
  setHud();
  resizeCanvas();
})();
