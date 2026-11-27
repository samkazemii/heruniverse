(() => {
  "use strict";

  const envelope = document.getElementById("envelope");
  const letter = document.getElementById("letter");
  const hint = document.getElementById("tapHint");
  const enterButton = document.getElementById("enterButton");
  const story = document.getElementById("story");
  const music = document.getElementById("siteMusic");
  const musicToggle = document.getElementById("musicToggle");
  const musicLabel = document.getElementById("musicLabel");
  const voice = document.getElementById("voiceMessage");
  const voiceStatus = document.getElementById("voiceStatus");
  const voiceControls = document.getElementById("voiceControls");
  const voiceToggle = document.getElementById("voiceToggle");
  const voiceProgress = document.getElementById("voiceProgress");
  const voiceCurrent = document.getElementById("voiceCurrent");
  const voiceDuration = document.getElementById("voiceDuration");
  const secretTrigger = document.getElementById("secretTrigger");
  const secretNote = document.getElementById("secretNote");
  const photoTrigger = document.getElementById("photoTrigger");
  const photoDialog = document.getElementById("photoDialog");
  const photoClose = document.getElementById("photoClose");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let musicAvailable = true;
  let voiceAvailable = false;
  let observer = null;

  function observeStory() {
    const revealItems = story.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      revealItems.forEach((item) => observer.observe(item));
    } else {
      revealItems.forEach((item) => item.classList.add("visible"));
    }
  }

  function openLetter() {
    if (envelope.classList.contains("open")) return;
    envelope.classList.add("open");
    envelope.setAttribute("aria-expanded", "true");
    letter.classList.add("show");
    letter.setAttribute("aria-hidden", "false");
    hint.textContent = "نامه‌ات باز شد ♡";
    window.setTimeout(() => {
      enterButton.hidden = false;
    }, reduceMotion ? 40 : 2100);
  }

  envelope.addEventListener("click", openLetter);
  envelope.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openLetter();
    }
  });

  enterButton.addEventListener("click", () => {
    story.hidden = false;
    observeStory();
    window.requestAnimationFrame(() => {
      story.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    });
  });

  secretTrigger.addEventListener("click", () => {
    const isOpen = secretTrigger.getAttribute("aria-expanded") === "true";
    secretTrigger.setAttribute("aria-expanded", String(!isOpen));
    secretNote.hidden = isOpen;
  });

  function openPhoto() {
    if (typeof photoDialog.showModal === "function") {
      photoDialog.showModal();
    } else {
      photoDialog.setAttribute("open", "");
    }
  }
  function closePhoto() {
    if (typeof photoDialog.close === "function" && photoDialog.open) {
      photoDialog.close();
    } else {
      photoDialog.removeAttribute("open");
    }
  }
  photoTrigger.addEventListener("click", openPhoto);
  photoClose.addEventListener("click", closePhoto);
  photoDialog.addEventListener("click", (event) => {
    if (event.target === photoDialog) closePhoto();
  });
  photoDialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closePhoto();
  });

  const targetDate = new Date("2026-11-30T00:00:00+03:00");
  const countdown = document.getElementById("countdown");
  const countdownLabel = document.getElementById("countdownLabel");
  const persianNumber = new Intl.NumberFormat("fa-IR", { useGrouping: false });

  function updateCountdown() {
    const remaining = targetDate.getTime() - Date.now();
    if (remaining <= 0) {
      countdown.innerHTML = '<div class="countdown-birthday">امروز، روز توئه؛ تولدت مبارک ملیکا جان ♡</div>';
      countdownLabel.textContent = "";
      return;
    }
    const days = Math.floor(remaining / 86400000);
    const hours = Math.floor(remaining / 3600000) % 24;
    const minutes = Math.floor(remaining / 60000) % 60;
    const seconds = Math.floor(remaining / 1000) % 60;
    const values = [
      [days, "روز"],
      [hours, "ساعت"],
      [minutes, "دقیقه"],
      [seconds, "ثانیه"]
    ];
    countdown.innerHTML = values.map(([value, label]) =>
      '<div class="time-box">' + persianNumber.format(value) + '<small>' + label + '</small></div>'
    ).join("");
    countdownLabel.textContent = "تا روز تولدت";
  }
  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "۰:۰۰";
    const minutes = Math.floor(seconds / 60);
    const remainder = Math.floor(seconds % 60);
    return persianNumber.format(minutes) + ":" + persianNumber.format(remainder).padStart(2, "۰");
  }

  function updateVoiceTime() {
    if (!Number.isFinite(voice.duration) || voice.duration <= 0) return;
    voiceDuration.textContent = formatTime(voice.duration);
    voiceCurrent.textContent = formatTime(voice.currentTime);
    voiceProgress.value = String((voice.currentTime / voice.duration) * 100);
  }

  voiceToggle.addEventListener("click", async () => {
    if (!voiceAvailable) return;
    if (voice.paused) {
      try {
        await voice.play();
      } catch {
        voiceStatus.textContent = "پخش این پیام ممکن نشد؛ فایل صوتی را بررسی کن.";
      }
    } else {
      voice.pause();
    }
  });
  voice.addEventListener("play", () => {
    voiceToggle.textContent = "Ⅱ";
    voiceToggle.setAttribute("aria-label", "توقف پیام صوتی");
    voiceToggle.setAttribute("aria-pressed", "true");
  });
  voice.addEventListener("pause", () => {
    voiceToggle.textContent = "▶";
    voiceToggle.setAttribute("aria-label", "پخش پیام صوتی");
    voiceToggle.setAttribute("aria-pressed", "false");
  });
  voice.addEventListener("timeupdate", updateVoiceTime);
  voice.addEventListener("loadedmetadata", updateVoiceTime);
  voice.addEventListener("ended", () => {
    voice.currentTime = 0;
    updateVoiceTime();
  });
  voiceProgress.addEventListener("input", () => {
    if (Number.isFinite(voice.duration) && voice.duration > 0) {
      voice.currentTime = (Number(voiceProgress.value) / 100) * voice.duration;
    }
  });

  async function assetExists(path) {
    if (!/^https?:$/.test(window.location.protocol)) return false;
    try {
      const response = await fetch(path, { method: "HEAD", cache: "no-store" });
      return response.ok;
    } catch {
      return false;
    }
  }

  async function prepareAudio() {
    voiceAvailable = await assetExists("assets/voice-message.mp3");
    if (voiceAvailable) {
      voice.src = "assets/voice-message.mp3";
      voice.load();
      voiceControls.hidden = false;
      voiceProgress.disabled = false;
      voiceStatus.textContent = "برای شنیدن پیام، دکمه‌ی پخش را لمس کن.";
    }
  }

  function updateMusicButton() {
    const playing = !music.paused;
    musicToggle.setAttribute("aria-pressed", String(playing));
    musicToggle.setAttribute("aria-label", playing ? "توقف موسیقی" : "پخش موسیقی");
    musicLabel.textContent = playing ? "توقف موسیقی" : "موسیقی";
  }

  async function playMusicFromGesture() {
    if (!musicAvailable || !music.paused) return;
    try {
      await music.play();
      updateMusicButton();
    } catch (error) {
      if (error && error.name !== "NotAllowedError") {
        musicAvailable = false;
        musicLabel.textContent = "موسیقی در دسترس نیست";
        musicToggle.setAttribute("aria-label", "موسیقی در دسترس نیست");
      }
    }
  }

  function beginMusicAfterFirstInteraction(event) {
    if (event.target && typeof event.target.closest === "function" && event.target.closest("#musicToggle")) return;
    document.removeEventListener("pointerdown", beginMusicAfterFirstInteraction);
    document.removeEventListener("keydown", beginMusicAfterFirstInteraction);
    playMusicFromGesture();
  }

  document.addEventListener("pointerdown", beginMusicAfterFirstInteraction, { passive: true });
  document.addEventListener("keydown", beginMusicAfterFirstInteraction);

  musicToggle.addEventListener("click", async () => {
    if (!musicAvailable) {
      musicLabel.textContent = "موسیقی هنوز آماده نشده";
      musicToggle.setAttribute("aria-label", "موسیقی هنوز آماده نشده");
      return;
    }
    if (music.paused) {
      try {
        await music.play();
        updateMusicButton();
      } catch (error) {
        if (error && error.name !== "NotAllowedError") musicAvailable = false;
        musicLabel.textContent = musicAvailable ? "برای پخش دوباره لمس کن" : "موسیقی در دسترس نیست";
        musicToggle.setAttribute("aria-label", musicLabel.textContent);
      }
    } else {
      music.pause();
    }
  });
  music.addEventListener("pause", () => {
    musicToggle.setAttribute("aria-pressed", "false");
    musicToggle.setAttribute("aria-label", "پخش موسیقی");
    if (musicAvailable) musicLabel.textContent = "موسیقی";
  });
  music.addEventListener("play", updateMusicButton);
  music.addEventListener("error", () => {
    musicAvailable = false;
    musicToggle.setAttribute("aria-pressed", "false");
    musicToggle.setAttribute("aria-label", "موسیقی هنوز آماده نشده");
    musicLabel.textContent = "موسیقی هنوز آماده نشده";
  });
  voice.addEventListener("error", () => {
    voiceAvailable = false;
    voiceControls.hidden = true;
    voiceStatus.textContent = "این پیام هنوز آماده نشده";
  });

  prepareAudio();
})();
