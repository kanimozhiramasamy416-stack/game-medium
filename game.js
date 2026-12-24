/**
 * Eclipse Micrometer - Phases 11-19: Observatory Challenges
 * Calibration, campaign progression, audio, pause/settings, and responsive controls.
 */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("start-btn");
const statusText = document.getElementById("status-text");
const fpsText = document.getElementById("fps-text");
const micrometerText = document.getElementById("micrometer-text");
const scoreText = document.getElementById("score-text");
const timerText = document.getElementById("timer-text");
const livesText = document.getElementById("lives-text");
const levelText = document.getElementById("level-text");
const alignmentText = document.getElementById("alignment-text");
const tutorialText = document.getElementById("tutorial-text");
const overlayEyebrow = document.getElementById("overlay-eyebrow");
const overlayTitle = document.getElementById("overlay-title");
const overlayTagline = document.getElementById("overlay-tagline");
const instructionsTitle = document.getElementById("instructions-title");
const instructionsList = document.getElementById("instructions-list");
const lessonTitle = document.getElementById("lesson-title");
const levelMenu = document.getElementById("level-menu");
const levelSelectBtn = document.getElementById("level-select-btn");
const levelSelectScreen = document.getElementById("level-select-screen");
const levelSelectList = document.getElementById("level-select-list");
const levelSelectBackBtn = document.getElementById("level-select-back-btn");
const settingsScreen = document.getElementById("settings-screen");
const settingsBtn = document.getElementById("settings-btn");
const settingsBackBtn = document.getElementById("settings-back-btn");
const musicToggle = document.getElementById("music-toggle");
const effectsToggle = document.getElementById("effects-toggle");
const musicVolumeSlider = document.getElementById("music-volume-slider");
const effectsVolumeSlider = document.getElementById("effects-volume-slider");
const musicVolumeValue = document.getElementById("music-volume-value");
const effectsVolumeValue = document.getElementById("effects-volume-value");
const gameActions = document.getElementById("game-actions");
const touchControls = document.getElementById("touch-controls");
const pauseBtn = document.getElementById("pause-btn");
const restartGameBtn = document.getElementById("restart-game-btn");
const overlayRestartBtn = document.getElementById("overlay-restart-btn");
const homeBtn = document.getElementById("home-btn");

const audio = {
  context: null,
  musicGain: null,
  effectsGain: null,
  musicTimer: null,
  musicIndex: 0,
  musicMuted: false,
  effectsMuted: false,
  musicVolume: Number(musicVolumeSlider.value),
  effectsVolume: Number(effectsVolumeSlider.value),
  paused: false,
  unavailable: false,
  lastMicrometerSound: 0,
  lastMarbleSound: 0,

  initialize() {
    if (this.unavailable) return false;
    if (this.context) return true;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      musicToggle.disabled = true;
      effectsToggle.disabled = true;
      musicVolumeSlider.disabled = true;
      effectsVolumeSlider.disabled = true;
      console.warn("Web Audio is not available in this browser.");
      this.unavailable = true;
      return false;
    }

    try {
      this.context = new AudioContextConstructor();
      this.musicGain = this.context.createGain();
      this.effectsGain = this.context.createGain();
      this.musicGain.connect(this.context.destination);
      this.effectsGain.connect(this.context.destination);
      this.applyLevels();
      return true;
    } catch (error) {
      console.error("Unable to initialize game audio.", error);
      musicToggle.disabled = true;
      effectsToggle.disabled = true;
      musicVolumeSlider.disabled = true;
      effectsVolumeSlider.disabled = true;
      this.unavailable = true;
      return false;
    }
  },

  ensureStarted() {
    if (!this.initialize()) return;
    if (this.context.state === "suspended") {
      this.context.resume().catch((error) => {
        console.error("Unable to resume game audio.", error);
      });
    }
    if (this.musicTimer !== null) return;

    [110, 164.81].forEach((frequency, index) => {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.value = index === 0 ? 0.018 : 0.01;
      oscillator.connect(gain);
      gain.connect(this.musicGain);
      oscillator.start();
    });
    this.playMusicNote();
    this.musicTimer = window.setInterval(() => this.playMusicNote(), 1350);
  },

  playMusicNote() {
    if (!this.context || this.musicMuted || this.musicVolume <= 0) return;
    const notes = [220, 261.63, 329.63, 392, 329.63, 293.66];
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = notes[this.musicIndex % notes.length];
    this.musicIndex += 1;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.035, now + 0.18);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    oscillator.connect(envelope);
    envelope.connect(this.musicGain);
    oscillator.start(now);
    oscillator.stop(now + 1.25);
  },

  applyLevels() {
    if (this.context) {
      this.musicGain.gain.setTargetAtTime(
        this.musicMuted || this.paused ? 0 : this.musicVolume,
        this.context.currentTime,
        0.035
      );
      this.effectsGain.gain.setTargetAtTime(
        this.effectsMuted ? 0 : this.effectsVolume,
        this.context.currentTime,
        0.035
      );
    }
    musicToggle.textContent = this.musicMuted ? "Music Off" : "Music On";
    effectsToggle.textContent = this.effectsMuted ? "Effects Off" : "Effects On";
    musicToggle.setAttribute("aria-pressed", `${this.musicMuted}`);
    effectsToggle.setAttribute("aria-pressed", `${this.effectsMuted}`);
  },

  setMusicVolume(value) {
    this.musicVolume = value;
    musicVolumeValue.textContent = `${Math.round(value * 100)}%`;
    if (value > 0) this.ensureStarted();
    this.applyLevels();
  },

  setEffectsVolume(value) {
    this.effectsVolume = value;
    effectsVolumeValue.textContent = `${Math.round(value * 100)}%`;
    if (value > 0) this.ensureStarted();
    this.applyLevels();
  },

  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    if (!this.musicMuted) this.ensureStarted();
    this.applyLevels();
  },

  toggleEffects() {
    this.effectsMuted = !this.effectsMuted;
    if (!this.effectsMuted) this.ensureStarted();
    this.applyLevels();
  },

  setPaused(paused) {
    this.paused = paused;
    this.applyLevels();
  },

  playTone(frequency, duration, peak, type = "sine", endFrequency = frequency, delay = 0) {
    if (!this.context || this.effectsMuted || this.effectsVolume <= 0) return;
    const now = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.linearRampToValueAtTime(endFrequency, now + duration);
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(peak, now + Math.min(0.012, duration / 3));
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(this.effectsGain);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.01);
  },

  playButton() {
    this.playTone(620, 0.055, 0.045, "triangle", 480);
  },

  playStep(speed) {
    this.playTone(150 + Math.min(speed, 260) * 0.12, 0.07, 0.035, "triangle", 110);
  },

  playMicrometer(direction) {
    if (!this.context || this.context.currentTime - this.lastMicrometerSound < 0.075) return;
    this.lastMicrometerSound = this.context.currentTime;
    this.playTone(820, 0.045, 0.035, "triangle", 820 + direction * 220);
  },

  playMarbleRoll(speed) {
    if (!this.context || this.context.currentTime - this.lastMarbleSound < 0.24) return;
    this.lastMarbleSound = this.context.currentTime;
    this.playTone(190 + Math.min(speed, 400) * 0.55, 0.09, 0.035, "sine", 230);
  },

  playAlignment() {
    this.playTone(660, 0.16, 0.055, "sine", 880);
  },

  playCompletion() {
    [523.25, 659.25, 783.99].forEach((frequency, index) => {
      this.playTone(frequency, 0.36, 0.06, "sine", frequency, index * 0.14);
    });
  },
};

const LEVELS = [
  { number: 1, title: "Beginner Observatory" },
  { number: 2, title: "Split Lane Challenges" },
  { number: 3, title: "Moving Bridge Challenge" },
  { number: 4, title: "Advanced Observatory" },
  { number: 5, title: "Final Eclipse Challenges" },
];
const LEVEL_SCORE_BASELINES = [0, 100, 300, 600, 1000];
const LEVEL_PROGRESS_KEY = "eclipseMicrometerMaxUnlockedLevel";

function loadMaxUnlockedLevel() {
  try {
    const savedProgress = window.localStorage.getItem(LEVEL_PROGRESS_KEY);
    if (savedProgress === null) return 1;
    const level = Number(savedProgress);
    if (Number.isInteger(level) && level >= 1 && level <= LEVELS.length) return level;
    console.warn("Ignoring invalid saved campaign progress.");
  } catch (error) {
    console.error("Unable to load saved campaign progress.", error);
  }
  return 1;
}

function saveMaxUnlockedLevel() {
  try {
    window.localStorage.setItem(LEVEL_PROGRESS_KEY, `${game.maxUnlockedLevel}`);
  } catch (error) {
    console.error("Unable to save campaign progress.", error);
  }
}

const GAME_STATE = {
  START: "START",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  GAME_OVER: "GAME_OVER",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  VICTORY: "VICTORY",
};

