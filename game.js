(() => {
  "use strict";

  // =========================================================================
  // SABİTLER & YAPILANDIRMA
  // =========================================================================
  const CANVAS_W = 1600;
  const CANVAS_H = 900;
  const ROUND_DURATION = 60; // saniye
  const FRENZY_THRESHOLD = 20; // son 20 saniye
  const BOTTLE_FLIGHT_TIME = 0.22; // saniye
  const HIT_DISPLAY_TIME = 0.45; // saniye
  const PENALTY_CHANCE = 0.18; // %18 ceza tabelası ihtimali
  const PENALTY_POINTS = 15;
  const INITIAL_EFES_AMMO = 20;
  const INITIAL_STELLA_AMMO = 20;
  const HIGHSCORE_KEY = "tekelciyi_vur_highscore_v1";
  const LEADERBOARD_KEY = "tekelciyi_vur_leaderboard_v1";
  const PLAYER_NAME_KEY = "tekelciyi_vur_player_name_v1";
  const DIFFICULTY_KEY = "tekelciyi_vur_difficulty_v1";

  // 4 Zorluk Seviyesi Ayarları
  const DIFFICULTIES = {
    kolay: {
      label: "KOLAY",
      riseNormal: 0.26,
      riseFrenzy: 0.2,
      stayNormalMin: 1.2,
      stayNormalVar: 0.45,
      stayFrenzyMin: 0.85,
      stayFrenzyVar: 0.3,
      fallNormal: 0.24,
      fallFrenzy: 0.18,
      cooldownNormalMin: 0.55,
      cooldownNormalVar: 0.35,
      cooldownFrenzyMin: 0.38,
      cooldownFrenzyVar: 0.27,
      maxNormal: 1,
      maxFrenzy: 2,
      penaltyChance: 0.12,
      penaltyPoints: 10,
      hitPad: 16,
      scoreMult: 1
    },
    normal: {
      label: "NORMAL",
      riseNormal: 0.22,
      riseFrenzy: 0.17,
      stayNormalMin: 0.92,
      stayNormalVar: 0.42,
      stayFrenzyMin: 0.58,
      stayFrenzyVar: 0.28,
      fallNormal: 0.21,
      fallFrenzy: 0.16,
      cooldownNormalMin: 0.45,
      cooldownNormalVar: 0.4,
      cooldownFrenzyMin: 0.28,
      cooldownFrenzyVar: 0.25,
      maxNormal: 1,
      maxFrenzy: 2,
      penaltyChance: 0.18,
      penaltyPoints: 15,
      hitPad: 12,
      scoreMult: 1
    },
    zor: {
      label: "ZOR",
      riseNormal: 0.16,
      riseFrenzy: 0.12,
      stayNormalMin: 0.58,
      stayNormalVar: 0.3,
      stayFrenzyMin: 0.38,
      stayFrenzyVar: 0.2,
      fallNormal: 0.15,
      fallFrenzy: 0.11,
      cooldownNormalMin: 0.28,
      cooldownNormalVar: 0.27,
      cooldownFrenzyMin: 0.16,
      cooldownFrenzyVar: 0.18,
      maxNormal: 2,
      maxFrenzy: 3,
      penaltyChance: 0.25,
      penaltyPoints: 20,
      hitPad: 7,
      scoreMult: 1.5
    },
    ultra: {
      label: "ULTURA DELUX ZOR",
      riseNormal: 0.11,
      riseFrenzy: 0.08,
      stayNormalMin: 0.36,
      stayNormalVar: 0.2,
      stayFrenzyMin: 0.24,
      stayFrenzyVar: 0.16,
      fallNormal: 0.1,
      fallFrenzy: 0.08,
      cooldownNormalMin: 0.14,
      cooldownNormalVar: 0.14,
      cooldownFrenzyMin: 0.08,
      cooldownFrenzyVar: 0.1,
      maxNormal: 3,
      maxFrenzy: 4,
      penaltyChance: 0.32,
      penaltyPoints: 25,
      hitPad: 3,
      scoreMult: 2
    }
  };

  // Ortak online sıralama için ücretsiz Firebase Realtime Database URL'si
  // Örnek: "https://tekel-oyunu-default-rtdb.europe-west1.firebasedatabase.app"
  // Boş bırakılırsa cihaz içi (localStorage) Top 10 sıralama kullanılır.
  const FIREBASE_DB_URL = "";

  // 5 Çıkış Bölgesi (x, y: alt-orta referans noktası; w, h: normalize 0..1)
  const spawnZones = [
    { id: 1, name: "Sol cips rafı arkası", x: 0.089, y: 0.2, w: 0.058, h: 0.08, points: 10 },
    { id: 2, name: "Kasa / laptop arkası", x: 0.309, y: 0.268, w: 0.075, h: 0.129, points: 10 },
    { id: 3, name: "Kasa içi sandalye bölgesi", x: 0.686, y: 0.835, w: 0.15, h: 0.26, points: 10 },
    { id: 4, name: "Arka ekran önü (uzak hedef)", x: 0.607, y: 0.27, w: 0.084, h: 0.142, points: 20 },
    { id: 5, name: "Ön ahşap tezgâh arkası (yakın/hızlı)", x: 0.162, y: 0.827, w: 0.083, h: 0.121, points: 15 }
  ];

  // =========================================================================
  // DOM ELEMANLARI
  // =========================================================================
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudScore = document.getElementById("hud-score");
  const hudCombo = document.getElementById("hud-combo");
  const hudComboCard = document.getElementById("hud-combo-card");
  const hudTime = document.getElementById("hud-time");
  const hudTimerCard = document.getElementById("hud-timer-card");
  const hudHighscore = document.getElementById("hud-highscore");
  const btnSound = document.getElementById("btn-sound");
  const btnFullscreen = document.getElementById("btn-fullscreen");
  const soundIcon = document.getElementById("sound-icon");

  const frenzyBadge = document.getElementById("frenzy-badge");
  const calibrationBanner = document.getElementById("calibration-banner");
  const ammoEfesCard = document.getElementById("ammo-efes-card");
  const ammoStellaCard = document.getElementById("ammo-stella-card");
  const ammoEfesCountEl = document.getElementById("ammo-efes-count");
  const ammoStellaCountEl = document.getElementById("ammo-stella-count");
  const gameoverTitleEl = document.querySelector(".gameover-title");

  const screenStart = document.getElementById("screen-start");
  const screenGameover = document.getElementById("screen-gameover");
  const screenLeaderboard = document.getElementById("screen-leaderboard");
  const btnPlay = document.getElementById("btn-play");
  const btnReplay = document.getElementById("btn-replay");
  const btnBackMenu = document.getElementById("btn-back-menu");
  const btnOpenLeaderboard = document.getElementById("btn-open-leaderboard");
  const btnCloseLeaderboard = document.getElementById("btn-close-leaderboard");
  const playerNameInput = document.getElementById("player-name-input");
  const gameoverLeaderboardEl = document.getElementById("gameover-leaderboard");
  const modalLeaderboardEl = document.getElementById("modal-leaderboard");
  const leaderboardModeBadge = document.getElementById("leaderboard-mode-badge");
  const modalLeaderboardModeBadge = document.getElementById("modal-leaderboard-mode-badge");
  const diffButtons = Array.from(document.querySelectorAll(".diff-btn"));

  const finalScoreEl = document.getElementById("final-score");
  const finalHighscoreEl = document.getElementById("final-highscore");
  const finalAccuracyEl = document.getElementById("final-accuracy");
  const newRecordBadge = document.getElementById("new-record-badge");

  // =========================================================================
  // GÖRSEL YÜKLEYİCİ (bg.jpeg / bg.jpg uyumlu)
  // =========================================================================
  const assets = {
    bg: null,
    friendIdle: null,
    friendHit: null,
    bottle: null,
    bottleEfes: null,
    bottleStella: null,
    penaltySign: null
  };

  function loadImageWithFallback(sources) {
    return new Promise((resolve) => {
      let index = 0;
      const img = new Image();

      const tryNext = () => {
        if (index >= sources.length) {
          resolve(null);
          return;
        }
        img.src = sources[index++];
      };

      img.onload = () => resolve(img);
      img.onerror = () => tryNext();
      tryNext();
    });
  }

  async function loadAllAssets() {
    const [bg, friendIdle, friendHit, bottle, bottleEfes, bottleStella, penaltySign] =
      await Promise.all([
        loadImageWithFallback(["assets/bg.jpeg", "assets/bg.jpg"]),
        loadImageWithFallback(["assets/friend_idle.png"]),
        loadImageWithFallback(["assets/friend_hit.png"]),
        loadImageWithFallback(["assets/bottle.png"]),
        loadImageWithFallback(["assets/bottle_efes.png", "assets/bottle.png"]),
        loadImageWithFallback(["assets/bottle_stella.png", "assets/bottle.png"]),
        loadImageWithFallback(["assets/penalty_sign.png"])
      ]);

    assets.bg = bg;
    assets.friendIdle = friendIdle;
    assets.friendHit = friendHit;
    assets.bottle = bottle;
    assets.bottleEfes = bottleEfes;
    assets.bottleStella = bottleStella;
    assets.penaltySign = penaltySign;
  }

  // =========================================================================
  // WEB AUDIO API SENTETİK SES MOTORU
  // =========================================================================
  const SoundEngine = (() => {
    let audioCtx = null;
    let enabled = true;
    let noiseBuffer = null;

    function ensureContext() {
      if (!enabled) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtx) {
        audioCtx = new AudioCtx();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      if (!noiseBuffer && audioCtx) {
        const len = audioCtx.sampleRate * 0.5;
        noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
      return audioCtx;
    }

    function setEnabled(val) {
      enabled = Boolean(val);
    }

    function isEnabled() {
      return enabled;
    }

    // Şişe fırlatma (whoosh)
    function playWhoosh() {
      const ctxA = ensureContext();
      if (!ctxA || !noiseBuffer) return;

      const now = ctxA.currentTime;
      const src = ctxA.createBufferSource();
      src.buffer = noiseBuffer;

      const filter = ctxA.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.setValueAtTime(2.4, now);
      filter.frequency.setValueAtTime(980, now);
      filter.frequency.exponentialRampToValueAtTime(240, now + 0.17);

      const gain = ctxA.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctxA.destination);

      src.start(now);
      src.stop(now + 0.19);
    }

    // Cam kırılma + isabet sesi
    function playGlassHit() {
      const ctxA = ensureContext();
      if (!ctxA || !noiseBuffer) return;

      const now = ctxA.currentTime;

      // 1) Darbe bas vuruşu
      const punchOsc = ctxA.createOscillator();
      const punchGain = ctxA.createGain();
      punchOsc.type = "triangle";
      punchOsc.frequency.setValueAtTime(175, now);
      punchOsc.frequency.exponentialRampToValueAtTime(48, now + 0.12);
      punchGain.gain.setValueAtTime(0.32, now);
      punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      punchOsc.connect(punchGain);
      punchGain.connect(ctxA.destination);
      punchOsc.start(now);
      punchOsc.stop(now + 0.14);

      // 2) Cam patlaması yüksek frekanslı gürültü
      const shatter = ctxA.createBufferSource();
      shatter.buffer = noiseBuffer;
      const hp = ctxA.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(2600, now);

      const shatterGain = ctxA.createGain();
      shatterGain.gain.setValueAtTime(0.28, now);
      shatterGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      shatter.connect(hp);
      hp.connect(shatterGain);
      shatterGain.connect(ctxA.destination);
      shatter.start(now);
      shatter.stop(now + 0.23);

      // 3) Şıngırdayan cam parçacıkları
      const clinkFreqs = [2350, 3180, 4120, 5200];
      clinkFreqs.forEach((freq, idx) => {
        const osc = ctxA.createOscillator();
        const g = ctxA.createGain();
        const t0 = now + idx * 0.018;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq + (Math.random() * 240 - 120), t0);
        g.gain.setValueAtTime(0.09, t0);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.13 + idx * 0.02);
        osc.connect(g);
        g.connect(ctxA.destination);
        osc.start(t0);
        osc.stop(t0 + 0.18 + idx * 0.02);
      });
    }

    // Iskalama (hafif cam/tahta tıkırtısı)
    function playMiss() {
      const ctxA = ensureContext();
      if (!ctxA) return;

      const now = ctxA.currentTime;
      const osc = ctxA.createOscillator();
      const gain = ctxA.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(ctxA.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    // Ceza tabelası uyarı sesi (buzzer)
    function playBuzzer() {
      const ctxA = ensureContext();
      if (!ctxA) return;

      const now = ctxA.currentTime;
      [148, 157].forEach((freq) => {
        const osc = ctxA.createOscillator();
        const gain = ctxA.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.linearRampToValueAtTime(freq * 0.86, now + 0.32);

        gain.gain.setValueAtTime(0.14, now);
        gain.gain.setValueAtTime(0.14, now + 0.22);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

        osc.connect(gain);
        gain.connect(ctxA.destination);
        osc.start(now);
        osc.stop(now + 0.37);
      });
    }

    // Süre bitiş zili
    function playTimeUpBell() {
      const ctxA = ensureContext();
      if (!ctxA) return;

      const now = ctxA.currentTime;
      const strikes = [0, 0.22];
      strikes.forEach((offset) => {
        [880, 1318.5, 1760].forEach((freq, i) => {
          const osc = ctxA.createOscillator();
          const gain = ctxA.createGain();
          const t0 = now + offset;
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, t0);

          const peak = i === 0 ? 0.18 : 0.08;
          gain.gain.setValueAtTime(peak, t0);
          gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.65);

          osc.connect(gain);
          gain.connect(ctxA.destination);
          osc.start(t0);
          osc.stop(t0 + 0.68);
        });
      });
    }

    return {
      ensureContext,
      setEnabled,
      isEnabled,
      playWhoosh,
      playGlassHit,
      playMiss,
      playBuzzer,
      playTimeUpBell
    };
  })();

  // =========================================================================
  // OYUN DURUMU
  // =========================================================================
  const state = {
    mode: "start", // "start" | "playing" | "gameover"
    difficulty: loadDifficulty(),
    score: 0,
    highScore: loadHighScore(),
    combo: 0,
    timeLeft: ROUND_DURATION,
    totalThrows: 0,
    totalHits: 0,
    efesAmmo: INITIAL_EFES_AMMO,
    stellaAmmo: INITIAL_STELLA_AMMO,
    spawnCooldown: 0.4,
    lastZoneId: -1,
    frenzyShown: false,

    // Aktif oyun nesneleri
    targets: [],
    bottles: [],
    particles: [],
    floatingTexts: [],

    // Ekran efektleri
    shakeTime: 0,
    shakeDuration: 0,
    shakeIntensity: 0,
    redFlashAlpha: 0,

    // Kalibrasyon modu (D tuşu)
    calibrationMode: false,
    dragInfo: null
  };

  function loadDifficulty() {
    try {
      const saved = localStorage.getItem(DIFFICULTY_KEY);
      if (saved && DIFFICULTIES[saved]) return saved;
    } catch {}
    return "normal";
  }

  function setDifficulty(key) {
    if (!DIFFICULTIES[key]) return;
    state.difficulty = key;
    try {
      localStorage.setItem(DIFFICULTY_KEY, key);
    } catch {}
    diffButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.diff === key);
    });
  }

  function getDiffConfig() {
    return DIFFICULTIES[state.difficulty] || DIFFICULTIES.normal;
  }

  function loadHighScore() {
    try {
      const saved = parseInt(localStorage.getItem(HIGHSCORE_KEY), 10);
      return Number.isFinite(saved) && saved > 0 ? saved : 0;
    } catch {
      return 0;
    }
  }

  function saveHighScore(val) {
    try {
      localStorage.setItem(HIGHSCORE_KEY, String(val));
    } catch {
      // localStorage erişilemezse sessizce geç
    }
  }

  // =========================================================================
  // SIRALAMA TABLOSU (TOP 10 — CİHAZ İÇİ + OPSİYONEL ONLINE FIREBASE)
  // =========================================================================
  function getPlayerName() {
    const raw = playerNameInput ? playerNameInput.value.trim() : "";
    const clean = raw.slice(0, 18);
    if (clean) {
      try {
        localStorage.setItem(PLAYER_NAME_KEY, clean);
      } catch {}
      return clean;
    }
    return "Tekelci";
  }

  function restorePlayerName() {
    if (!playerNameInput) return;
    try {
      const saved = localStorage.getItem(PLAYER_NAME_KEY);
      if (saved) playerNameInput.value = saved;
    } catch {}
  }

  function loadLocalLeaderboard() {
    try {
      const parsed = JSON.parse(localStorage.getItem(LEADERBOARD_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveLocalLeaderboard(entries) {
    try {
      localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries.slice(0, 10)));
    } catch {}
  }

  function sortTop10(entries) {
    return [...entries]
      .sort((a, b) => b.score - a.score || b.accuracy - a.accuracy || a.ts - b.ts)
      .slice(0, 10);
  }

  function updateLeaderboardBadges() {
    const label = FIREBASE_DB_URL ? "ONLINE CANLI" : "CİHAZ TOP 10";
    if (leaderboardModeBadge) leaderboardModeBadge.textContent = label;
    if (modalLeaderboardModeBadge) modalLeaderboardModeBadge.textContent = label;
  }

  async function fetchLeaderboard() {
    if (FIREBASE_DB_URL) {
      try {
        const base = FIREBASE_DB_URL.replace(/\/+$/, "");
        const res = await fetch(`${base}/scores.json`);
        if (res.ok) {
          const data = await res.json();
          const list = data ? Object.values(data) : [];
          return sortTop10(list);
        }
      } catch {
        // Ağ hatası olursa yerel listeye düş
      }
    }
    return sortTop10(loadLocalLeaderboard());
  }

  async function submitScoreToLeaderboard(entry) {
    const localList = sortTop10([...loadLocalLeaderboard(), entry]);
    saveLocalLeaderboard(localList);

    if (FIREBASE_DB_URL) {
      try {
        const base = FIREBASE_DB_URL.replace(/\/+$/, "");
        await fetch(`${base}/scores.json`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(entry)
        });
      } catch {
        // Online kayıt başarısız olsa bile yerel kayıt korundu
      }
    }
    return fetchLeaderboard();
  }

  function renderLeaderboardList(listEl, entries, highlightId = null) {
    if (!listEl) return;
    listEl.innerHTML = "";
    if (!entries || entries.length === 0) {
      const li = document.createElement("li");
      li.className = "lb-empty";
      li.textContent = "Henüz kayıtlı skor yok. İlk skoru sen yap!";
      listEl.appendChild(li);
      return;
    }

    const medals = ["🥇", "🥈", "🥉"];
    entries.forEach((item, idx) => {
      const li = document.createElement("li");
      li.className = "leaderboard-item" + (highlightId && item.id === highlightId ? " highlight" : "");

      const rank = document.createElement("span");
      rank.className = "lb-rank";
      rank.textContent = medals[idx] || `${idx + 1}.`;

      const name = document.createElement("span");
      name.className = "lb-name";
      const diffTag = item.diff ? ` [${item.diff}]` : "";
      name.textContent = `${item.name || "Tekelci"}${diffTag}`;

      const acc = document.createElement("span");
      acc.className = "lb-acc";
      acc.textContent = `%${item.accuracy ?? 0}`;

      const score = document.createElement("span");
      score.className = "lb-score";
      score.textContent = `${item.score}`;

      li.append(rank, name, acc, score);
      listEl.appendChild(li);
    });
  }

  // =========================================================================
  // YARDIMCI FONKSİYONLAR
  // =========================================================================
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function easeOutBack(t) {
    const c1 = 1.45;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function easeInCubic(t) {
    return t * t * t;
  }

  // Normalize zone -> piksel dikdörtgeni (x, y alt-orta referanslı)
  function getZoneRect(zone) {
    const w = zone.w * CANVAS_W;
    const h = zone.h * CANVAS_H;
    const x = zone.x * CANVAS_W - w / 2;
    const y = zone.y * CANVAS_H - h;
    return { x, y, w, h };
  }

  // Ekran koordinatını canvas mantıksal koordinatına çevirir (1600x900)
  function getCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((clientY - rect.top) / rect.height) * CANVAS_H
    };
  }

  function updateHUD() {
    hudScore.textContent = state.score;
    hudCombo.textContent = `x${Math.max(1, state.combo)}`;
    hudTime.textContent = Math.ceil(Math.max(0, state.timeLeft));
    hudHighscore.textContent = state.highScore;

    if (ammoEfesCountEl) ammoEfesCountEl.textContent = state.efesAmmo;
    if (ammoStellaCountEl) ammoStellaCountEl.textContent = state.stellaAmmo;
    if (ammoEfesCard) {
      ammoEfesCard.classList.toggle("empty", state.efesAmmo <= 0);
      ammoEfesCard.classList.toggle("low", state.efesAmmo > 0 && state.efesAmmo <= 5);
    }
    if (ammoStellaCard) {
      ammoStellaCard.classList.toggle("empty", state.stellaAmmo <= 0);
      ammoStellaCard.classList.toggle("low", state.stellaAmmo > 0 && state.stellaAmmo <= 5);
    }

    if (state.mode === "playing" && state.timeLeft <= FRENZY_THRESHOLD) {
      hudTimerCard.classList.add("warning");
      if (!state.frenzyShown) {
        state.frenzyShown = true;
        frenzyBadge.classList.remove("hidden");
      }
    } else {
      hudTimerCard.classList.remove("warning");
      frenzyBadge.classList.add("hidden");
    }
  }

  function triggerComboPop() {
    hudComboCard.classList.remove("pop");
    void hudComboCard.offsetWidth;
    hudComboCard.classList.add("pop");
    setTimeout(() => hudComboCard.classList.remove("pop"), 170);
  }

  function triggerAmmoPop(bottleType) {
    const card = bottleType === "efes" ? ammoEfesCard : ammoStellaCard;
    if (!card) return;
    card.classList.remove("pop");
    void card.offsetWidth;
    card.classList.add("pop");
    setTimeout(() => card.classList.remove("pop"), 140);
  }

  function triggerShake(intensity, duration) {
    state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
    state.shakeDuration = Math.max(state.shakeDuration, duration);
    state.shakeTime = Math.max(state.shakeTime, duration);
  }

  function addFloatingText(x, y, text, color, scale = 1) {
    state.floatingTexts.push({
      x,
      y,
      text,
      color,
      scale,
      age: 0,
      life: 0.9
    });
  }

  // =========================================================================
  // PARTİKÜL SİSTEMİ (Bira köpüğü + yeşil cam parçacıkları)
  // =========================================================================
  function spawnHitParticles(x, y, isPenalty = false, bottleType = "stella") {
    if (isPenalty) {
      for (let i = 0; i < 24; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 130 + Math.random() * 340;
        state.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 120,
          size: 5 + Math.random() * 7,
          color: Math.random() < 0.65 ? "#ff4757" : "#fff2f2",
          shape: Math.random() < 0.5 ? "circle" : "shard",
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 14,
          gravity: 780,
          age: 0,
          life: 0.45 + Math.random() * 0.3
        });
      }
      return;
    }

    // Beyaz bira köpüğü damlacıkları
    for (let i = 0; i < 22; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 320;
      state.particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 140,
        size: 5 + Math.random() * 11,
        color: Math.random() < 0.75 ? "#ffffff" : "#fff6d6",
        shape: "circle",
        rotation: 0,
        vRot: 0,
        gravity: 540,
        age: 0,
        life: 0.42 + Math.random() * 0.35
      });
    }

    // Cam parçacıkları (Efes Tombul: kehribar/kahverengi cam, Stella: yeşil cam)
    const glassColors =
      bottleType === "efes"
        ? ["#d97706", "#b45309", "#f59e0b", "#78350f"]
        : ["#2ee57a", "#19b85c", "#86efac", "#0f7a3d"];
    for (let i = 0; i < 18; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 150 + Math.random() * 400;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 160,
        size: 6 + Math.random() * 9,
        color: glassColors[Math.floor(Math.random() * glassColors.length)],
        shape: "shard",
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 18,
        gravity: 960,
        age: 0,
        life: 0.48 + Math.random() * 0.35
      });
    }
  }

  function spawnMissParticles(x, y, bottleType = "stella") {
    const shardColor = bottleType === "efes" ? "#d97706" : "#4ade80";
    for (let i = 0; i < 9; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 160;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: 3 + Math.random() * 5,
        color: Math.random() < 0.5 ? "rgba(255,255,255,0.8)" : shardColor,
        shape: "shard",
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
        gravity: 650,
        age: 0,
        life: 0.25 + Math.random() * 0.2
      });
    }
  }

  // =========================================================================
  // HEDEF SPAWN & YÖNETİMİ
  // =========================================================================
  function spawnTarget() {
    const occupiedZoneIds = new Set(state.targets.map((t) => t.zone.id));
    let candidates = spawnZones.filter((z) => !occupiedZoneIds.has(z.id));
    if (candidates.length === 0) return;

    // Mümkünse bir önceki bölgeyi art arda seçme
    if (candidates.length > 1) {
      const withoutLast = candidates.filter((z) => z.id !== state.lastZoneId);
      if (withoutLast.length > 0) candidates = withoutLast;
    }

    const zone = candidates[Math.floor(Math.random() * candidates.length)];
    state.lastZoneId = zone.id;

    const cfg = getDiffConfig();
    const isFrenzy = state.timeLeft <= FRENZY_THRESHOLD;
    const isPenalty = Math.random() < cfg.penaltyChance;
    const isFastZone = zone.id === 5; // Ön ahşap tezgâh (yakın/hızlı)

    const riseDuration = isFrenzy ? cfg.riseFrenzy : cfg.riseNormal;
    let stayDuration = isFrenzy
      ? cfg.stayFrenzyMin + Math.random() * cfg.stayFrenzyVar
      : cfg.stayNormalMin + Math.random() * cfg.stayNormalVar;

    if (isFastZone) {
      stayDuration *= 0.84;
    }
    if (isPenalty) {
      stayDuration *= 0.95;
    }

    const fallDuration = isFrenzy ? cfg.fallFrenzy : cfg.fallNormal;

    state.targets.push({
      zone,
      type: isPenalty ? "penalty" : "friend",
      phase: "rising", // "rising" | "staying" | "falling" | "hit"
      timer: 0,
      riseDuration,
      stayDuration,
      fallDuration,
      progress: 0, // 0: gizli, 1: tamamen çıkmış
      hitElapsed: 0
    });
  }

  // Hedefin ekranda çizildiği tam dikdörtgen (clip içinde)
  function getTargetDrawBox(target) {
    const rect = getZoneRect(target.zone);
    const img =
      target.type === "penalty"
        ? assets.penaltySign
        : target.phase === "hit"
          ? assets.friendHit
          : assets.friendIdle;

    let drawW = rect.w * 0.96;
    let drawH = rect.h * 0.96;

    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const boxRatio = rect.w / rect.h;
      if (imgRatio > boxRatio) {
        drawW = rect.w * 0.98;
        drawH = drawW / imgRatio;
      } else {
        drawH = rect.h * 0.98;
        drawW = drawH * imgRatio;
      }
    }

    // Aşağıdan yukarı kayma ofseti
    let slideProgress = target.progress;
    let shakeOffsetX = 0;

    if (target.phase === "hit") {
      const hitRatio = clamp(target.hitElapsed / HIT_DISPLAY_TIME, 0, 1);
      // İlk yarıda titreme, ardından aşağı düşme
      shakeOffsetX = Math.sin(hitRatio * Math.PI * 10) * 10 * (1 - hitRatio);
      const dropEase = hitRatio < 0.35 ? 0 : easeInCubic((hitRatio - 0.35) / 0.65);
      slideProgress = Math.max(0, 1 - dropEase * 1.15);
    }

    const x = rect.x + (rect.w - drawW) / 2 + shakeOffsetX;
    const fullyVisibleY = rect.y + (rect.h - drawH);
    const hiddenY = rect.y + rect.h + 4;
    const y = hiddenY + (fullyVisibleY - hiddenY) * slideProgress;

    return { rect, x, y, w: drawW, h: drawH, img };
  }

  // =========================================================================
  // ŞİŞE FIRLATMA & İSABET KONTROLÜ
  // =========================================================================
  function throwBottle(targetX, targetY) {
    if (state.mode !== "playing") return;

    // Kalan şişe hakkına göre rastgele Efes Tombul veya Stella seç
    const canEfes = state.efesAmmo > 0;
    const canStella = state.stellaAmmo > 0;
    if (!canEfes && !canStella) return;

    let bottleType;
    if (canEfes && canStella) {
      bottleType = Math.random() < 0.5 ? "efes" : "stella";
    } else {
      bottleType = canEfes ? "efes" : "stella";
    }

    if (bottleType === "efes") {
      state.efesAmmo--;
    } else {
      state.stellaAmmo--;
    }
    triggerAmmoPop(bottleType);
    updateHUD();

    SoundEngine.ensureContext();
    SoundEngine.playWhoosh();

    state.totalThrows++;

    const startX = CANVAS_W * 0.5;
    const startY = CANVAS_H * 1.04;
    const dist = Math.hypot(targetX - startX, targetY - startY);
    const arcHeight = clamp(dist * 0.24, 90, 230);

    // Yukarıdaki (uzak) hedeflere giderken perspektif gereği daha da küçülsün
    const depthFactor = clamp(targetY / CANVAS_H, 0.35, 1.0);
    const endScale = 0.24 + depthFactor * 0.18;

    state.bottles.push({
      startX,
      startY,
      targetX,
      targetY,
      arcHeight,
      elapsed: 0,
      duration: BOTTLE_FLIGHT_TIME,
      startScale: 1.08,
      endScale,
      spinDir: targetX >= startX ? 1 : -1,
      spinSpeed: 18 + Math.random() * 5,
      bottleType
    });
  }

  function resolveBottleImpact(impactX, impactY, bottleType = "stella") {
    // Yakın hedefler (y değeri daha büyük olanlar) öncelikli kontrol edilir
    const cfg = getDiffConfig();
    const sortedTargets = [...state.targets].sort((a, b) => b.zone.y - a.zone.y);
    const pad = cfg.hitPad;

    let hitTarget = null;
    for (const target of sortedTargets) {
      if (target.phase === "hit") continue;
      if (target.progress < 0.18) continue;

      const box = getTargetDrawBox(target);
      // Clip bölgesiyle kesişen görünür alan
      const visLeft = Math.max(box.rect.x, box.x) - pad;
      const visRight = Math.min(box.rect.x + box.rect.w, box.x + box.w) + pad;
      const visTop = Math.max(box.rect.y, box.y) - pad;
      const visBottom = Math.min(box.rect.y + box.rect.h, box.y + box.h) + pad;

      if (
        impactX >= visLeft &&
        impactX <= visRight &&
        impactY >= visTop &&
        impactY <= visBottom
      ) {
        hitTarget = target;
        break;
      }
    }

    if (!hitTarget) {
      // Iskalama
      state.combo = 0;
      spawnMissParticles(impactX, impactY, bottleType);
      SoundEngine.playMiss();
      updateHUD();
      return;
    }

    hitTarget.phase = "hit";
    hitTarget.hitElapsed = 0;

    if (hitTarget.type === "penalty") {
      // Ceza tabelasına vuruldu!
      state.score = Math.max(0, state.score - cfg.penaltyPoints);
      state.combo = 0;
      state.redFlashAlpha = 0.42;

      SoundEngine.playBuzzer();
      triggerShake(13, 0.28);
      spawnHitParticles(impactX, impactY, true);
      addFloatingText(impactX, impactY - 12, `-${cfg.penaltyPoints} YASAK!`, "#ff4757", 1.25);
      updateHUD();
      return;
    }

    // Normal hedef vuruldu!
    state.totalHits++;
    state.combo++;

    const multiplier = Math.min(state.combo, 10);
    const gained = Math.round(hitTarget.zone.points * multiplier * cfg.scoreMult);
    state.score += gained;

    if (state.score > state.highScore) {
      state.highScore = state.score;
      saveHighScore(state.highScore);
    }

    SoundEngine.playGlassHit();
    triggerShake(9, 0.2);
    spawnHitParticles(impactX, impactY, false, bottleType);

    // Skor + motivasyon / kombo yazısı
    addFloatingText(impactX, impactY - 10, `+${gained}`, "#ffcb3b", 1.15);
    if (state.combo >= 2) {
      addFloatingText(impactX, impactY - 56, `KOMBO x${multiplier}!`, "#4de3ff", 1.0);
    } else if (hitTarget.zone.points >= 20) {
      addFloatingText(impactX, impactY - 54, "TAM İSABET!", "#2ee57a", 1.05);
    } else if (Math.random() < 0.45) {
      addFloatingText(impactX, impactY - 52, "TAM İSABET!", "#2ee57a", 0.98);
    }

    triggerComboPop();
    updateHUD();
  }

  // =========================================================================
  // OYUN AKIŞI (BAŞLAT / BİTİR)
  // =========================================================================
  function startGame() {
    SoundEngine.ensureContext();

    state.mode = "playing";
    state.score = 0;
    state.combo = 0;
    state.timeLeft = ROUND_DURATION;
    state.totalThrows = 0;
    state.totalHits = 0;
    state.efesAmmo = INITIAL_EFES_AMMO;
    state.stellaAmmo = INITIAL_STELLA_AMMO;
    state.spawnCooldown = 0.35;
    state.lastZoneId = -1;
    state.frenzyShown = false;

    state.targets = [];
    state.bottles = [];
    state.particles = [];
    state.floatingTexts = [];
    state.shakeTime = 0;
    state.redFlashAlpha = 0;

    screenStart.classList.add("hidden");
    screenGameover.classList.add("hidden");
    newRecordBadge.classList.add("hidden");

    updateHUD();
  }

  function endGame(reasonTitle = "SÜRE BİTTİ!") {
    state.mode = "gameover";
    state.targets = [];
    state.bottles = [];

    if (gameoverTitleEl) {
      gameoverTitleEl.textContent = reasonTitle;
    }

    SoundEngine.playTimeUpBell();

    const previousHigh = loadHighScore();
    const isNewRecord = state.score > 0 && state.score >= state.highScore && state.score > previousHigh;
    if (state.score >= state.highScore) {
      state.highScore = state.score;
      saveHighScore(state.highScore);
    }

    const accuracy =
      state.totalThrows > 0
        ? Math.round((state.totalHits / state.totalThrows) * 100)
        : 0;

    finalScoreEl.textContent = state.score;
    finalHighscoreEl.textContent = state.highScore;
    finalAccuracyEl.textContent = `${accuracy}%`;

    if (isNewRecord || (state.score > 0 && state.score === state.highScore && previousHigh === 0)) {
      newRecordBadge.classList.remove("hidden");
    } else {
      newRecordBadge.classList.add("hidden");
    }

    updateHUD();
    screenGameover.classList.remove("hidden");

    // Skoru sıralamaya kaydet ve Top 10'u göster
    const entry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: getPlayerName(),
      diff: state.difficulty === "ultra" ? "ULTURA" : getDiffConfig().label,
      score: state.score,
      accuracy,
      ts: Date.now()
    };
    submitScoreToLeaderboard(entry).then((list) => {
      renderLeaderboardList(gameoverLeaderboardEl, list, entry.id);
    });
  }

  // =========================================================================
  // KALİBRASYON MODU (D TUŞU — SÜRÜKLE & BOYUTLANDIR + KONSOLA JSON YAZ)
  // =========================================================================
  const HANDLE_SIZE = 20;

  function logCalibrationJSON() {
    const exported = spawnZones.map((z) => ({
      id: z.id,
      name: z.name,
      x: Number(z.x.toFixed(3)),
      y: Number(z.y.toFixed(3)),
      w: Number(z.w.toFixed(3)),
      h: Number(z.h.toFixed(3)),
      points: z.points
    }));
    console.log("📍 Güncel Spawn Zones JSON:\n" + JSON.stringify(exported, null, 2));
  }

  function toggleCalibrationMode() {
    state.calibrationMode = !state.calibrationMode;
    state.dragInfo = null;
    calibrationBanner.classList.toggle("hidden", !state.calibrationMode);
    canvas.style.cursor = state.calibrationMode ? "grab" : "crosshair";

    if (state.calibrationMode) {
      logCalibrationJSON();
    }
  }

  function handleCalibrationPointerDown(cx, cy) {
    // Üstten alta doğru kontrol et
    for (let i = spawnZones.length - 1; i >= 0; i--) {
      const zone = spawnZones[i];
      const rect = getZoneRect(zone);

      // Sağ-alt boyutlandırma tutamacı kontrolü
      const hx = rect.x + rect.w;
      const hy = rect.y + rect.h;
      if (Math.abs(cx - hx) <= HANDLE_SIZE && Math.abs(cy - hy) <= HANDLE_SIZE) {
        state.dragInfo = {
          zone,
          action: "resize",
          startX: cx,
          startY: cy,
          origX: zone.x,
          origY: zone.y,
          origW: zone.w,
          origH: zone.h
        };
        canvas.style.cursor = "nwse-resize";
        return;
      }

      // Kutu içi sürükleme kontrolü
      if (cx >= rect.x && cx <= rect.x + rect.w && cy >= rect.y && cy <= rect.y + rect.h) {
        state.dragInfo = {
          zone,
          action: "move",
          startX: cx,
          startY: cy,
          origX: zone.x,
          origY: zone.y,
          origW: zone.w,
          origH: zone.h
        };
        canvas.style.cursor = "grabbing";
        return;
      }
    }
  }

  function handleCalibrationPointerMove(cx, cy) {
    if (!state.dragInfo) {
      // Hover imleç geri bildirimi
      let cursor = "default";
      for (let i = spawnZones.length - 1; i >= 0; i--) {
        const rect = getZoneRect(spawnZones[i]);
        if (
          Math.abs(cx - (rect.x + rect.w)) <= HANDLE_SIZE &&
          Math.abs(cy - (rect.y + rect.h)) <= HANDLE_SIZE
        ) {
          cursor = "nwse-resize";
          break;
        }
        if (cx >= rect.x && cx <= rect.x + rect.w && cy >= rect.y && cy <= rect.y + rect.h) {
          cursor = "grab";
          break;
        }
      }
      canvas.style.cursor = cursor;
      return;
    }

    const { zone, action, startX, startY, origX, origY, origW, origH } = state.dragInfo;
    const dx = (cx - startX) / CANVAS_W;
    const dy = (cy - startY) / CANVAS_H;

    if (action === "move") {
      zone.x = clamp(origX + dx, 0.02, 0.98);
      zone.y = clamp(origY + dy, 0.08, 1.05);
    } else if (action === "resize") {
      // Sol-üst köşeyi sabit tutup sağ-altı genişlet
      const newW = clamp(origW + dx, 0.05, 0.45);
      const newH = clamp(origH + dy, 0.08, 0.55);
      const origLeft = origX - origW / 2;
      const origTop = origY - origH;
      zone.w = newW;
      zone.h = newH;
      zone.x = clamp(origLeft + newW / 2, 0.02, 0.98);
      zone.y = clamp(origTop + newH, 0.08, 1.05);
    }

    logCalibrationJSON();
  }

  function handleCalibrationPointerUp() {
    if (state.dragInfo) {
      state.dragInfo = null;
      canvas.style.cursor = "grab";
      logCalibrationJSON();
    }
  }

  // =========================================================================
  // GÜNCELLEME DÖNGÜSÜ (UPDATE)
  // =========================================================================
  function update(dt) {
    // Ekran sarsıntısı ve kırmızı flaş
    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt);
      if (state.shakeTime === 0) state.shakeIntensity = 0;
    }
    if (state.redFlashAlpha > 0) {
      state.redFlashAlpha = Math.max(0, state.redFlashAlpha - dt * 1.4);
    }

    // Partiküller
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        state.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
    }

    // Uçuşan yazılar
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.age += dt;
      if (ft.age >= ft.life) {
        state.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y -= 78 * dt;
    }

    // Sadece oyun aktifken (ve kalibrasyon kapalıyken) süre & spawn ilerler
    if (state.mode !== "playing" || state.calibrationMode) {
      return;
    }

    // Süre geri sayımı
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      endGame();
      return;
    }
    updateHUD();

    // Hedef spawn zamanlayıcısı
    const cfg = getDiffConfig();
    const isFrenzy = state.timeLeft <= FRENZY_THRESHOLD;
    const maxConcurrent = isFrenzy ? cfg.maxFrenzy : cfg.maxNormal;

    state.spawnCooldown -= dt;
    if (state.spawnCooldown <= 0 && state.targets.length < maxConcurrent) {
      spawnTarget();
      if (isFrenzy) {
        state.spawnCooldown = cfg.cooldownFrenzyMin + Math.random() * cfg.cooldownFrenzyVar;
      } else {
        state.spawnCooldown = cfg.cooldownNormalMin + Math.random() * cfg.cooldownNormalVar;
      }
    }

    // Hedef animasyonları
    for (let i = state.targets.length - 1; i >= 0; i--) {
      const t = state.targets[i];
      if (t.phase === "rising") {
        t.timer += dt;
        const p = clamp(t.timer / t.riseDuration, 0, 1);
        t.progress = clamp(easeOutBack(p), 0, 1.06);
        if (p >= 1) {
          t.phase = "staying";
          t.timer = 0;
          t.progress = 1;
        }
      } else if (t.phase === "staying") {
        t.timer += dt;
        t.progress = 1;
        if (t.timer >= t.stayDuration) {
          t.phase = "falling";
          t.timer = 0;
        }
      } else if (t.phase === "falling") {
        t.timer += dt;
        const p = clamp(t.timer / t.fallDuration, 0, 1);
        t.progress = 1 - easeInCubic(p);
        if (p >= 1) {
          state.targets.splice(i, 1);
        }
      } else if (t.phase === "hit") {
        t.hitElapsed += dt;
        if (t.hitElapsed >= HIT_DISPLAY_TIME) {
          state.targets.splice(i, 1);
        }
      }
    }

    // Fırlatılan şişeler
    for (let i = state.bottles.length - 1; i >= 0; i--) {
      const b = state.bottles[i];
      b.elapsed += dt;
      if (b.elapsed >= b.duration) {
        resolveBottleImpact(b.targetX, b.targetY, b.bottleType);
        state.bottles.splice(i, 1);
      }
    }

    // Tüm şişeler bittiyse ve son fırlatılan şişe de hedefine ulaştıysa turu bitir
    if (
      state.mode === "playing" &&
      state.efesAmmo <= 0 &&
      state.stellaAmmo <= 0 &&
      state.bottles.length === 0
    ) {
      endGame("ŞİŞELER BİTTİ!");
      return;
    }
  }

  // =========================================================================
  // ÇİZİM DÖNGÜSÜ (RENDER)
  // =========================================================================
  function render() {
    ctx.save();
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Ekran sarsıntısı uygula
    if (state.shakeTime > 0 && state.shakeDuration > 0) {
      const decay = state.shakeTime / state.shakeDuration;
      const sx = (Math.random() - 0.5) * 2 * state.shakeIntensity * decay;
      const sy = (Math.random() - 0.5) * 2 * state.shakeIntensity * decay;
      ctx.translate(sx, sy);
    }

    // 1) Arka plan (16:9)
    if (assets.bg) {
      ctx.drawImage(assets.bg, 0, 0, CANVAS_W, CANVAS_H);
    } else {
      ctx.fillStyle = "#16241d";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    // 2) Maskeli / Clip'li Hedefler (arkadan öne doğru çizim)
    const drawOrder = [...state.targets].sort((a, b) => a.zone.y - b.zone.y);
    for (const target of drawOrder) {
      const box = getTargetDrawBox(target);
      ctx.save();
      ctx.beginPath();
      ctx.rect(box.rect.x, box.rect.y, box.rect.w, box.rect.h);
      ctx.clip();

      if (box.img) {
        ctx.drawImage(box.img, box.x, box.y, box.w, box.h);
      } else {
        // Görsel yüklenemediyse yedek şekil
        ctx.fillStyle = target.type === "penalty" ? "#e11d48" : "#22c55e";
        ctx.fillRect(box.x, box.y, box.w, box.h);
      }

      ctx.restore();
    }

    // 3) Uçan Bira Şişeleri (parabolik yay + dönme + perspektif küçülme)
    for (const b of state.bottles) {
      const t = clamp(b.elapsed / b.duration, 0, 1);
      const x = b.startX + (b.targetX - b.startX) * t;
      const linearY = b.startY + (b.targetY - b.startY) * t;
      const arcOffset = 4 * b.arcHeight * t * (1 - t);
      const y = linearY - arcOffset;

      const scale = b.startScale + (b.endScale - b.startScale) * t;
      const angle = b.spinDir * b.spinSpeed * b.elapsed;
      const size = 210 * scale;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      const bottleImg =
        b.bottleType === "efes"
          ? assets.bottleEfes || assets.bottle
          : assets.bottleStella || assets.bottle;

      if (bottleImg) {
        ctx.drawImage(bottleImg, -size / 2, -size / 2, size, size);
      } else {
        ctx.fillStyle = b.bottleType === "efes" ? "#b45309" : "#15803d";
        ctx.fillRect(-size * 0.2, -size * 0.5, size * 0.4, size);
      }
      ctx.restore();
    }

    // 4) Partiküller (bira köpüğü + yeşil cam parçacıkları)
    for (const p of state.particles) {
      const alpha = clamp(1 - p.age / p.life, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;

      if (p.shape === "circle") {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (0.65 + 0.35 * alpha), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(p.rotation);
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.75, p.size * 0.65);
        ctx.lineTo(-p.size * 0.7, p.size * 0.45);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 5) Yukarı Süzülen Skor / Uyarı Yazıları
    for (const ft of state.floatingTexts) {
      const progress = clamp(ft.age / ft.life, 0, 1);
      const alpha = progress < 0.7 ? 1 : 1 - (progress - 0.7) / 0.3;
      const pop = progress < 0.15 ? 0.8 + (progress / 0.15) * 0.3 : 1.05;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ft.x, ft.y);
      ctx.scale(ft.scale * pop, ft.scale * pop);
      ctx.font = '900 38px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 7;
      ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }

    // 6) Ceza kırmızı ekran flaşı
    if (state.redFlashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 35, 55, ${state.redFlashAlpha})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    // 7) Kalibrasyon Modu Çerçeveleri (D tuşu)
    if (state.calibrationMode) {
      renderCalibrationOverlay();
    }

    ctx.restore();
  }

  function renderCalibrationOverlay() {
    for (const zone of spawnZones) {
      const rect = getZoneRect(zone);
      const isSelected = state.dragInfo && state.dragInfo.zone.id === zone.id;

      ctx.save();
      // Yarı saydam kırmızı dolgu
      ctx.fillStyle = isSelected ? "rgba(239, 68, 68, 0.32)" : "rgba(239, 68, 68, 0.18)";
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

      // Kırmızı çerçeve
      ctx.strokeStyle = isSelected ? "#fef08a" : "#ff3b3b";
      ctx.lineWidth = isSelected ? 4 : 3;
      ctx.setLineDash([10, 6]);
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      ctx.setLineDash([]);

      // Numara ve isim etiketi
      const label = `#${zone.id} (${zone.points}p)`;
      ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
      const tw = ctx.measureText(label).width + 16;
      ctx.fillStyle = "rgba(185, 28, 28, 0.94)";
      ctx.fillRect(rect.x, rect.y - 32, tw, 30);

      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(label, rect.x + 8, rect.y - 17);

      // Sağ-alt boyutlandırma tutamacı
      ctx.fillStyle = "#fef08a";
      ctx.strokeStyle = "#991b1b";
      ctx.lineWidth = 2;
      ctx.fillRect(
        rect.x + rect.w - HANDLE_SIZE / 2,
        rect.y + rect.h - HANDLE_SIZE / 2,
        HANDLE_SIZE,
        HANDLE_SIZE
      );
      ctx.strokeRect(
        rect.x + rect.w - HANDLE_SIZE / 2,
        rect.y + rect.h - HANDLE_SIZE / 2,
        HANDLE_SIZE,
        HANDLE_SIZE
      );
      ctx.restore();
    }
  }

  // =========================================================================
  // OLAY DİNLEYİCİLERİ (FARE, DOKUNMATİK, KLAVYE, BUTONLAR)
  // =========================================================================
  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const { x, y } = getCanvasCoords(e.clientX, e.clientY);

    if (state.calibrationMode) {
      canvas.setPointerCapture(e.pointerId);
      handleCalibrationPointerDown(x, y);
      return;
    }

    if (state.mode === "playing") {
      throwBottle(x, y);
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!state.calibrationMode) return;
    const { x, y } = getCanvasCoords(e.clientX, e.clientY);
    handleCalibrationPointerMove(x, y);
  });

  canvas.addEventListener("pointerup", (e) => {
    if (!state.calibrationMode) return;
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    handleCalibrationPointerUp();
  });

  canvas.addEventListener("pointercancel", () => {
    if (state.calibrationMode) {
      handleCalibrationPointerUp();
    }
  });

  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "d" || e.key === "D") {
      toggleCalibrationMode();
    }
  });

  diffButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      setDifficulty(btn.dataset.diff);
    });
  });

  if (btnOpenLeaderboard) {
    btnOpenLeaderboard.addEventListener("click", (e) => {
      e.stopPropagation();
      screenLeaderboard.classList.remove("hidden");
      fetchLeaderboard().then((list) => renderLeaderboardList(modalLeaderboardEl, list));
    });
  }

  if (btnCloseLeaderboard) {
    btnCloseLeaderboard.addEventListener("click", (e) => {
      e.stopPropagation();
      screenLeaderboard.classList.add("hidden");
    });
  }

  btnPlay.addEventListener("click", (e) => {
    e.stopPropagation();
    startGame();
  });

  btnReplay.addEventListener("click", (e) => {
    e.stopPropagation();
    startGame();
  });

  if (btnBackMenu) {
    btnBackMenu.addEventListener("click", (e) => {
      e.stopPropagation();
      state.mode = "start";
      screenGameover.classList.add("hidden");
      screenStart.classList.remove("hidden");
    });
  }

  btnSound.addEventListener("click", (e) => {
    e.stopPropagation();
    const next = !SoundEngine.isEnabled();
    SoundEngine.setEnabled(next);
    if (next) {
      SoundEngine.ensureContext();
    }
    soundIcon.textContent = next ? "🔊" : "🔇";
    btnSound.classList.toggle("muted", !next);
  });

  if (btnFullscreen) {
    btnFullscreen.addEventListener("click", async (e) => {
      e.stopPropagation();
      try {
        if (!document.fullscreenElement) {
          const targetEl = document.documentElement;
          if (targetEl.requestFullscreen) {
            await targetEl.requestFullscreen();
          } else if (targetEl.webkitRequestFullscreen) {
            await targetEl.webkitRequestFullscreen();
          }
          if (screen.orientation && screen.orientation.lock) {
            await screen.orientation.lock("landscape").catch(() => {});
          }
        } else {
          if (document.exitFullscreen) {
            await document.exitFullscreen();
          } else if (document.webkitExitFullscreen) {
            await document.webkitExitFullscreen();
          }
        }
      } catch {
        // Bazı tarayıcılar (iOS Safari) tam ekran / yön kilidini desteklemez
      }
    });
  }

  // =========================================================================
  // ANA DÖNGÜ (REQUESTANIMATIONFRAME)
  // =========================================================================
  let lastTime = 0;

  function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  // Başlatma
  restorePlayerName();
  setDifficulty(state.difficulty);
  updateLeaderboardBadges();
  updateHUD();
  loadAllAssets().then(() => {
    requestAnimationFrame(gameLoop);
  });
})();
