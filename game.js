/**
 * Eclipse Micrometet - Phase 2: Game Interface
 * Observatory background, left/right balconies, central walkway, and game loop.
 */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("start-btn");
const statusText = document.getElementById("status-text");
const fpsText = document.getElementById("fps-text");
const micrometerText = document.getElementById("micrometer-text");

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
    y: canvas.height * 0.78,
    vx: 0,
    vy: 0,
    radius: 14,
    maxSpeed: 260,
    accel: 1800,
    friction: 10,
  },
  micrometer: {
    x: canvas.width - 88,
    y: canvas.height - 88,
    radius: 52,
    angle: 0,
    targetAngle: 0,
    rotateSpeed: 2.6,
    isDragging: false,
    lastPointerAngle: 0,
  },
  stars: Array.from({ length: 75 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * (canvas.height * 0.55),
    r: Math.random() * 1.6 + 0.4,
    alpha: Math.random() * 0.65 + 0.25,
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
  const m = game.micrometer;
  if (game.keys.has("KeyQ")) m.targetAngle -= m.rotateSpeed * dt;
  if (game.keys.has("KeyE")) m.targetAngle += m.rotateSpeed * dt;

  // Smooth interpolation toward target angle
  const smooth = Math.min(1, 14 * dt);
  m.angle += (m.targetAngle - m.angle) * smooth;

  // Convert radians to micrometer units (1 full turn = 50.0 µm)
  const value = (m.angle / (Math.PI * 2)) * 50;
  micrometerText.textContent = `Micrometer: ${value.toFixed(1)} µm`;
}

function update(dt) {
  if (game.state !== GAME_STATE.PLAYING) return;
  handleInput(dt);
  updateMicrometer(dt);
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
    ctx.fillStyle = `rgba(225, 236, 255, ${star.alpha})`;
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

  // Subtle ground shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + p.radius * 0.85, p.radius * 0.9, p.radius * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer brass ring
  ctx.fillStyle = "#f7c96b";
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.fill();

  // Inner core
  ctx.fillStyle = "#182444";
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#fff3d1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawMicrometerDial() {
  const m = game.micrometer;
  const value = (m.angle / (Math.PI * 2)) * 50;

  ctx.save();
  ctx.translate(m.x, m.y);

  // Dial backing
  ctx.fillStyle = "rgba(10, 14, 28, 0.88)";
  ctx.beginPath();
  ctx.arc(0, 0, m.radius + 6, 0, Math.PI * 2);
  ctx.fill();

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

  // Digital readout below dial
  ctx.fillStyle = "#f7c96b";
  ctx.font = "600 12px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${value.toFixed(1)} µm`, 0, m.radius + 20);

  ctx.restore();
}

function render() {
  drawObservatoryBackground();
  drawBalconies();
  drawCentralWalkway();
  drawPlayer();
  drawMicrometerDial();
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

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * canvas.width,
    y: ((e.clientY - rect.top) / rect.height) * canvas.height,
  };
}

canvas.addEventListener("mousedown", (e) => {
  if (game.state !== GAME_STATE.PLAYING) return;
  const pos = getCanvasCoords(e);
  const m = game.micrometer;
  if (Math.hypot(pos.x - m.x, pos.y - m.y) <= m.radius + 16) {
    m.isDragging = true;
    m.lastPointerAngle = Math.atan2(pos.y - m.y, pos.x - m.x);
  }
});

window.addEventListener("mousemove", (e) => {
  const m = game.micrometer;
  if (!m.isDragging || game.state !== GAME_STATE.PLAYING) return;
  const pos = getCanvasCoords(e);
  const currentAngle = Math.atan2(pos.y - m.y, pos.x - m.x);
  let delta = currentAngle - m.lastPointerAngle;
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  m.targetAngle += delta;
  m.lastPointerAngle = currentAngle;
});

window.addEventListener("mouseup", () => {
  game.micrometer.isDragging = false;
});

canvas.addEventListener(
  "wheel",
  (e) => {
    if (game.state !== GAME_STATE.PLAYING) return;
    e.preventDefault();
    game.micrometer.targetAngle += e.deltaY * 0.0025;
  },
  { passive: false }
);

// Initialize
setState(GAME_STATE.START);
requestAnimationFrame(gameLoop);