const game = {
  state: GAME_STATE.START,
  lastTime: 0,
  fpsTimer: 0,
  frameCount: 0,
  keys: new Set(),
  player: {
    x: canvas.width * 0.32,
    y: canvas.height * 0.84,
    vx: 0,
    vy: 0,
    radius: 14,
    maxSpeed: 260,
    accel: 1800,
    friction: 10,
    facing: -Math.PI / 2,
  },
  micrometers: [{
    x: canvas.width - 88,
    y: canvas.height - 88,
    radius: 52,
    angle: 0,
    targetAngle: 0,
    rotateSpeed: 2.6,
    isDragging: false,
    lastPointerAngle: 0,
    targetValue: 4,
    aligned: false,
  }],
  activeLane: 0,
  bridges: [{
    x: canvas.width / 2,
    y: canvas.height * 0.52,
    length: 230,
    thickness: 14,
    angle: 0,
    direction: 1,
    lane: 0,
  }],
  marbles: [
    { lane: 0, x: canvas.width / 2 + 70, y: canvas.height * 0.48, vx: 0, vy: 0, radius: 11, rot: 0, collected: false },
  ],
  score: 0,
  level: 1,
  maxUnlockedLevel: loadMaxUnlockedLevel(),
  animationTime: 0,
  footstepTimer: 0,
  particles: [],
  timeLeft: 120,
  lives: 3,
  lifeCooldown: 0,
  stationReached: false,
  stationUnlocked: [],
  consoleStations: [],
  sentries: [],
  isDetected: false,
  warningTimer: 0,
  station: { x: canvas.width / 2, y: canvas.height * 0.84, radius: 25 },
  eclipse: {
    phase: 0,
    speed: 0.14,
    shadowX: canvas.width * 0.25,
    shadowY: canvas.height * 0.45,
    umbraRadius: 85,
    penumbraRadius: 210,
  },
  timing: {
    phase: 0,
    period: 8,
    openDuration: 2.6,
    windowOpen: false,
    secondsToChange: 0,
  },
  stars: Array.from({ length: 75 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * (canvas.height * 0.55),
    r: Math.random() * 1.6 + 0.4,
    alpha: Math.random() * 0.65 + 0.25,
  })),
};

function loseLife() {
  if (game.lifeCooldown > 0 || game.state !== GAME_STATE.PLAYING) return;
  game.lives = Math.max(0, game.lives - 1);
  game.lifeCooldown = 1.5;
  livesText.textContent = `Lives: ${game.lives}`;
  if (game.lives <= 0) {
    setState(GAME_STATE.GAME_OVER);
  }
}

function setState(nextState) {
  game.state = nextState;
  levelMenu.hidden = false;
  levelSelectScreen.hidden = true;
  settingsScreen.hidden = true;
  levelSelectBtn.hidden = nextState === GAME_STATE.PLAYING || nextState === GAME_STATE.PAUSED;
  settingsBtn.hidden = nextState === GAME_STATE.PLAYING;
  gameActions.hidden = nextState !== GAME_STATE.PLAYING;
  touchControls.hidden = nextState !== GAME_STATE.PLAYING;
  const canReturnHome = [
    GAME_STATE.PAUSED,
    GAME_STATE.GAME_OVER,
    GAME_STATE.LEVEL_COMPLETE,
    GAME_STATE.VICTORY,
  ].includes(nextState);
  homeBtn.hidden = !canReturnHome;
  overlayRestartBtn.hidden = !canReturnHome;
  statusText.textContent =
    nextState === GAME_STATE.PLAYING
      ? "Playing"
      : nextState === GAME_STATE.PAUSED
      ? "Paused"
      : nextState === GAME_STATE.GAME_OVER
      ? game.lives <= 0
        ? "Game Over"
        : "Time Up"
      : nextState === GAME_STATE.LEVEL_COMPLETE
      ? "Level Complete!"
      : nextState === GAME_STATE.VICTORY
      ? "Victory!"
      : "Ready";
  audio.setPaused(nextState === GAME_STATE.PAUSED);

  if (nextState === GAME_STATE.PAUSED) {
    game.keys.clear();
    overlayEyebrow.textContent = "OBSERVATORY PAUSED";
    overlayTitle.textContent = "Take a Breather";
    overlayTagline.textContent = "The challenge is paused. Resume when you are ready.";
    instructionsTitle.textContent = "Pause menu";
    instructionsList.innerHTML = `
      <li>Resume your current level, restart it, or adjust your audio settings.</li>
      <li>Use the <strong>Home</strong> button to return to the main menu.</li>`;
  }

  if (nextState === GAME_STATE.PLAYING) {
    overlay.classList.add("hidden");
    overlay.classList.remove("victory");
    pauseBtn.focus();
  } else {
    overlay.classList.remove("hidden");
    overlay.classList.toggle("victory", nextState === GAME_STATE.VICTORY);
    startBtn.textContent =
      nextState === GAME_STATE.PAUSED
        ? "Resume Game"
        : nextState === GAME_STATE.VICTORY
        ? "Replay Final Level"
        : nextState === GAME_STATE.LEVEL_COMPLETE
        ? game.level === 1
          ? "Start Level 2"
          : game.level === 2
          ? "Start Level 3"
          : game.level === 3
          ? "Start Level 4"
          : game.level === 4
          ? "Start Level 5"
          : "Play Level 5 Again"
        : nextState === GAME_STATE.GAME_OVER
        ? `Play Again (Score: ${game.score})`
        : "Start Level 1";
  }
  if (canReturnHome) startBtn.focus();
}

function renderLevelSelect() {
  levelSelectList.textContent = "";
  LEVELS.forEach((level) => {
    const unlocked = level.number <= game.maxUnlockedLevel;
    const button = document.createElement("button");
    const name = document.createElement("span");
    const status = document.createElement("span");

    button.type = "button";
    button.className = "level-select-item";
    button.disabled = !unlocked;
    button.setAttribute(
      "aria-label",
      `Level ${level.number}, ${level.title}, ${unlocked ? "unlocked" : "locked"}`
    );
    name.className = "level-select-name";
    name.textContent = `Level ${level.number} · ${level.title}`;
    status.className = "level-select-status";
    status.textContent = unlocked ? "UNLOCKED" : "LOCKED";
    button.append(name, status);
    if (unlocked) {
      button.addEventListener("click", () => {
        startLevel(level.number);
      });
    }
    levelSelectList.append(button);
  });
}

function showLevelSelect() {
  renderLevelSelect();
  levelMenu.hidden = true;
  levelSelectScreen.hidden = false;
}

function unlockNextLevel() {
  if (game.level >= LEVELS.length || game.level < game.maxUnlockedLevel) return;
  game.maxUnlockedLevel = game.level + 1;
  saveMaxUnlockedLevel();
  renderLevelSelect();
}

