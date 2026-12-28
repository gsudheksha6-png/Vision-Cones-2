(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const statusBadge = document.getElementById("status-badge");
  const levelBadge = document.getElementById("level-badge");
  const hudRestartBtn = document.getElementById("hud-restart-btn");
  const hudMenuBtn = document.getElementById("hud-menu-btn");

  const mainMenu = document.getElementById("main-menu");
  const instructionsPanel = document.getElementById("instructions-panel");
  const levelSelectPanel = document.getElementById("level-select-panel");
  const menuFeedback = document.getElementById("menu-feedback");

  const startBtn = document.getElementById("start-btn");
  const instructionsBtn = document.getElementById("instructions-btn");
  const levelSelectBtn = document.getElementById("level-select-btn");
  const restartBtn = document.getElementById("restart-btn");
  const instructionsBackBtn = document.getElementById("instructions-back-btn");
  const levelBackBtn = document.getElementById("level-back-btn");
  const levelPlayBtn = document.getElementById("level-play-btn");
  const levelCards = Array.from(document.querySelectorAll(".level-card"));

  const WIDTH = canvas.width; // 960
  const HEIGHT = canvas.height; // 560
  const GRID_SIZE = 40;
  const WALL_T = 20;

  let gameState = "menu"; // "menu" | "playing"
  let currentLevel = 0;
  let simTime = 0;

  const keys = new Set();
  const mouse = { x: WIDTH / 2, y: HEIGHT / 2 };

  // Clearly defined floor zones (rooms & corridors)
  const zones = [
    { x: 20, y: 20, w: 140, h: 520, type: "spawn", label: "ENTRY" },
    { x: 160, y: 20, w: 220, h: 120, type: "corridor", label: "NORTH CORRIDOR" },
    { x: 160, y: 420, w: 220, h: 120, type: "corridor", label: "SOUTH CORRIDOR" },
    { x: 160, y: 140, w: 220, h: 280, type: "room", label: "WEST HALL" },
    { x: 380, y: 20, w: 240, h: 520, type: "central", label: "CENTRAL ATRIUM" },
    { x: 620, y: 20, w: 180, h: 160, type: "room", label: "SECURITY NORTH" },
    { x: 620, y: 180, w: 180, h: 200, type: "corridor", label: "EAST PASSAGE" },
    { x: 620, y: 380, w: 180, h: 160, type: "room", label: "SECURITY SOUTH" },
    { x: 800, y: 20, w: 140, h: 520, type: "exit", label: "EXTRACTION" },
  ];

  // Outer perimeter + interior stealth walls and cover blocks
  const walls = [
    // Outer boundary
    { x: 0, y: 0, w: WIDTH, h: WALL_T },
    { x: 0, y: HEIGHT - WALL_T, w: WIDTH, h: WALL_T },
    { x: 0, y: WALL_T, w: WALL_T, h: HEIGHT - WALL_T * 2 },
    { x: WIDTH - WALL_T, y: WALL_T, w: WALL_T, h: HEIGHT - WALL_T * 2 },

    // Entry zone dividers (with north, center, south doorways)
    { x: 160, y: 20, w: 18, h: 50 },
    { x: 160, y: 140, w: 18, h: 90 },
    { x: 160, y: 330, w: 18, h: 90 },
    { x: 160, y: 490, w: 18, h: 50 },

    // West hall corridor walls
    { x: 178, y: 140, w: 110, h: 18 },
    { x: 178, y: 402, w: 110, h: 18 },

    // Divider between West Hall and Central Atrium
    { x: 370, y: 20, w: 18, h: 40 },
    { x: 370, y: 140, w: 18, h: 100 },
    { x: 370, y: 320, w: 18, h: 100 },
    { x: 370, y: 500, w: 18, h: 40 },

    // Central atrium cover pillars
    { x: 465, y: 110, w: 70, h: 36 },
    { x: 465, y: 245, w: 70, h: 70 },
    { x: 465, y: 414, w: 70, h: 36 },

    // Divider between Central Atrium and Security Wing
    { x: 610, y: 20, w: 18, h: 60 },
    { x: 610, y: 165, w: 18, h: 75 },
    { x: 610, y: 320, w: 18, h: 75 },
    { x: 610, y: 480, w: 18, h: 60 },

    // East passage horizontal walls
    { x: 628, y: 180, w: 92, h: 18 },
    { x: 628, y: 362, w: 92, h: 18 },

    // Security Wing to Extraction dividers
    { x: 792, y: 20, w: 18, h: 70 },
    { x: 792, y: 170, w: 18, h: 65 },
    { x: 792, y: 325, w: 18, h: 65 },
    { x: 792, y: 470, w: 18, h: 70 },
  ];

  const player = {
    x: 86,
    y: HEIGHT / 2,
    vx: 0,
    vy: 0,
    radius: 13,
    maxSpeed: 230,
    accel: 1600,
    friction: 14,
    angle: 0,
    visionRange: 210,
    visionFov: Math.PI / 3,
  };

  const levels = [
    {
      name: "Entry Wing",
      guards: [
        {
          x: 500,
          y: 72,
          radius: 14,
          baseAngle: Math.PI / 2,
          sweepRange: 0.9,
          sweepSpeed: 0.85,
          visionRange: 195,
          visionFov: Math.PI / 3.4,
        },
        {
          x: 710,
          y: 280,
          radius: 14,
          baseAngle: Math.PI,
          sweepRange: 0.8,
          sweepSpeed: 1.05,
          visionRange: 185,
          visionFov: Math.PI / 3.6,
        },
      ],
    },
    {
      name: "Atrium Sweep",
      guards: [
        {
          x: 270,
          y: 280,
          radius: 14,
          baseAngle: 0,
          sweepRange: 1.0,
          sweepSpeed: 1.0,
          visionRange: 175,
          visionFov: Math.PI / 3.5,
        },
        {
          x: 500,
          y: 72,
          radius: 14,
          baseAngle: Math.PI / 2,
          sweepRange: 1.05,
          sweepSpeed: 1.15,
          visionRange: 205,
          visionFov: Math.PI / 3.2,
        },
        {
          x: 710,
          y: 470,
          radius: 14,
          baseAngle: -Math.PI * 0.75,
          sweepRange: 0.85,
          sweepSpeed: 1.2,
          visionRange: 190,
          visionFov: Math.PI / 3.5,
        },
      ],
    },
    {
      name: "Security Core",
      guards: [
        {
          x: 270,
          y: 80,
          radius: 14,
          baseAngle: Math.PI / 2,
          sweepRange: 0.95,
          sweepSpeed: 1.25,
          visionRange: 170,
          visionFov: Math.PI / 3.4,
        },
        {
          x: 500,
          y: 195,
          radius: 14,
          baseAngle: Math.PI,
          sweepRange: 1.0,
          sweepSpeed: 1.35,
          visionRange: 195,
          visionFov: Math.PI / 3.2,
        },
        {
          x: 500,
          y: 495,
          radius: 14,
          baseAngle: -Math.PI / 2,
          sweepRange: 1.0,
          sweepSpeed: 1.3,
          visionRange: 200,
          visionFov: Math.PI / 3.2,
        },
        {
          x: 710,
          y: 280,
          radius: 14,
          baseAngle: 0,
          sweepRange: 1.1,
          sweepSpeed: 1.45,
          visionRange: 195,
          visionFov: Math.PI / 3.2,
        },
      ],
    },
  ];

  let guards = [];

  function resetLevel(levelIndex = currentLevel) {
    currentLevel = clamp(levelIndex, 0, levels.length - 1);
    const level = levels[currentLevel];

    player.x = 86;
    player.y = HEIGHT / 2;
    player.vx = 0;
    player.vy = 0;
    player.angle = 0;

    guards = level.guards.map((g) => ({
      ...g,
      angle: g.baseAngle,
      detected: false,
    }));

    simTime = 0;
    keys.clear();
    levelBadge.textContent = `LVL ${currentLevel + 1}`;
    levelCards.forEach((card) => {
      card.classList.toggle("active", Number(card.dataset.level) === currentLevel);
    });
  }

  function showOverlay(overlayToShow) {
    mainMenu.classList.toggle("hidden", overlayToShow !== mainMenu);
    instructionsPanel.classList.toggle("hidden", overlayToShow !== instructionsPanel);
    levelSelectPanel.classList.toggle("hidden", overlayToShow !== levelSelectPanel);
  }

  function startGame() {
    resetLevel(currentLevel);
    gameState = "playing";
    showOverlay(null);
    hudRestartBtn.hidden = false;
    hudMenuBtn.hidden = false;
    statusBadge.textContent = "CLEAR";
    statusBadge.className = "status safe";
    menuFeedback.textContent = "";
  }

  function returnToMenu() {
    gameState = "menu";
    keys.clear();
    showOverlay(mainMenu);
    hudRestartBtn.hidden = true;
    hudMenuBtn.hidden = true;
    statusBadge.textContent = "STANDBY";
    statusBadge.className = "status safe";
  }

  startBtn.addEventListener("click", startGame);

  instructionsBtn.addEventListener("click", () => {
    menuFeedback.textContent = "";
    showOverlay(instructionsPanel);
  });

  instructionsBackBtn.addEventListener("click", () => {
    showOverlay(mainMenu);
  });

  levelSelectBtn.addEventListener("click", () => {
    menuFeedback.textContent = "";
    showOverlay(levelSelectPanel);
  });

  levelBackBtn.addEventListener("click", () => {
    showOverlay(mainMenu);
  });

  levelCards.forEach((card) => {
    card.addEventListener("click", () => {
      const selected = Number(card.dataset.level);
      resetLevel(selected);
    });
  });

  levelPlayBtn.addEventListener("click", startGame);

  restartBtn.addEventListener("click", () => {
    resetLevel(currentLevel);
    menuFeedback.textContent = `Level ${currentLevel + 1} (${levels[currentLevel].name}) reset. Press Start Game to play.`;
  });

  hudRestartBtn.addEventListener("click", () => {
    resetLevel(currentLevel);
    statusBadge.textContent = "CLEAR";
    statusBadge.className = "status safe";
  });

  hudMenuBtn.addEventListener("click", returnToMenu);

  resetLevel(0);

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      event.preventDefault();
    }
    keys.add(key);
  });

  window.addEventListener("keyup", (event) => {
    keys.delete(event.key.toLowerCase());
  });

  canvas.addEventListener("mousemove", (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    mouse.x = (event.clientX - rect.left) * scaleX;
    mouse.y = (event.clientY - rect.top) * scaleY;
  });

  function normalizeAngle(angle) {
    while (angle > Math.PI) angle -= Math.PI * 2;
    while (angle < -Math.PI) angle += Math.PI * 2;
    return angle;
  }

  function isPointInCone(originX, originY, dirAngle, range, fov, targetX, targetY) {
    const dx = targetX - originX;
    const dy = targetY - originY;
    const distance = Math.hypot(dx, dy);
    if (distance > range) return false;

    const angleToTarget = Math.atan2(dy, dx);
    const diff = Math.abs(normalizeAngle(angleToTarget - dirAngle));
    return diff <= fov / 2;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function resolveCircleRect(entity, rect) {
    const nearestX = clamp(entity.x, rect.x, rect.x + rect.w);
    const nearestY = clamp(entity.y, rect.y, rect.y + rect.h);
    const dx = entity.x - nearestX;
    const dy = entity.y - nearestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < entity.radius * entity.radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const overlap = entity.radius - dist;
        entity.x += (dx / dist) * overlap;
        entity.y += (dy / dist) * overlap;
      } else {
        entity.x += entity.radius;
      }
    }
  }

  function update(dt) {
    if (gameState !== "playing") return;

    simTime += dt;

    let moveX = 0;
    let moveY = 0;

    if (keys.has("w") || keys.has("arrowup")) moveY -= 1;
    if (keys.has("s") || keys.has("arrowdown")) moveY += 1;
    if (keys.has("a") || keys.has("arrowleft")) moveX -= 1;
    if (keys.has("d") || keys.has("arrowright")) moveX += 1;

    if (moveX !== 0 || moveY !== 0) {
      const length = Math.hypot(moveX, moveY);
      const targetVx = (moveX / length) * player.maxSpeed;
      const targetVy = (moveY / length) * player.maxSpeed;
      const blend = Math.min(1, (player.accel / player.maxSpeed) * dt);
      player.vx += (targetVx - player.vx) * blend;
      player.vy += (targetVy - player.vy) * blend;
    } else {
      const damping = Math.exp(-player.friction * dt);
      player.vx *= damping;
      player.vy *= damping;
      if (Math.hypot(player.vx, player.vy) < 1) {
        player.vx = 0;
        player.vy = 0;
      }
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Resolve collisions against solid walls
    for (const wall of walls) {
      resolveCircleRect(player, wall);
    }

    // Hard clamp inside playable canvas bounds
    player.x = clamp(player.x, WALL_T + player.radius, WIDTH - WALL_T - player.radius);
    player.y = clamp(player.y, WALL_T + player.radius, HEIGHT - WALL_T - player.radius);

    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

    let anyDetected = false;
    for (const guard of guards) {
      guard.angle =
        guard.baseAngle + Math.sin(simTime * guard.sweepSpeed) * guard.sweepRange;
      guard.detected = isPointInCone(
        guard.x,
        guard.y,
        guard.angle,
        guard.visionRange,
        guard.visionFov,
        player.x,
        player.y
      );
      if (guard.detected) anyDetected = true;
    }

    if (anyDetected) {
      statusBadge.textContent = "DETECTED";
      statusBadge.className = "status alert";
    } else {
      statusBadge.textContent = "CLEAR";
      statusBadge.className = "status safe";
    }
  }

  function drawFloors() {
    const palette = {
      spawn: "#0f1e2e",
      corridor: "#111927",
      room: "#0e1522",
      central: "#131c2b",
      exit: "#0f241f",
    };

    for (const zone of zones) {
      ctx.fillStyle = palette[zone.type] || "#0e1522";
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);

      // Subtle zone border
      ctx.strokeStyle =
        zone.type === "exit"
          ? "rgba(16, 185, 129, 0.25)"
          : zone.type === "spawn"
          ? "rgba(56, 189, 248, 0.22)"
          : "rgba(148, 163, 184, 0.08)";
      ctx.lineWidth = 1;
      ctx.strokeRect(zone.x + 0.5, zone.y + 0.5, zone.w - 1, zone.h - 1);

      // Subtle floor label
      ctx.save();
      ctx.fillStyle =
        zone.type === "exit"
          ? "rgba(52, 211, 153, 0.28)"
          : zone.type === "spawn"
          ? "rgba(56, 189, 248, 0.25)"
          : "rgba(148, 163, 184, 0.16)";
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(zone.label, zone.x + zone.w / 2, zone.y + 18);
      ctx.restore();
    }

    // Fine floor grid overlay
    ctx.strokeStyle = "rgba(148, 163, 184, 0.055)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = WALL_T; x < WIDTH - WALL_T; x += GRID_SIZE) {
      ctx.moveTo(x, WALL_T);
      ctx.lineTo(x, HEIGHT - WALL_T);
    }
    for (let y = WALL_T; y < HEIGHT - WALL_T; y += GRID_SIZE) {
      ctx.moveTo(WALL_T, y);
      ctx.lineTo(WIDTH - WALL_T, y);
    }
    ctx.stroke();

    // Extraction pad marker
    ctx.save();
    ctx.strokeStyle = "rgba(16, 185, 129, 0.5)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(835, HEIGHT / 2 - 42, 74, 84);
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(16, 185, 129, 0.1)";
    ctx.fillRect(835, HEIGHT / 2 - 42, 74, 84);
    ctx.restore();
  }

  function drawWalls() {
    for (const wall of walls) {
      // Soft drop shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      ctx.fillRect(wall.x + 4, wall.y + 5, wall.w, wall.h);

      // Wall body
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

      // Top bevel highlight
      ctx.fillStyle = "#334155";
      ctx.fillRect(wall.x, wall.y, wall.w, 3);
      ctx.fillRect(wall.x, wall.y, 3, wall.h);

      // Outline
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1;
      ctx.strokeRect(wall.x + 0.5, wall.y + 0.5, wall.w - 1, wall.h - 1);
    }
  }

  function drawVisionCone(x, y, angle, range, fov, fillStyle, strokeStyle) {
    const startAngle = angle - fov / 2;
    const endAngle = angle + fov / 2;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, range, startAngle, endAngle);
    ctx.closePath();

    ctx.fillStyle = fillStyle;
    ctx.fill();

    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawEntity(x, y, radius, angle, fillColor, strokeColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(radius * 0.4, 0);
    ctx.lineTo(radius + 6, 0);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.restore();
  }

  function drawPlayer(p) {
    ctx.save();
    ctx.translate(p.x, p.y);

    // Ground glow halo for clear visibility
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, p.radius + 12);
    halo.addColorStop(0, "rgba(56, 189, 248, 0.35)");
    halo.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius + 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(p.angle);

    // Shoulders / stealth suit torso
    ctx.fillStyle = "#0284c7";
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-2, 0, p.radius * 0.72, p.radius * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head / helmet
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(1, 0, p.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing tactical visor
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(3, 0, p.radius * 0.42, -0.75, 0.75);
    ctx.lineTo(3, 0);
    ctx.closePath();
    ctx.fill();

    // Forward direction chevron
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.radius + 1, -4);
    ctx.lineTo(p.radius + 6, 0);
    ctx.lineTo(p.radius + 1, 4);
    ctx.stroke();

    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawFloors();

    // Player vision cone
    drawVisionCone(
      player.x,
      player.y,
      player.angle,
      player.visionRange,
      player.visionFov,
      "rgba(56, 189, 248, 0.14)",
      "rgba(56, 189, 248, 0.4)"
    );

    // Guard vision cones
    for (const guard of guards) {
      const fill = guard.detected
        ? "rgba(239, 68, 68, 0.28)"
        : "rgba(245, 158, 11, 0.18)";
      const stroke = guard.detected
        ? "rgba(239, 68, 68, 0.7)"
        : "rgba(245, 158, 11, 0.5)";
      drawVisionCone(
        guard.x,
        guard.y,
        guard.angle,
        guard.visionRange,
        guard.visionFov,
        fill,
        stroke
      );
    }

    drawWalls();

    for (const guard of guards) {
      drawEntity(
        guard.x,
        guard.y,
        guard.radius,
        guard.angle,
        guard.detected ? "#ef4444" : "#f59e0b",
        guard.detected ? "#fecaca" : "#fde68a"
      );
    }

    drawPlayer(player);
  }

  let lastTime = performance.now();

  function gameLoop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  requestAnimationFrame(gameLoop);
})();
