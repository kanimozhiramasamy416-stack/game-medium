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
const scoreText = document.getElementById("score-text");
const timerText = document.getElementById("timer-text");
const livesText = document.getElementById("lives-text");
const levelText = document.getElementById("level-text");
const alignmentText = document.getElementById("alignment-text");

const GAME_STATE = {
  START: "START",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  GAME_OVER: "GAME_OVER",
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
  bridge: {
    x: canvas.width / 2,
    y: canvas.height * 0.52,
    length: 230,
    thickness: 14,
    angle: 0,
  },
  marbles: [
    { x: canvas.width / 2 - 40, y: 120, vx: 15, vy: 0, radius: 11, rot: 0 },
    { x: canvas.width / 2 + 35, y: 60, vx: -10, vy: 0, radius: 11, rot: 0 },
  ],
  sentries: [
    { x: canvas.width / 2 - 50, y: canvas.height * 0.68, minX: canvas.width / 2 - 110, maxX: canvas.width / 2 + 110, speed: 65, dir: 1, radius: 14, listenRadius: 85, alerted: false },
    { x: canvas.width / 2 + 60, y: canvas.height * 0.86, minX: canvas.width / 2 - 135, maxX: canvas.width / 2 + 135, speed: 80, dir: -1, radius: 14, listenRadius: 95, alerted: false },
  ],
  isDetected: false,
  warningTimer: 0,
  score: 0,
  level: 1,
  timeLeft: 60,
  calibrationHold: 0,
  lives: 3,
  lifeCooldown: 0,
  eclipse: {
    phase: 0,
    speed: 0.14,
    shadowX: canvas.width * 0.25,
    shadowY: canvas.height * 0.45,
    umbraRadius: 85,
    penumbraRadius: 210,
    targetValue: 0,
    aligned: false,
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
  statusText.textContent =
    nextState === GAME_STATE.PLAYING
      ? "Playing"
      : nextState === GAME_STATE.PAUSED
      ? "Paused"
      : nextState === GAME_STATE.GAME_OVER
      ? game.lives <= 0
        ? "Game Over"
        : "Time Up"
      : "Ready";

  if (nextState === GAME_STATE.PLAYING) {
    overlay.classList.add("hidden");
  } else {
    overlay.classList.remove("hidden");
    startBtn.textContent =
      nextState === GAME_STATE.PAUSED
        ? "Resume Game"
        : nextState === GAME_STATE.GAME_OVER
        ? `Play Again (Score: ${game.score})`
        : "Start Game";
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
  micrometerText.textContent = `${value.toFixed(1)} µm`;

  // Adjust the narrow bridge tilt smoothly using the micrometer
  const maxTilt = 0.42;
  game.bridge.angle = Math.max(-maxTilt, Math.min(maxTilt, m.angle * 0.35));
}

function updateMarbles(dt) {
  const gravity = 340;
  const b = game.bridge;
  const cos = Math.cos(b.angle);
  const sin = Math.sin(b.angle);
  const halfLen = b.length / 2;
  const halfThick = b.thickness / 2;

  for (const marble of game.marbles) {
    marble.vy += gravity * dt;
    marble.x += marble.vx * dt;
    marble.y += marble.vy * dt;

    // Transform marble position into bridge-local coordinates
    const dx = marble.x - b.x;
    const dy = marble.y - b.y;
    const localX = dx * cos + dy * sin;
    const localY = -dx * sin + dy * cos;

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
    }

    // Player-marble circle collision
    const p = game.player;
    const pdx = marble.x - p.x;
    const pdy = marble.y - p.y;
    const dist = Math.hypot(pdx, pdy);
    const minDist = marble.radius + p.radius;
    if (dist > 0 && dist < minDist) {
      const nx = pdx / dist;
      const ny = pdy / dist;
      const overlap = minDist - dist;
      marble.x += nx * overlap;
      marble.y += ny * overlap;
      marble.vx += nx * 120;
      marble.vy += ny * 120;
    }

    // Smooth rolling rotation
    marble.rot += (marble.vx / marble.radius) * dt;

    // Respawn marble if it falls below the canvas
    if (marble.y - marble.radius > canvas.height + 20) {
      loseLife();
      marble.x = canvas.width / 2 + (Math.random() * 120 - 60);
      marble.y = 70;
      marble.vx = Math.random() * 30 - 15;
      marble.vy = 0;
    }
  }
}

function updateSentries(dt) {
  const p = game.player;
  const playerSpeed = Math.hypot(p.vx, p.vy);
  // Sound radius scales with player movement speed
  const soundRadius = playerSpeed > 15 ? 25 + (playerSpeed / p.maxSpeed) * 45 : 0;

  let anyDetected = false;

  for (const s of game.sentries) {
    // Automatic patrol along the central walkway
    s.x += s.speed * s.dir * dt;
    if (s.x >= s.maxX) {
      s.x = s.maxX;
      s.dir = -1;
    } else if (s.x <= s.minX) {
      s.x = s.minX;
      s.dir = 1;
    }

    // Sound-sensitive detection check
    const dist = Math.hypot(p.x - s.x, p.y - s.y);
    if (soundRadius > 0 && dist <= s.listenRadius + soundRadius * 0.4) {
      s.alerted = true;
      anyDetected = true;
    } else {
      s.alerted = false;
    }
  }

  game.isDetected = anyDetected;
  if (anyDetected) {
    loseLife();
    game.warningTimer = 0.6;
    statusText.textContent = "WARNING: Detected!";
    statusText.style.color = "#f87171";
  } else if (game.warningTimer > 0) {
    game.warningTimer = Math.max(0, game.warningTimer - dt);
    if (game.warningTimer === 0 && game.state === GAME_STATE.PLAYING) {
      statusText.textContent = "Playing";
      statusText.style.color = "";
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

  // Connect shadow movement with micrometer challenge target (-25.0 to +25.0 µm)
  e.targetValue = Math.sin(e.phase) * 25;
  const currentValue = (game.micrometer.angle / (Math.PI * 2)) * 50;
  e.aligned = Math.abs(currentValue - e.targetValue) <= 3.0;
}

function updateTimerAndScore(dt) {
  if (game.lifeCooldown > 0) {
    game.lifeCooldown = Math.max(0, game.lifeCooldown - dt);
  }
  game.timeLeft = Math.max(0, game.timeLeft - dt);
  timerText.textContent = `${Math.ceil(game.timeLeft)}s`;

  if (game.eclipse.aligned) {
    alignmentText.textContent = "ALIGNED";
    alignmentText.classList.add("aligned");
    game.calibrationHold += dt;
    if (game.calibrationHold >= 1.0) {
      game.score += 100;
      game.level = 1 + Math.floor(game.score / 200);
      game.calibrationHold = 0;
      // Advance eclipse phase slightly for the next calibration challenge
      game.eclipse.phase += 0.9;
      scoreText.textContent = `${game.score}`;
      levelText.textContent = `${game.level}`;
    }
  } else {
    alignmentText.textContent = `Target ${game.eclipse.targetValue.toFixed(1)} µm`;
    alignmentText.classList.remove("aligned");
    game.calibrationHold = 0;
  }

  if (game.timeLeft <= 0) {
    setState(GAME_STATE.GAME_OVER);
  }
}

function update(dt) {
  if (game.state !== GAME_STATE.PLAYING) return;
  handleInput(dt);
  updateMicrometer(dt);
  updateMarbles(dt);
  updateSentries(dt);
  updateEclipse(dt);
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

  // Digital readout below dial + eclipse target alignment
  ctx.fillStyle = game.eclipse.aligned ? "#4ade80" : "#f7c96b";
  ctx.font = "600 12px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${value.toFixed(1)} µm`, 0, m.radius + 20);

  ctx.fillStyle = game.eclipse.aligned ? "#4ade80" : "#9aa7c7";
  ctx.font = "500 10px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(
    game.eclipse.aligned
      ? "ECLIPSE ALIGNED"
      : `Target: ${game.eclipse.targetValue.toFixed(1)} µm`,
    0,
    -m.radius - 12
  );

  ctx.restore();
}

function drawBridge() {
  const b = game.bridge;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);

  // Narrow bridge body
  ctx.fillStyle = "#263459";
  ctx.fillRect(-b.length / 2, -b.thickness / 2, b.length, b.thickness);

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

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, marble.radius, 0, Math.PI * 2);
    ctx.fill();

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
  const p = game.player;
  const playerSpeed = Math.hypot(p.vx, p.vy);

  // Draw player sound wave indicator when moving
  if (playerSpeed > 15 && game.state === GAME_STATE.PLAYING) {
    const soundRadius = 25 + (playerSpeed / p.maxSpeed) * 45;
    ctx.strokeStyle = game.isDetected
      ? "rgba(248, 113, 113, 0.45)"
      : "rgba(125, 211, 252, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, soundRadius, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (const s of game.sentries) {
    // Listening radius
    ctx.fillStyle = s.alerted
      ? "rgba(239, 68, 68, 0.16)"
      : "rgba(154, 167, 199, 0.08)";
    ctx.strokeStyle = s.alerted
      ? "rgba(248, 113, 113, 0.55)"
      : "rgba(154, 167, 199, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.listenRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sentry body
    ctx.fillStyle = s.alerted ? "#ef4444" : "#64748b";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = s.alerted ? "#fecaca" : "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Direction eye
    ctx.fillStyle = s.alerted ? "#fef08a" : "#0f172a";
    ctx.beginPath();
    ctx.arc(s.x + s.dir * 5, s.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDetectionWarning() {
  if (!game.isDetected && game.warningTimer <= 0) return;

  ctx.save();
  ctx.fillStyle = "rgba(220, 38, 38, 0.85)";
  ctx.fillRect(canvas.width / 2 - 150, 18, 300, 34);
  ctx.strokeStyle = "#fecaca";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(canvas.width / 2 - 150, 18, 300, 34);

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 14px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("WARNING: SENTRY DETECTED YOU!", canvas.width / 2, 35);
  ctx.restore();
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

function render() {
  drawObservatoryBackground();
  drawBalconies();
  drawCentralWalkway();
  drawBridge();
  drawMarbles();
  drawSentries();
  drawPlayer();
  drawEclipseShadows();
  drawMicrometerDial();
  drawDetectionWarning();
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
  if (game.state === GAME_STATE.GAME_OVER) {
    game.score = 0;
    game.level = 1;
    game.timeLeft = 60;
    game.calibrationHold = 0;
    game.lives = 3;
    game.lifeCooldown = 0;
    scoreText.textContent = "0";
    levelText.textContent = "1";
    timerText.textContent = "60s";
    livesText.textContent = "3";
    alignmentText.textContent = "Searching";
    alignmentText.classList.remove("aligned");
  }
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