function setOverlayContent(level) {
  if (level === 2) {
    overlayEyebrow.textContent = "PHASE 12 • LEVEL 2";
    overlayTitle.textContent = "Split Lane Challenges";
    overlayTagline.textContent = "Calibrate both bridge lanes and guide both marbles into their trays before time runs out.";
    instructionsTitle.textContent = "Two lanes, two targets";
    instructionsList.innerHTML = `
      <li>1. Select a lane with <span class="key">Tab</span> or click its dial.</li>
      <li>2. Adjust the selected dial with <span class="key">Q</span> / <span class="key">E</span> or drag it.</li>
      <li>3. Set the left lane to <strong>-4.0 µm</strong> and the right lane to <strong>+6.0 µm</strong>.</li>
      <li>Keep both readings aligned until both marbles reach their trays. You have 75 seconds.</li>`;
    lessonTitle.textContent = "Level 2 objective";
    tutorialText.textContent = "Select a lane with Tab or click its dial. Calibrate left to -4.0 µm and right to +6.0 µm.";
  } else if (level === 3) {
    overlayEyebrow.textContent = "PHASE 13 • LEVEL 3";
    overlayTitle.textContent = "Moving Bridge Challenge";
    overlayTagline.textContent = "Steady the micrometer and time two marble runs while the bridge and eclipse keep moving.";
    instructionsTitle.textContent = "Time your calibration";
    instructionsList.innerHTML = `
      <li>1. Adjust the micrometer to <strong>+5.5 µm</strong> with <span class="key">Q</span> / <span class="key">E</span> or drag the dial.</li>
      <li>2. The bridge only tilts during the short <strong>eclipse window</strong>. Keep your reading aligned.</li>
      <li>3. Let both rolling marbles reach the moving tray during an open window.</li>
      <li>The bridge moves and the eclipse cycles every 8 seconds. You have 55 seconds.</li>`;
    lessonTitle.textContent = "Level 3 objective";
    tutorialText.textContent = "Set +5.5 µm, hold alignment, and guide both marbles into the tray during an eclipse window.";
  } else if (level === 4) {
    overlayEyebrow.textContent = "PHASE 14 • LEVEL 4";
    overlayTitle.textContent = "Advanced Observatory";
    overlayTagline.textContent = "Unlock three calibration consoles, align three bridges, and deliver every marble while patrols sweep the observatory.";
    instructionsTitle.textContent = "Three objectives under patrol";
    instructionsList.innerHTML = `
      <li>1. Visit all three glowing console markers with <span class="key">WASD</span> / <span class="key">Arrows</span>.</li>
      <li>2. Select consoles with <span class="key">Tab</span> or click a dial. Set targets: left <strong>-5.0 µm</strong>, center <strong>+4.0 µm</strong>, right <strong>+7.0 µm</strong>.</li>
      <li>3. Guide all three marbles into their matching trays. Avoid moving near sentries; eclipse shadow briefly muffles their hearing.</li>
      <li>Use <span class="key">Q</span> / <span class="key">E</span> or drag a dial. You have 45 seconds and 3 lives.</li>`;
    lessonTitle.textContent = "Level 4 objectives";
    tutorialText.textContent = "Visit each console, calibrate its bridge, deliver all three marbles, and avoid patrols.";
  } else if (level === 5) {
    overlayEyebrow.textContent = "PHASE 15 • LEVEL 5 • FINAL";
    overlayTitle.textContent = "Final Eclipse Challenges";
    overlayTagline.textContent = "Combine every observatory skill: unlock four consoles, calibrate four bridges, and deliver four marbles.";
    instructionsTitle.textContent = "Final observatory objectives";
    instructionsList.innerHTML = `
      <li>1. Visit each glowing console with <span class="key">WASD</span> / <span class="key">Arrows</span> to unlock its micrometer.</li>
      <li>2. Select controls with <span class="key">Tab</span> or click a dial. Calibrate to <strong>-5.0, +4.0, +7.0, and -6.0 µm</strong>.</li>
      <li>3. Guide all four marbles into their matching trays. The third bridge moves and tilts only during eclipse windows.</li>
      <li>4. Avoid four sentry patrols. Eclipse shadow muffles them briefly. You have 40 seconds and 3 lives.</li>`;
    lessonTitle.textContent = "Final level objectives";
    tutorialText.textContent = "Unlock four consoles, align all four bridges, deliver every marble, and use eclipse windows wisely.";
  } else {
    overlayEyebrow.textContent = "PHASE 11 • LEVEL 1";
    overlayTitle.textContent = "Beginner Observatory";
    overlayTagline.textContent = "Level 1: learn to move, set the micrometer, and guide one marble across the bridge.";
    instructionsTitle.textContent = "Your first calibration";
    instructionsList.innerHTML = `
      <li>1. Walk to the glowing brass marker using <span class="key">WASD</span> or <span class="key">Arrows</span>.</li>
      <li>2. Set the micrometer to <strong>+4.0 µm</strong> with <span class="key">Q</span> / <span class="key">E</span>, or drag the dial.</li>
      <li>3. Keep the dial near the target. The bridge will tilt and guide the marble into the tray.</li>
      <li>Pause or resume with <span class="key">Space</span>, <span class="key">Esc</span>, or the Pause button. If the marble misses, it resets.</li>`;
    lessonTitle.textContent = "Level 1 objective";
    tutorialText.textContent = "Walk to the glowing brass marker, then calibrate the bridge to +4.0 µm.";
  }
}

function showVictoryScreen() {
  setOverlayContent(5);
  overlayEyebrow.textContent = "PHASE 15 • CAMPAIGN COMPLETE";
  overlayTitle.textContent = "Eclipse Mastered";
  overlayTagline.textContent = "Every bridge is calibrated, every marble is safe, and the observatory is yours.";
  instructionsTitle.textContent = "Final results";
  instructionsList.innerHTML = `
    <li><strong>All four bridge targets</strong> calibrated successfully.</li>
    <li><strong>All four marbles</strong> delivered through the final eclipse.</li>
    <li>Final score: <strong>${game.score}</strong> · Time remaining: <strong>${Math.ceil(game.timeLeft)}s</strong>.</li>`;
  lessonTitle.textContent = "Campaign victory";
  tutorialText.textContent = "You completed all five observatory levels. Congratulations, chief observer!";
  setState(GAME_STATE.VICTORY);
}

function setupLevel(level) {
  game.level = level;
  game.particles.length = 0;
  game.footstepTimer = 0;
  game.activeLane = 0;
  game.player.x = canvas.width * 0.32;
  game.player.y = canvas.height * 0.84;
  game.player.vx = 0;
  game.player.vy = 0;
  game.stationReached = false;
  game.stationUnlocked = [];
  game.sentries = [];
  game.isDetected = false;
  game.warningTimer = 0;
  game.lifeCooldown = 0;

  if (level === 1) {
    game.timeLeft = 120;
    game.bridges = [{
      x: canvas.width / 2,
      y: canvas.height * 0.52,
      length: 230,
      thickness: 14,
      angle: 0,
      direction: 1,
      lane: 0,
    }];
    game.micrometers = [{
      x: canvas.width - 88,
      y: canvas.height - 88,
      radius: 52,
      angle: 0,
      targetAngle: 0,
      rotateSpeed: 2.6,
      isDragging: false,
      lastPointerAngle: 0,
      targetValue: 4,
      aligned: false,
    }];
    game.marbles = [{
      lane: 0,
      x: canvas.width / 2 + 70,
      y: canvas.height * 0.48,
      vx: 0,
      vy: 0,
      radius: 11,
      rot: 0,
      collected: false,
    }];
    scoreText.textContent = "0";
  } else if (level === 2) {
    game.timeLeft = 75;
    game.bridges = [-1, 1].map((direction, lane) => ({
      x: canvas.width / 2 + direction * 150,
      y: canvas.height * 0.53,
      length: 190,
      thickness: 14,
      angle: 0,
      direction,
      lane,
    }));
    game.micrometers = [-1, 1].map((direction, lane) => ({
      x: lane === 0 ? 230 : 570,
      y: canvas.height - 82,
      radius: 43,
      angle: 0,
      targetAngle: 0,
      rotateSpeed: 2.6,
      isDragging: false,
      lastPointerAngle: 0,
      targetValue: lane === 0 ? -4 : 6,
      aligned: false,
      lane,
    }));
    game.marbles = game.bridges.map((bridge, lane) => ({
      lane,
      x: bridge.x + bridge.direction * 50,
      y: bridge.y - 40,
      vx: 0,
      vy: 0,
      radius: 11,
      rot: 0,
      collected: false,
    }));
    game.score = Math.max(game.score, 100);
  } else if (level === 3) {
    game.timeLeft = 55;
    game.bridges = [{
      x: canvas.width / 2,
      baseX: canvas.width / 2,
      y: canvas.height * 0.52,
      length: 180,
      thickness: 14,
      angle: 0,
      direction: 1,
      lane: 0,
      movePhase: 0,
      moveSpeed: 1.15,
      travel: 62,
      deltaX: 0,
    }];
    game.micrometers = [{
      x: canvas.width - 88,
      y: canvas.height - 88,
      radius: 52,
      angle: 0,
      targetAngle: 0,
      rotateSpeed: 2.6,
      isDragging: false,
      lastPointerAngle: 0,
      targetValue: 5.5,
      aligned: false,
    }];
    game.marbles = [-48, -12].map((startOffset) => ({
      lane: 0,
      startOffset,
      x: canvas.width / 2 + startOffset,
      y: canvas.height * 0.52 - 35,
      vx: 0,
      vy: 0,
      radius: 11,
      rot: 0,
      collected: false,
      onBridge: false,
    }));
    game.timing.phase = 0;
    game.timing.period = 8;
    game.timing.openDuration = 2.6;
    game.timing.windowOpen = false;
    game.timing.secondsToChange = 0;
    game.eclipse.speed = 0.9;
    game.score = Math.max(game.score, 300);
  } else if (level === 4) {
    game.timeLeft = 45;
    game.bridges = [
      { x: 220, y: 250, length: 150, direction: -1, targetValue: -5 },
      { x: 400, y: 300, length: 150, direction: 1, targetValue: 4 },
      { x: 580, y: 245, length: 150, direction: 1, targetValue: 7 },
    ].map((bridge, lane) => ({
      ...bridge,
      thickness: 14,
      angle: 0,
      lane,
    }));
    game.micrometers = [-5, 4, 7].map((targetValue, lane) => ({
      x: [160, 400, 640][lane],
      y: canvas.height - 80,
      radius: 38,
      angle: 0,
      targetAngle: 0,
      rotateSpeed: 2.6,
      isDragging: false,
      lastPointerAngle: 0,
      targetValue,
      aligned: false,
    }));
    game.marbles = game.bridges.map((bridge, lane) => ({
      lane,
      x: bridge.x + bridge.direction * 38,
      y: bridge.y - 40,
      vx: 0,
      vy: 0,
      radius: 11,
      rot: 0,
      collected: false,
    }));
    game.stationUnlocked = [false, false, false];
    game.consoleStations = [170, 400, 630].map((x) => ({
      x,
      y: canvas.height * 0.8,
      radius: 34,
    }));
    game.sentries = [
      { x: 250, y: 335, minX: 185, maxX: 310, speed: 92, dir: 1, radius: 13, listenRadius: 58, alerted: false },
      { x: 410, y: 420, minX: 350, maxX: 475, speed: 110, dir: -1, radius: 13, listenRadius: 58, alerted: false },
      { x: 560, y: 365, minX: 500, maxX: 635, speed: 100, dir: 1, radius: 13, listenRadius: 58, alerted: false },
    ];
    game.timing.phase = 0;
    game.timing.period = 9;
    game.timing.openDuration = 3.2;
    game.timing.windowOpen = false;
    game.timing.secondsToChange = 0;
    game.eclipse.speed = 1.3;
    game.player.x = canvas.width / 2;
    game.player.y = canvas.height * 0.84;
    game.score = Math.max(game.score, 600);
  } else {
    game.timeLeft = 40;
    game.bridges = [
      { x: 160, y: 240, length: 130, direction: -1, targetValue: -5 },
      { x: 320, y: 300, length: 130, direction: 1, targetValue: 4 },
      { x: 480, baseX: 480, y: 245, length: 130, direction: 1, targetValue: 7, movePhase: 0, moveSpeed: 1.35, travel: 42, deltaX: 0 },
      { x: 640, y: 305, length: 130, direction: -1, targetValue: -6 },
    ].map((bridge, lane) => ({
      ...bridge,
      thickness: 14,
      angle: 0,
      lane,
    }));
    game.micrometers = [-5, 4, 7, -6].map((targetValue, lane) => ({
      x: [100, 300, 500, 700][lane],
      y: canvas.height - 80,
      radius: 34,
      angle: 0,
      targetAngle: 0,
      rotateSpeed: 2.6,
      isDragging: false,
      lastPointerAngle: 0,
      targetValue,
      aligned: false,
    }));
    game.marbles = game.bridges.map((bridge, lane) => ({
      lane,
      x: bridge.x + bridge.direction * 34,
      y: bridge.y - 40,
      vx: 0,
      vy: 0,
      radius: 11,
      rot: 0,
      collected: false,
    }));
    game.stationUnlocked = [false, false, false, false];
    game.consoleStations = [100, 300, 500, 700].map((x) => ({
      x,
      y: canvas.height * 0.8,
      radius: 32,
    }));
    game.sentries = [
      { x: 180, y: 355, minX: 115, maxX: 245, speed: 105, dir: 1, radius: 13, listenRadius: 58, alerted: false },
      { x: 330, y: 420, minX: 265, maxX: 390, speed: 118, dir: -1, radius: 13, listenRadius: 58, alerted: false },
      { x: 520, y: 355, minX: 455, maxX: 585, speed: 112, dir: 1, radius: 13, listenRadius: 58, alerted: false },
      { x: 650, y: 420, minX: 590, maxX: 730, speed: 125, dir: -1, radius: 13, listenRadius: 58, alerted: false },
    ];
    game.timing.phase = 0;
    game.timing.period = 10;
    game.timing.openDuration = 2.8;
    game.timing.windowOpen = false;
    game.timing.secondsToChange = 0;
    game.eclipse.speed = 1.55;
    game.player.x = canvas.width / 2;
    game.player.y = canvas.height * 0.84;
    game.score = Math.max(game.score, 1000);
  }
  if (level === 1 || level === 2) game.eclipse.speed = 0.14;
  timerText.textContent = `${game.timeLeft}s`;
  levelText.textContent = `${game.level}`;
  scoreText.textContent = `${game.score}`;
  alignmentText.textContent = level === 1
    ? "Searching"
    : level === 2
    ? "Lane 1: Target -4.0 µm"
    : level === 3
    ? "Target +5.5 µm"
    : level === 4 || level === 5
    ? "Visit calibration consoles"
    : "Visit calibration consoles";
  alignmentText.classList.remove("aligned");
  micrometerText.textContent = "0.0 µm";
  setOverlayContent(level);
}

