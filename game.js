/**
 * Eclipse Micrometet - Phase 1: Project Setup
 * Core 2D game structure: state management, input handling, update/render loop.
 */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("start-btn");
const statusText = document.getElementById("status-text");
const fpsText = document.getElementById("fps-text");

const GAME_STATE = {
  START: "START",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
};

const game = {
  state: GAME_STATE.START,
  lastTime: 0,
  fpsTimer: 0,
  frameCount: 0,
  keys: new Set(),
  player: {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 14,
    speed: 240,
  },
  stars: Array.from({ length: 60 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.6 + 0.4,
    alpha: Math.random() * 0.6 + 0.3,
  })),
};

function setState(nextState) {
  game.state = nextState;
  statusText.textContent =
    nextState === GAME_STATE.PLAYING
      ? "Playing"
      : nextState === GAME_STATE.PAUSED
      ? "Paused"
      : "Ready";

  if (nextState === GAME_STATE.PLAYING) {
    overlay.classList.add("hidden");
  } else {
    overlay.classList.remove("hidden");
    startBtn.textContent =
      nextState === GAME_STATE.PAUSED ? "Resume Game" : "Start Game";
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
  p.x += dx * p.speed * dt;
  p.y += dy * p.speed * dt;

  // Keep player within canvas bounds
  p.x = Math.max(p.radius, Math.min(canvas.width - p.radius, p.x));
  p.y = Math.max(p.radius, Math.min(canvas.height - p.radius, p.y));
}

function update(dt) {
  if (game.state !== GAME_STATE.PLAYING) return;
  handleInput(dt);
}

function render() {
  // Background
  ctx.fillStyle = "#05070d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Starfield
  for (const star of game.stars) {
    ctx.fillStyle = `rgba(220, 232, 255, ${star.alpha})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center eclipse & micrometer ring
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  ctx.strokeStyle = "rgba(247, 201, 107, 0.25)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 90, 0, Math.PI * 2);
  ctx.stroke();

  // Player entity
  const p = game.player;
  ctx.fillStyle = "#f7c96b";
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#fff3d1";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function gameLoop(timestamp) {
  if (!game.lastTime) game.lastTime = timestamp;
  const dt = Math.min((timestamp - game.lastTime) / 1000, 0.1);
  game.lastTime = timestamp;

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
  game.keys.add(e.code);
});

window.addEventListener("keyup", (e) => {
  game.keys.delete(e.code);
});

startBtn.addEventListener("click", () => {
  setState(GAME_STATE.PLAYING);
});

// Initialize
setState(GAME_STATE.START);
requestAnimationFrame(gameLoop);