function startLevel(level, score = LEVEL_SCORE_BASELINES[level - 1], lives = 3) {
  if (!Number.isInteger(level) || level < 1 || level > game.maxUnlockedLevel) return false;
  game.keys.clear();
  game.score = score;
  game.lives = lives;
  livesText.textContent = `${game.lives}`;
  setupLevel(level);
  setState(GAME_STATE.PLAYING);
  return true;
}

function restartCurrentLevel() {
  startLevel(game.level, LEVEL_SCORE_BASELINES[game.level - 1], 3);
}

function returnToHome() {
  game.keys.clear();
  game.score = 0;
  game.lives = 3;
  livesText.textContent = "3";
  setupLevel(1);
  setOverlayContent(1);
  setState(GAME_STATE.START);
  startBtn.focus();
}

function openSettings() {
  levelMenu.hidden = true;
  levelSelectScreen.hidden = true;
  settingsScreen.hidden = false;
  musicVolumeSlider.focus();
}

function closeSettings() {
  settingsScreen.hidden = true;
  levelMenu.hidden = false;
  settingsBtn.focus();
}

function emitParticles(x, y, color, count = 8) {
  for (let index = 0; index < count; index += 1) {
    const life = 0.3 + Math.random() * 0.35;
    game.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 150,
      vy: (Math.random() - 0.8) * 150,
      size: 1.5 + Math.random() * 2.5,
      life,
      maxLife: life,
      color,
    });
  }
  if (game.particles.length > 220) {
    game.particles.splice(0, game.particles.length - 220);
  }
}

function updateParticles(dt) {
  for (let index = game.particles.length - 1; index >= 0; index -= 1) {
    const particle = game.particles[index];
    particle.life -= dt;
    if (particle.life <= 0) {
      game.particles.splice(index, 1);
      continue;
    }
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 90 * dt;
    particle.vx *= Math.exp(-1.6 * dt);
  }
}

function updateMovementAudio(dt) {
  const speed = Math.hypot(game.player.vx, game.player.vy);
  game.footstepTimer = Math.max(0, game.footstepTimer - dt);
  if (speed > 45 && game.footstepTimer === 0) {
    audio.playStep(speed);
    game.footstepTimer = Math.max(0.2, 0.42 - speed * 0.00055);
  }
}

function handleInput(dt) {
  let dx = 0;
  let dy = 0;

  if (game.keys.has("ArrowUp") || game.keys.has("KeyW")) dy -= 1;
  if (game.keys.has("ArrowDown") || game.keys.has("KeyS")) dy += 1;
  if (game.keys.has("ArrowLeft") || game.keys.has("KeyA")) dx -= 1;
  if (game.keys.has("ArrowRight") || game.keys.has("KeyD")) dx += 1;

  if (dx !== 0 && dy !== 0) {
    const inv = 1 / Math.SQRT2;
    dx *= inv;
    dy *= inv;
  }

  const p = game.player;

  // Smooth acceleration when input is pressed, smooth damping when released
  if (dx !== 0 || dy !== 0) {
    p.vx += dx * p.accel * dt;
    p.vy += dy * p.accel * dt;

    const speed = Math.hypot(p.vx, p.vy);
    if (speed > p.maxSpeed) {
      p.vx = (p.vx / speed) * p.maxSpeed;
      p.vy = (p.vy / speed) * p.maxSpeed;
    }
  } else {
    const damp = Math.exp(-p.friction * dt);
    p.vx *= damp;
    p.vy *= damp;
    if (Math.abs(p.vx) < 1) p.vx = 0;
    if (Math.abs(p.vy) < 1) p.vy = 0;
  }

  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (Math.hypot(p.vx, p.vy) > 8) p.facing = Math.atan2(p.vy, p.vx);

  if (game.level >= 4) {
    game.stationUnlocked.forEach((unlocked, lane) => {
      const station = game.consoleStations[lane];
      if (!unlocked && Math.hypot(p.x - station.x, p.y - station.y) <= station.radius) {
        game.stationUnlocked[lane] = true;
        tutorialText.textContent = `Lane ${lane + 1} console unlocked. Visit the remaining consoles, then calibrate every bridge.`;
      }
    });
  }

  if (game.level === 1 && !game.stationReached && Math.hypot(p.x - canvas.width / 2, p.y - canvas.height * 0.84) <= 25) {
    game.stationReached = true;
    tutorialText.textContent = "Great! Turn the micrometer to +4.0 µm. Q/E or drag the dial.";
  }

  // Prevent player from going outside the game area
  if (p.x < p.radius) {
    p.x = p.radius;
    p.vx = 0;
  } else if (p.x > canvas.width - p.radius) {
    p.x = canvas.width - p.radius;
    p.vx = 0;
  }

  if (p.y < p.radius) {
    p.y = p.radius;
    p.vy = 0;
  } else if (p.y > canvas.height - p.radius) {
    p.y = canvas.height - p.radius;
    p.vy = 0;
  }
}

function updateMicrometer(dt) {
  const m = game.micrometers[game.activeLane];
  const canAdjust = game.level < 4 || game.stationUnlocked[game.activeLane];
  const adjustingDown = canAdjust && game.keys.has("KeyQ");
  const adjustingUp = canAdjust && game.keys.has("KeyE");
  if (adjustingDown) m.targetAngle -= m.rotateSpeed * dt;
  if (adjustingUp) m.targetAngle += m.rotateSpeed * dt;
  if (adjustingDown || adjustingUp) {
    m.pulse = 1;
    audio.playMicrometer(adjustingUp ? 1 : -1);
  }

  // Smooth interpolation toward target angle
  const smooth = Math.min(1, 14 * dt);
  m.angle += (m.targetAngle - m.angle) * smooth;

  // Convert radians to micrometer units (1 full turn = 50.0 µm)
  for (let lane = 0; lane < game.micrometers.length; lane += 1) {
    const meter = game.micrometers[lane];
    const value = (meter.angle / (Math.PI * 2)) * 50;
    const wasAligned = meter.aligned;
    const tolerance = game.level === 3 ? 0.25 : 0.4;
    meter.aligned = Math.abs(value - meter.targetValue) <= tolerance;
    if (meter.aligned && !wasAligned) {
      audio.playAlignment();
      emitParticles(meter.x, meter.y, "#4ade80", 10);
    }
    meter.pulse = Math.max(0, (meter.pulse || 0) - dt * 3);
    const targetAngle = Math.max(-0.42, Math.min(0.42, meter.angle * 0.35));
    const eclipseGated = game.level === 3 || (game.level === 5 && lane === 2);
    game.bridges[lane].angle = eclipseGated
      ? meter.aligned && game.timing.windowOpen ? targetAngle : 0
      : targetAngle;
  }
  const currentValue = (m.angle / (Math.PI * 2)) * 50;
  micrometerText.textContent = game.level === 2 || game.level >= 4
    ? `Lane ${game.activeLane + 1}: ${currentValue.toFixed(1)} µm`
    : `${currentValue.toFixed(1)} µm`;
}

function updateMarbles(dt) {
  const gravity = 340;
  for (const marble of game.marbles) {
    if (marble.collected) continue;
    const b = game.bridges[marble.lane];
    const movingBridge = Boolean(b.moveSpeed);
    const eclipseGated = game.level === 3 || (game.level === 5 && marble.lane === 2);
    if (movingBridge && marble.onBridge) marble.x += b.deltaX;
    const cos = Math.cos(b.angle);
    const sin = Math.sin(b.angle);
    const halfLen = b.length / 2;
    const halfThick = b.thickness / 2;
    marble.vy += gravity * dt;
    marble.x += marble.vx * dt;
    marble.y += marble.vy * dt;

    // Transform marble position into bridge-local coordinates
    const dx = marble.x - b.x;
    const dy = marble.y - b.y;
    const localX = dx * cos + dy * sin;
    const localY = -dx * sin + dy * cos;
    let rollingOnBridge = false;

    // Collision detection with the narrow bridge
    if (
      Math.abs(localX) <= halfLen + marble.radius * 0.4 &&
      localY >= -(halfThick + marble.radius) &&
      localY <= halfThick + marble.radius &&
      marble.vy >= -20
    ) {
      // Snap marble onto the top surface of the bridge
      const correctedLocalY = -(halfThick + marble.radius);
      marble.x = b.x + localX * cos - correctedLocalY * sin;
      marble.y = b.y + localX * sin + correctedLocalY * cos;

      // Roll smoothly along the bridge slope
      const slopeAccel = gravity * sin;
      marble.vx += slopeAccel * dt;
      marble.vx *= Math.exp(-0.6 * dt);
      marble.vy = marble.vx * Math.tan(b.angle);
      if (eclipseGated && (!game.timing.windowOpen || !game.micrometers[marble.lane].aligned)) {
        marble.vx *= Math.exp(-5 * dt);
        marble.vy = 0;
      }
      marble.onBridge = true;
      rollingOnBridge = true;
    } else if (movingBridge && Math.abs(localX) > halfLen + marble.radius * 0.4) {
      marble.onBridge = false;
    }

    if (rollingOnBridge && Math.abs(marble.vx) > 18) {
      audio.playMarbleRoll(Math.abs(marble.vx));
      marble.trailTimer = Math.max(0, (marble.trailTimer || 0) - dt);
      if (marble.trailTimer === 0) {
        emitParticles(marble.x, marble.y, "#7dd3fc", 1);
        marble.trailTimer = 0.12;
      }
    } else {
      marble.trailTimer = 0;
    }

    const trayX = b.x + b.direction * (halfLen + 25);
    const trayY = b.y + 48;
    const trayHalfWidth = game.level === 3 ? 60 : game.level === 2 ? 42 : 33;
    if (
      (game.level !== 1 || game.stationReached) &&
      game.micrometers[marble.lane].aligned &&
      (!eclipseGated || game.timing.windowOpen) &&
      marble.x >= trayX - trayHalfWidth &&
      marble.x <= trayX + trayHalfWidth &&
      marble.y >= trayY - 17 - marble.radius &&
      marble.y <= trayY + 17
    ) {
      marble.collected = true;
      emitParticles(trayX, trayY, "#f7c96b", 18);
      const allCollected = game.marbles.every((item) => item.collected);
      if (!allCollected) continue;
      game.score = game.level === 1 ? 100 : game.level === 2 ? 300 : game.level === 3 ? 600 : game.level === 4 ? 1000 : 1500;
      scoreText.textContent = `${game.score}`;
      audio.playCompletion();
      if (game.level === 5) {
        showVictoryScreen();
        return;
      }
      unlockNextLevel();
      setOverlayContent(game.level);
      tutorialText.textContent = game.level === 1
        ? "Calibration complete! You guided the marble safely into the tray."
        : game.level === 2
        ? "Both lanes calibrated! You guided both marbles into their trays."
        : game.level === 3
        ? "Perfect timing! Both marbles reached the tray during the eclipse window."
        : "All three calibration targets aligned, and every marble reached its tray.";
      overlayTagline.textContent = game.level === 1
        ? "Level 1 complete! Next: calibrate two separate lanes to different targets in 75 seconds."
        : game.level === 2
        ? "Level 2 complete! Next: carefully tune a moving bridge and catch two short eclipse windows."
        : game.level === 3
        ? "Level 3 complete! Next: unlock three consoles and avoid patrols in the Advanced Observatory."
        : "Level 4 complete! Next: combine every observatory challenge in the final eclipse.";
      setState(GAME_STATE.LEVEL_COMPLETE);
      return;
    }

    // Smooth rolling rotation
    marble.rot += (marble.vx / marble.radius) * dt;

    // Respawn marble if it falls below the canvas
    if (marble.y - marble.radius > canvas.height + 20) {
      if (game.level !== 1 || game.stationReached) loseLife();
      marble.x = game.level === 1
        ? b.x + 70
        : game.level === 2 || game.level >= 4
        ? b.x + b.direction * (game.level === 2 ? 50 : 34)
        : b.x + marble.startOffset;
      marble.y = b.y - (game.level === 1 ? 20 : 40);
      marble.vx = 0;
      marble.vy = 0;
      if (movingBridge) marble.onBridge = false;
    }
  }
}

function updateEclipse(dt) {
  const e = game.eclipse;
  e.phase += e.speed * dt;

  // Slowly sweep the umbra/penumbra shadow across the game screen
  const sweep = (Math.sin(e.phase) + 1) * 0.5;
  e.shadowX = 90 + sweep * (canvas.width - 180);
  e.shadowY = canvas.height * 0.48 + Math.cos(e.phase * 0.7) * 45;

  if (game.level === 3 || game.level === 4 || game.level === 5) {
    game.timing.phase = (game.timing.phase + dt) % game.timing.period;
    game.timing.windowOpen = game.timing.phase < game.timing.openDuration;
    game.timing.secondsToChange = game.timing.windowOpen
      ? game.timing.openDuration - game.timing.phase
      : game.timing.period - game.timing.phase;
  }
}

function updateMovingBridge(dt) {
  for (const bridge of game.bridges) {
    if (!bridge.moveSpeed) continue;
    const previousX = bridge.x;
    bridge.movePhase += bridge.moveSpeed * dt;
    bridge.x = bridge.baseX + Math.sin(bridge.movePhase) * bridge.travel;
    bridge.deltaX = bridge.x - previousX;
  }
}

function updateSentries(dt) {
  const playerSpeed = Math.hypot(game.player.vx, game.player.vy);
  const soundRadius = playerSpeed > 15 ? 24 + (playerSpeed / game.player.maxSpeed) * 46 : 0;
  const eclipseVeil = game.timing.windowOpen;
  let detected = false;

  for (const sentry of game.sentries) {
    sentry.x += sentry.speed * sentry.dir * dt;
    if (sentry.x >= sentry.maxX) {
      sentry.x = sentry.maxX;
      sentry.dir = -1;
    } else if (sentry.x <= sentry.minX) {
      sentry.x = sentry.minX;
      sentry.dir = 1;
    }

    const distance = Math.hypot(game.player.x - sentry.x, game.player.y - sentry.y);
    const listenRadius = sentry.listenRadius * (eclipseVeil ? 0.45 : 1);
    sentry.alerted = soundRadius > 0 &&
      distance <= listenRadius + soundRadius * (eclipseVeil ? 0.2 : 0.4);
    detected = detected || sentry.alerted;
  }

  if (detected && !game.isDetected) {
    loseLife();
    game.warningTimer = 0.8;
  } else if (game.warningTimer > 0) {
    game.warningTimer = Math.max(0, game.warningTimer - dt);
    if (game.warningTimer === 0 && game.state === GAME_STATE.PLAYING) {
      statusText.textContent = "Playing";
      statusText.style.color = "";
    }
  }
  game.isDetected = detected;
  if (detected && game.state === GAME_STATE.PLAYING) {
    statusText.textContent = "PATROL ALERT";
    statusText.style.color = "#f87171";
  }
}

function updateTimerAndScore(dt) {
  if (game.lifeCooldown > 0) {
    game.lifeCooldown = Math.max(0, game.lifeCooldown - dt);
  }
  game.timeLeft = Math.max(0, game.timeLeft - dt);
  timerText.textContent = `${Math.ceil(game.timeLeft)}s`;

  if (game.level === 1 && !game.stationReached) {
    alignmentText.textContent = "Visit marker";
    alignmentText.classList.remove("aligned");
  } else if (game.level === 2) {
    const meter = game.micrometers[game.activeLane];
    alignmentText.textContent = meter.aligned
      ? `Lane ${game.activeLane + 1}: ALIGNED`
      : `Lane ${game.activeLane + 1}: Target ${meter.targetValue.toFixed(1)} µm`;
    alignmentText.classList.toggle("aligned", meter.aligned);
    const collected = game.marbles.filter((marble) => marble.collected).length;
    tutorialText.textContent = `Lane ${game.activeLane + 1} ${meter.aligned ? "aligned" : `needs ${meter.targetValue > 0 ? "+" : ""}${meter.targetValue.toFixed(1)} µm`}. Marbles delivered: ${collected}/2.`;
  } else if (game.level === 3) {
    const meter = game.micrometers[0];
    const collected = game.marbles.filter((marble) => marble.collected).length;
    alignmentText.textContent = game.timing.windowOpen
      ? `WINDOW OPEN · ${game.timing.secondsToChange.toFixed(1)}s`
      : `Next window · ${game.timing.secondsToChange.toFixed(1)}s`;
    alignmentText.classList.toggle("aligned", game.timing.windowOpen && meter.aligned);
    tutorialText.textContent = `${meter.aligned ? "Micrometer aligned" : `Set target +${meter.targetValue.toFixed(1)} µm`} · ${game.timing.windowOpen ? "bridge active" : "wait for eclipse"} · Marbles: ${collected}/2.`;
  } else if (game.level === 4 || game.level === 5) {
    const meter = game.micrometers[game.activeLane];
    const unlocked = game.stationUnlocked[game.activeLane];
    const unlockedCount = game.stationUnlocked.filter(Boolean).length;
    const delivered = game.marbles.filter((marble) => marble.collected).length;
    alignmentText.textContent = !unlocked
      ? `Lane ${game.activeLane + 1}: Visit console`
      : meter.aligned
      ? `Lane ${game.activeLane + 1}: ALIGNED`
      : `Lane ${game.activeLane + 1}: Target ${meter.targetValue > 0 ? "+" : ""}${meter.targetValue.toFixed(1)} µm`;
    alignmentText.classList.toggle("aligned", unlocked && meter.aligned);
    tutorialText.textContent = `Consoles ${unlockedCount}/${game.stationUnlocked.length} · Marbles ${delivered}/${game.marbles.length} · ${game.timing.windowOpen ? "eclipse veil: patrols muffled" : "patrols listening"}.`;
  } else if (game.micrometers[0].aligned) {
    alignmentText.textContent = "ALIGNED";
    alignmentText.classList.add("aligned");
    tutorialText.textContent = "Bridge calibrated! Keep the dial steady and let the marble roll into the tray.";
  } else {
    alignmentText.textContent = `Target ${game.micrometers[0].targetValue.toFixed(1)} µm`;
    alignmentText.classList.remove("aligned");
    if (game.stationReached) {
      tutorialText.textContent = "Turn the micrometer slowly until it reads +4.0 µm, then hold it there.";
    }
  }

  if (game.timeLeft <= 0 && game.state === GAME_STATE.PLAYING) {
    setState(GAME_STATE.GAME_OVER);
  }
}

function update(dt) {
  if (game.state !== GAME_STATE.PLAYING) return;
  handleInput(dt);
  updateMovementAudio(dt);
  updateEclipse(dt);
  updateMovingBridge(dt);
  updateMicrometer(dt);
  updateMarbles(dt);
  if (game.state !== GAME_STATE.PLAYING) return;
  if (game.level >= 4) updateSentries(dt);
  if (game.state !== GAME_STATE.PLAYING) return;
  updateTimerAndScore(dt);
}

function drawObservatoryBackground() {
  const w = canvas.width;
  const h = canvas.height;

  // Night sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.65);
  skyGrad.addColorStop(0, "#050814");
  skyGrad.addColorStop(0.6, "#0d1630");
  skyGrad.addColorStop(1, "#182444");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Stars
  for (const star of game.stars) {
    const twinkle = 0.78 + Math.sin(game.animationTime * 2 + star.x) * 0.22;
    ctx.fillStyle = `rgba(225, 236, 255, ${star.alpha * twinkle})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eclipse sun/moon focal point in the dome aperture
  const ex = w / 2;
  const ey = h * 0.24;
  const corona = ctx.createRadialGradient(ex, ey, 22, ex, ey, 78);
  corona.addColorStop(0, "rgba(247, 201, 107, 0.85)");
  corona.addColorStop(0.45, "rgba(247, 201, 107, 0.2)");
  corona.addColorStop(1, "rgba(247, 201, 107, 0)");
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(ex, ey, 78, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#070911";
  ctx.beginPath();
  ctx.arc(ex, ey, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f7c96b";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Observatory dome ribs / archways
  ctx.strokeStyle = "rgba(154, 167, 199, 0.18)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.56, w * 0.48, Math.PI, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w / 2, h * 0.56, w * 0.34, Math.PI, 0);
  ctx.stroke();

  // Lower observatory floor base
  ctx.fillStyle = "#0b1020";
  ctx.fillRect(0, h * 0.56, w, h * 0.44);
}

function drawBalconies() {
  const w = canvas.width;
  const h = canvas.height;
  const floorY = h * 0.56;

  // Left balcony
  ctx.fillStyle = "#161f38";
  ctx.fillRect(0, floorY - 24, 175, 24);
  ctx.fillStyle = "#10172b";
  ctx.fillRect(0, floorY, 155, h - floorY);

  // Right balcony
  ctx.fillStyle = "#161f38";
  ctx.fillRect(w - 175, floorY - 24, 175, 24);
  ctx.fillStyle = "#10172b";
  ctx.fillRect(w - 155, floorY, 155, h - floorY);

  // Balcony brass railings
  ctx.strokeStyle = "#d4943a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, floorY - 24);
  ctx.lineTo(175, floorY - 24);
  ctx.moveTo(w - 175, floorY - 24);
  ctx.lineTo(w, floorY - 24);
  ctx.stroke();

  // Balcony posts
  ctx.fillStyle = "#9aa7c7";
  for (let x = 25; x <= 165; x += 35) {
    ctx.fillRect(x, floorY - 24, 4, 24);
    ctx.fillRect(w - x - 4, floorY - 24, 4, 24);
  }
}

function drawTutorialMarkers() {
  ctx.save();
  ctx.font = "600 12px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  if (game.level === 1) {
    const station = { x: canvas.width / 2, y: canvas.height * 0.84, radius: 25 };
    ctx.strokeStyle = game.stationReached ? "rgba(74, 222, 128, 0.65)" : "rgba(247, 201, 107, 0.8)";
    ctx.fillStyle = game.stationReached ? "rgba(74, 222, 128, 0.12)" : "rgba(247, 201, 107, 0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(station.x, station.y, station.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff3d1";
    ctx.fillText(game.stationReached ? "CALIBRATION STATION" : "WALK HERE", station.x, station.y + station.radius + 18);
  }
  if (game.level >= 4) {
    game.stationUnlocked.forEach((unlocked, lane) => {
      const station = game.consoleStations[lane];
      const x = station.x;
      const y = station.y;
      ctx.strokeStyle = unlocked ? "rgba(74, 222, 128, 0.8)" : "rgba(247, 201, 107, 0.9)";
      ctx.fillStyle = unlocked ? "rgba(74, 222, 128, 0.12)" : "rgba(247, 201, 107, 0.12)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 29, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff3d1";
      ctx.fillText(unlocked ? `CONSOLE ${lane + 1} READY` : `CONSOLE ${lane + 1}`, x, y + 44);
    });
  }
  game.bridges.forEach((bridge) => {
    const trayX = bridge.x + bridge.direction * (bridge.length / 2 + 25);
    const trayY = bridge.y + 48;
    const trayHalfWidth = game.level === 3 ? 60 : game.level === 2 ? 42 : 33;
    ctx.fillStyle = "rgba(74, 222, 128, 0.18)";
    ctx.fillRect(trayX - trayHalfWidth, trayY - 17, trayHalfWidth * 2, 34);
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 2;
    ctx.strokeRect(trayX - trayHalfWidth, trayY - 17, trayHalfWidth * 2, 34);
    ctx.fillStyle = "#d1fae5";
    ctx.fillText(game.level === 2 || game.level >= 4 ? `LANE ${bridge.lane + 1} TRAY` : game.level === 3 ? "MOVING TRAY" : "MARBLE TRAY", trayX, trayY - 24);
  });
  ctx.restore();
}

function drawCentralWalkway() {
  const w = canvas.width;
  const h = canvas.height;
  const topY = h * 0.56;

  // Perspective central walkway
  ctx.fillStyle = "#1c2642";
  ctx.beginPath();
  ctx.moveTo(w / 2 - 70, topY);
  ctx.lineTo(w / 2 + 70, topY);
  ctx.lineTo(w / 2 + 185, h);
  ctx.lineTo(w / 2 - 185, h);
  ctx.closePath();
  ctx.fill();

  // Brass walkway borders
  ctx.strokeStyle = "#d4943a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 70, topY);
  ctx.lineTo(w / 2 - 185, h);
  ctx.moveTo(w / 2 + 70, topY);
  ctx.lineTo(w / 2 + 185, h);
  ctx.stroke();

  // Subtle walkway tile lines
  ctx.strokeStyle = "rgba(154, 167, 199, 0.16)";
  ctx.lineWidth = 1.5;
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const y = topY + (h - topY) * t;
    const halfW = 70 + (185 - 70) * t;
    ctx.beginPath();
    ctx.moveTo(w / 2 - halfW, y);
    ctx.lineTo(w / 2 + halfW, y);
    ctx.stroke();
  }
}

function drawPlayer() {
  const p = game.player;
  const speed = Math.hypot(p.vx, p.vy);
  const walking = game.state === GAME_STATE.PLAYING && speed > 18;
  const step = walking ? Math.sin(game.animationTime * 16) * 3 : 0;
  const bob = walking ? Math.abs(Math.sin(game.animationTime * 16)) * 2.2 : Math.sin(game.animationTime * 2) * 0.7;
  const centerY = p.y - bob;

  const shadow = ctx.createRadialGradient(p.x, p.y + p.radius, 2, p.x, p.y + p.radius, p.radius * 1.2);
  shadow.addColorStop(0, "rgba(0, 0, 0, 0.42)");
  shadow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + p.radius * 0.8, p.radius * 1.2, p.radius * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, centerY);
  ctx.rotate(p.facing);

  ctx.fillStyle = "rgba(16, 23, 43, 0.95)";
  ctx.beginPath();
  ctx.ellipse(-5, p.radius * 0.72 + step, 4.5, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(5, p.radius * 0.72 - step, 4.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = "#f7c96b";
  ctx.shadowBlur = 12 + Math.sin(game.animationTime * 3) * 3;
  ctx.fillStyle = "#f7c96b";
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#182444";
  ctx.beginPath();
  ctx.arc(0, 0, p.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#fff3d1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(p.radius * 0.27, -p.radius * 0.2, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles() {
  for (const particle of game.particles) {
    ctx.save();
    ctx.globalAlpha = particle.life / particle.maxLife;
    ctx.fillStyle = particle.color;
    ctx.shadowColor = particle.color;
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawMicrometerDial() {
  game.micrometers.forEach((m, index) => {
  const value = (m.angle / (Math.PI * 2)) * 50;
  const pulse = m.pulse || 0;
  ctx.save();
  ctx.translate(m.x, m.y);

  ctx.strokeStyle = m.aligned ? "rgba(74, 222, 128, 0.85)" : "rgba(247, 201, 107, 0.28)";
  ctx.lineWidth = m.aligned ? 2 : 1;
  ctx.beginPath();
  ctx.arc(0, 0, m.radius + 3 + pulse * 5, 0, Math.PI * 2);
  ctx.stroke();

  // Dial backing
  ctx.shadowColor = m.aligned ? "#4ade80" : "#f7c96b";
  ctx.shadowBlur = m.aligned ? 12 : index === game.activeLane ? 4 + pulse * 10 : 0;
  ctx.fillStyle = "rgba(10, 14, 28, 0.88)";
  ctx.beginPath();
  ctx.arc(0, 0, m.radius + 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Outer brass ring
  ctx.strokeStyle = "#d4943a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
  ctx.stroke();

  // Tick marks around the dial
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const inner = m.radius - (isMajor ? 10 : 6);
    ctx.strokeStyle = isMajor ? "#f7c96b" : "rgba(154, 167, 199, 0.45)";
    ctx.lineWidth = isMajor ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * (m.radius - 2), Math.sin(a) * (m.radius - 2));
    ctx.stroke();
  }

  // Rotating pointer/knob
  ctx.save();
  ctx.rotate(m.angle);
  ctx.strokeStyle = "#f7c96b";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(m.radius - 12, 0);
  ctx.stroke();

  ctx.fillStyle = "#fff3d1";
  ctx.beginPath();
  ctx.arc(m.radius - 12, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Center hub
  ctx.fillStyle = "#182444";
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f7c96b";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Digital readout below dial + eclipse target alignment
  ctx.fillStyle = m.aligned ? "#4ade80" : "#f7c96b";
  ctx.font = "600 12px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${value.toFixed(1)} µm`, 0, m.radius + 20);

  ctx.fillStyle = m.aligned ? "#4ade80" : "#9aa7c7";
  ctx.font = "500 10px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(
    game.level >= 2
      ? `${index === game.activeLane ? "ACTIVE · " : ""}TARGET ${m.targetValue > 0 ? "+" : ""}${m.targetValue.toFixed(1)} µm`
      : m.aligned
        ? "BRIDGE ALIGNED"
        : `Target: +${m.targetValue.toFixed(1)} µm`,
    0,
    -m.radius - 12
  );

  ctx.restore();
  });
}

function drawBridge() {
  game.bridges.forEach((b, index) => {
  if (b.moveSpeed) {
    ctx.strokeStyle = "rgba(247, 201, 107, 0.35)";
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.baseX - b.travel, b.y + 16);
    ctx.lineTo(b.baseX + b.travel, b.y + 16);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);

  // Narrow bridge body
  const aligned = game.micrometers[index] && game.micrometers[index].aligned;
  ctx.shadowColor = aligned ? "#4ade80" : "#f7c96b";
  ctx.shadowBlur = aligned ? 12 : 0;
  ctx.fillStyle = "#263459";
  ctx.fillRect(-b.length / 2, -b.thickness / 2, b.length, b.thickness);
  ctx.shadowBlur = 0;

  // Brass top & bottom rails
  ctx.strokeStyle = "#f7c96b";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-b.length / 2, -b.thickness / 2, b.length, b.thickness);

  // Center pivot pin
  ctx.fillStyle = "#d4943a";
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  if (game.level >= 2) {
    ctx.fillStyle = "#fff3d1";
    ctx.font = "600 12px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(b.moveSpeed ? "MOVING BRIDGE" : `LANE ${index + 1}`, b.x, b.y + 35);
  }
  });
}

function drawMarbles() {
  for (const marble of game.marbles) {
    ctx.save();
    ctx.translate(marble.x, marble.y);
    ctx.rotate(marble.rot);

    const grad = ctx.createRadialGradient(-3, -3, 2, 0, 0, marble.radius);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.45, "#7dd3fc");
    grad.addColorStop(1, "#0284c7");

    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 10;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, marble.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Rolling highlight stripe
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-marble.radius * 0.6, 0);
    ctx.lineTo(marble.radius * 0.6, 0);
    ctx.stroke();

    ctx.restore();
  }
}

function drawSentries() {
  if (game.level !== 4 && game.level !== 5) return;
  const eclipseVeil = game.timing.windowOpen;
  const playerSpeed = Math.hypot(game.player.vx, game.player.vy);
  if (playerSpeed > 15 && game.state === GAME_STATE.PLAYING) {
    ctx.strokeStyle = game.isDetected ? "rgba(248, 113, 113, 0.5)" : "rgba(125, 211, 252, 0.32)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(game.player.x, game.player.y, 24 + (playerSpeed / game.player.maxSpeed) * 46, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (const sentry of game.sentries) {
    ctx.fillStyle = sentry.alerted ? "rgba(239, 68, 68, 0.17)" : "rgba(154, 167, 199, 0.08)";
    ctx.strokeStyle = sentry.alerted ? "rgba(248, 113, 113, 0.65)" : "rgba(154, 167, 199, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sentry.x, sentry.y, sentry.listenRadius * (eclipseVeil ? 0.55 : 1), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = sentry.alerted ? "#ef4444" : eclipseVeil ? "#7c8ba5" : "#64748b";
    ctx.beginPath();
    ctx.arc(sentry.x, sentry.y, sentry.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = sentry.alerted ? "#fecaca" : "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = sentry.alerted ? "#fef08a" : "#0f172a";
    ctx.beginPath();
    ctx.arc(sentry.x + sentry.dir * 5, sentry.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEclipseShadows() {
  const e = game.eclipse;

  // Ambient eclipse dimming across the observatory
  const darkness = 0.22 + 0.14 * Math.abs(Math.cos(e.phase));
  ctx.fillStyle = `rgba(3, 5, 14, ${darkness.toFixed(2)})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Penumbra (outer soft shadow)
  const penumbra = ctx.createRadialGradient(
    e.shadowX,
    e.shadowY,
    e.umbraRadius * 0.6,
    e.shadowX,
    e.shadowY,
    e.penumbraRadius
  );
  penumbra.addColorStop(0, "rgba(2, 4, 12, 0.72)");
  penumbra.addColorStop(0.55, "rgba(4, 7, 18, 0.35)");
  penumbra.addColorStop(1, "rgba(4, 7, 18, 0)");

  ctx.fillStyle = penumbra;
  ctx.beginPath();
  ctx.arc(e.shadowX, e.shadowY, e.penumbraRadius, 0, Math.PI * 2);
  ctx.fill();

  // Umbra (inner dark core shadow)
  const umbra = ctx.createRadialGradient(
    e.shadowX,
    e.shadowY,
    10,
    e.shadowX,
    e.shadowY,
    e.umbraRadius
  );
  umbra.addColorStop(0, "rgba(1, 2, 8, 0.85)");
  umbra.addColorStop(1, "rgba(2, 4, 12, 0)");

  ctx.fillStyle = umbra;
  ctx.beginPath();
  ctx.arc(e.shadowX, e.shadowY, e.umbraRadius, 0, Math.PI * 2);
  ctx.fill();
}

function drawEclipseWindowIndicator() {
  if (game.level !== 3 && game.level !== 4 && game.level !== 5) return;
  const open = game.timing.windowOpen;
  ctx.save();
  ctx.fillStyle = "rgba(10, 14, 28, 0.9)";
  ctx.strokeStyle = open ? "#4ade80" : "#f7c96b";
  ctx.lineWidth = 1.5;
  ctx.fillRect(canvas.width / 2 - 145, 16, 290, 30);
  ctx.strokeRect(canvas.width / 2 - 145, 16, 290, 30);
  ctx.fillStyle = open ? "#4ade80" : "#fff3d1";
  ctx.font = "700 12px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    game.level >= 4
      ? open
        ? `ECLIPSE VEIL · PATROLS MUFFLED · ${game.timing.secondsToChange.toFixed(1)}s`
        : `PATROLS ALERT · SHADOW IN ${game.timing.secondsToChange.toFixed(1)}s`
      : open
      ? `ECLIPSE WINDOW · ${game.timing.secondsToChange.toFixed(1)}s`
      : `NEXT WINDOW · ${game.timing.secondsToChange.toFixed(1)}s`,
    canvas.width / 2,
    31
  );
  ctx.restore();
}

function render() {
  drawObservatoryBackground();
  drawBalconies();
  drawCentralWalkway();
  drawTutorialMarkers();
  drawBridge();
  drawEclipseShadows();
  drawMarbles();
  drawPlayer();
  drawParticles();
  drawSentries();
  drawEclipseWindowIndicator();
  drawMicrometerDial();
}

function gameLoop(timestamp) {
  if (!game.lastTime) game.lastTime = timestamp;
  const dt = Math.min((timestamp - game.lastTime) / 1000, 0.1);
  game.lastTime = timestamp;
  game.animationTime += dt;
  updateParticles(dt);

  game.fpsTimer += dt;
  game.frameCount += 1;
  if (game.fpsTimer >= 0.5) {
    const fps = Math.round(game.frameCount / game.fpsTimer);
    fpsText.textContent = `FPS: ${fps}`;
    game.fpsTimer = 0;
    game.frameCount = 0;
  }

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    if (game.state === GAME_STATE.PLAYING) {
      setState(GAME_STATE.PAUSED);
    } else if (game.state === GAME_STATE.PAUSED) {
      setState(GAME_STATE.PLAYING);
    }
    return;
  }
  if (e.code === "Escape") return;
  game.keys.add(e.code);
});

window.addEventListener("keyup", (e) => {
  game.keys.delete(e.code);
});

startBtn.addEventListener("click", () => {
  if (game.state === GAME_STATE.PAUSED) {
    setState(GAME_STATE.PLAYING);
    return;
  }
  if (game.state === GAME_STATE.LEVEL_COMPLETE && game.level < LEVELS.length) {
    const nextLevel = game.level + 1;
    const nextLives = nextLevel === 5 ? 3 : Math.max(1, game.lives);
    startLevel(nextLevel, LEVEL_SCORE_BASELINES[nextLevel - 1], nextLives);
  } else if (game.state === GAME_STATE.VICTORY) {
    startLevel(5, LEVEL_SCORE_BASELINES[4], 3);
  } else if (game.state === GAME_STATE.GAME_OVER || game.state === GAME_STATE.START) {
    startLevel(1, 0, 3);
  }
});

levelSelectBtn.addEventListener("click", showLevelSelect);

levelSelectBackBtn.addEventListener("click", () => {
  levelSelectScreen.hidden = true;
  levelMenu.hidden = false;
  levelSelectBtn.focus();
});

settingsBtn.addEventListener("click", openSettings);

settingsBackBtn.addEventListener("click", closeSettings);

musicToggle.addEventListener("click", () => {
  audio.toggleMusic();
});

effectsToggle.addEventListener("click", () => {
  audio.toggleEffects();
});

musicVolumeSlider.addEventListener("input", () => {
  audio.setMusicVolume(Number(musicVolumeSlider.value));
});

effectsVolumeSlider.addEventListener("input", () => {
  audio.setEffectsVolume(Number(effectsVolumeSlider.value));
});

pauseBtn.addEventListener("click", () => {
  if (game.state === GAME_STATE.PLAYING) setState(GAME_STATE.PAUSED);
});

restartGameBtn.addEventListener("click", restartCurrentLevel);
overlayRestartBtn.addEventListener("click", restartCurrentLevel);
homeBtn.addEventListener("click", returnToHome);

touchControls.querySelectorAll("button[data-key]").forEach((button) => {
  const key = button.dataset.key;
  button.addEventListener("pointerdown", (event) => {
    if (game.state !== GAME_STATE.PLAYING) return;
    event.preventDefault();
    game.keys.add(key);
    button.setPointerCapture(event.pointerId);
  });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((eventName) => {
    button.addEventListener(eventName, () => {
      game.keys.delete(key);
    });
  });
});

window.addEventListener("keydown", (e) => {
  if (e.code !== "Escape") return;
  e.preventDefault();
  if (!settingsScreen.hidden) closeSettings();
  else if (!levelSelectScreen.hidden) {
    levelSelectScreen.hidden = true;
    levelMenu.hidden = false;
    levelSelectBtn.focus();
  } else if (game.state === GAME_STATE.PLAYING) setState(GAME_STATE.PAUSED);
  else if (game.state === GAME_STATE.PAUSED) setState(GAME_STATE.PLAYING);
});

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  audio.ensureStarted();
  audio.playButton();
});

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * canvas.width,
    y: ((e.clientY - rect.top) / rect.height) * canvas.height,
  };
}

canvas.addEventListener("pointerdown", (e) => {
  if (game.state !== GAME_STATE.PLAYING) return;
  e.preventDefault();
  const pos = getCanvasCoords(e);
  const lane = game.micrometers.findIndex((meter) => Math.hypot(pos.x - meter.x, pos.y - meter.y) <= meter.radius + 16);
  if (lane !== -1) {
    game.activeLane = lane;
    if (game.level >= 4 && !game.stationUnlocked[lane]) return;
    const m = game.micrometers[lane];
    m.isDragging = true;
    m.lastPointerAngle = Math.atan2(pos.y - m.y, pos.x - m.x);
    canvas.setPointerCapture(e.pointerId);
  }
});

window.addEventListener("pointermove", (e) => {
  const m = game.micrometers.find((meter) => meter.isDragging);
  if (!m || game.state !== GAME_STATE.PLAYING) return;
  const pos = getCanvasCoords(e);
  const currentAngle = Math.atan2(pos.y - m.y, pos.x - m.x);
  let delta = currentAngle - m.lastPointerAngle;
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  m.targetAngle += delta;
  if (delta !== 0) {
    m.pulse = 1;
    audio.playMicrometer(Math.sign(delta));
  }
  m.lastPointerAngle = currentAngle;
});

window.addEventListener("pointerup", () => {
  game.micrometers.forEach((meter) => { meter.isDragging = false; });
});

window.addEventListener("pointercancel", () => {
  game.micrometers.forEach((meter) => { meter.isDragging = false; });
});

canvas.addEventListener(
  "wheel",
  (e) => {
    if (game.state !== GAME_STATE.PLAYING) return;
    e.preventDefault();
    if (game.level >= 4 && !game.stationUnlocked[game.activeLane]) return;
    game.micrometers[game.activeLane].targetAngle += e.deltaY * 0.0025;
    game.micrometers[game.activeLane].pulse = 1;
    audio.playMicrometer(e.deltaY < 0 ? 1 : -1);
  },
  { passive: false }
);

window.addEventListener("keydown", (e) => {
  if (e.code === "Tab" && (game.level === 2 || game.level >= 4)) {
    e.preventDefault();
    game.activeLane = (game.activeLane + 1) % game.micrometers.length;
  }
});

// Initialize
setOverlayContent(1);
setState(GAME_STATE.START);
requestAnimationFrame(gameLoop);
