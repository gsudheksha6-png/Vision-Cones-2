(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const statusBadge = document.getElementById("status-badge");
  const timerBadge = document.getElementById("timer-badge");
  const levelBadge = document.getElementById("level-badge");
  const objectiveText = document.getElementById("objective-text");
  const hudRestartBtn = document.getElementById("hud-restart-btn");
  const hudMenuBtn = document.getElementById("hud-menu-btn");

  const mainMenu = document.getElementById("main-menu");
  const instructionsPanel = document.getElementById("instructions-panel");
  const levelSelectPanel = document.getElementById("level-select-panel");
  const levelCompletePanel = document.getElementById("level-complete-panel");
  const completeSubtitle = document.getElementById("complete-subtitle");
  const nextLevelBtn = document.getElementById("next-level-btn");
  const replayLevelBtn = document.getElementById("replay-level-btn");
  const completeMenuBtn = document.getElementById("complete-menu-btn");
  const gameOverPanel = document.getElementById("game-over-panel");
  const retryLevelBtn = document.getElementById("retry-level-btn");
  const gameOverMenuBtn = document.getElementById("gameover-menu-btn");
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
  let alertFlash = 0;
  let dangerLevel = 0;
  let wasSpottedThisRun = false;
  let timeRemaining = null;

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

  const extractionZone = { x: 835, y: HEIGHT / 2 - 42, w: 74, h: 84 };

  // Outer perimeter (shared across all levels)
  const outerWalls = [
    { x: 0, y: 0, w: WIDTH, h: WALL_T },
    { x: 0, y: HEIGHT - WALL_T, w: WIDTH, h: WALL_T },
    { x: 0, y: WALL_T, w: WALL_T, h: HEIGHT - WALL_T * 2 },
    { x: WIDTH - WALL_T, y: WALL_T, w: WALL_T, h: HEIGHT - WALL_T * 2 },
  ];

  // Level 1: simple, beginner-friendly stealth training walls
  const trainingWalls = [
    ...outerWalls,
    { x: 250, y: 120, w: 28, h: 170 },
    { x: 250, y: 360, w: 28, h: 100 },
    { x: 460, y: 210, w: 80, h: 140 },
    { x: 675, y: 95, w: 28, h: 130 },
    { x: 675, y: 335, w: 28, h: 130 },
  ];

  // Level 2: tighter multi-corridor layout with restricted movement choke points
  const level2Walls = [
    ...outerWalls,

    // Entry vestibule divider (only north and south doorways)
    { x: 155, y: 20, w: 18, h: 65 },
    { x: 155, y: 155, w: 18, h: 250 },
    { x: 155, y: 475, w: 18, h: 65 },

    // West inner corridor baffles
    { x: 245, y: 100, w: 18, h: 120 },
    { x: 245, y: 340, w: 18, h: 120 },

    // Central cross-corridor walls
    { x: 355, y: 20, w: 18, h: 95 },
    { x: 355, y: 190, w: 18, h: 180 },
    { x: 355, y: 445, w: 18, h: 95 },

    // Central atrium restricted pillars
    { x: 455, y: 120, w: 90, h: 28 },
    { x: 455, y: 250, w: 90, h: 60 },
    { x: 455, y: 412, w: 90, h: 28 },

    // East wing divider (narrow central and outer gaps)
    { x: 615, y: 20, w: 18, h: 70 },
    { x: 615, y: 165, w: 18, h: 80 },
    { x: 615, y: 315, w: 18, h: 80 },
    { x: 615, y: 470, w: 18, h: 70 },

    // East security core pillar
    { x: 700, y: 220, w: 50, h: 120 },

    // Extraction choke wall
    { x: 795, y: 20, w: 18, h: 190 },
    { x: 795, y: 350, w: 18, h: 190 },
  ];

  // Level 3: full facility interior walls and cover blocks
  const facilityWalls = [
    ...outerWalls,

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

  let walls = trainingWalls;
  let blockers = [];

  const player = {
    x: 86,
    y: HEIGHT / 2,
    vx: 0,
    vy: 0,
    radius: 13,
    maxSpeed: 230,
    sneakSpeed: 120,
    sneaking: false,
    accel: 1600,
    friction: 14,
    angle: 0,
    visionRange: 210,
    visionFov: Math.PI / 3,
  };

  const levels = [
    {
      name: "Stealth Training",
      walls: trainingWalls,
      guards: [
        {
          x: 410,
          y: 120,
          radius: 15,
          baseAngle: Math.PI / 2,
          lookDirections: [Math.PI / 2, Math.PI * 0.88, Math.PI * 0.12],
          turnSpeed: 0.9,
          observeDuration: 1.8,
          visionRange: 175,
          visionFov: Math.PI / 3.6,
          patrolArea: null,
          patrolSpeed: 0,
          patrolAxis: "x",
        },
        {
          x: 615,
          y: 440,
          radius: 15,
          baseAngle: -Math.PI / 2,
          lookDirections: [-Math.PI / 2, -Math.PI * 0.85, -Math.PI * 0.15],
          turnSpeed: 1.0,
          observeDuration: 1.6,
          visionRange: 175,
          visionFov: Math.PI / 3.6,
          patrolArea: null,
          patrolSpeed: 0,
          patrolAxis: "x",
        },
      ],
    },
    {
      name: "Atrium Sweep",
      timeLimit: 95,
      walls: level2Walls,
      blockers: [
        {
          // Vertical sliding barrier blocking the central north/south atrium gap
          x: 392,
          y: 210,
          w: 24,
          h: 82,
          axis: "y",
          min: 115,
          max: 365,
          speed: 74,
          dir: 1,
        },
        {
          // Horizontal sliding security gate near the extraction choke
          x: 795,
          y: 235,
          w: 18,
          h: 72,
          axis: "y",
          min: 205,
          max: 278,
          speed: 56,
          dir: -1,
        },
      ],
      guards: [
        {
          // Guard 1: Stationary rotating sentry guarding the west junction
          x: 206,
          y: 280,
          radius: 15,
          baseAngle: -Math.PI / 2,
          lookDirections: [-Math.PI / 2, 0, Math.PI / 2],
          turnSpeed: 1.45,
          observeDuration: 1.5,
          visionRange: 165,
          visionFov: Math.PI / 3.6,
          patrolArea: null,
          patrolSpeed: 0,
          patrolAxis: "none",
        },
        {
          // Guard 2: Vertical patrol route in the west inner corridor
          x: 308,
          y: 280,
          radius: 15,
          baseAngle: Math.PI,
          lookDirections: [Math.PI, Math.PI * 0.65, 0, -Math.PI * 0.65],
          turnSpeed: 1.85,
          observeDuration: 1.1,
          visionRange: 170,
          visionFov: Math.PI / 3.5,
          patrolArea: { x: 274, y: 120, w: 70, h: 320 },
          patrolSpeed: 60,
          patrolAxis: "y",
        },
        {
          // Guard 3: Horizontal sweep across the north atrium
          x: 500,
          y: 70,
          radius: 15,
          baseAngle: Math.PI / 2,
          lookDirections: [Math.PI / 2, Math.PI * 0.88, Math.PI * 0.12],
          turnSpeed: 2.3,
          observeDuration: 0.85,
          visionRange: 195,
          visionFov: Math.PI / 3.3,
          patrolArea: { x: 390, y: 38, w: 215, h: 66 },
          patrolSpeed: 72,
          patrolAxis: "x",
        },
        {
          // Guard 4: Rectangular loop patrol around East security pillar
          x: 662,
          y: 165,
          radius: 15,
          baseAngle: 0,
          lookDirections: [0, Math.PI / 2, Math.PI, -Math.PI / 2],
          turnSpeed: 2.15,
          observeDuration: 0.95,
          visionRange: 185,
          visionFov: Math.PI / 3.4,
          patrolArea: { x: 642, y: 140, w: 145, h: 280 },
          patrolPath: [
            { x: 662, y: 165 },
            { x: 768, y: 165 },
            { x: 768, y: 395 },
            { x: 662, y: 395 },
          ],
          patrolSpeed: 64,
          patrolAxis: "loop",
        },
      ],
    },
    {
      name: "Security Core",
      walls: facilityWalls,
      blockers: [
        {
          x: 205,
          y: 262,
          w: 84,
          h: 22,
          axis: "x",
          min: 185,
          max: 280,
          speed: 82,
          dir: 1,
        },
        {
          x: 412,
          y: 205,
          w: 22,
          h: 86,
          axis: "y",
          min: 145,
          max: 330,
          speed: 88,
          dir: 1,
        },
        {
          x: 645,
          y: 265,
          w: 76,
          h: 22,
          axis: "x",
          min: 632,
          max: 710,
          speed: 78,
          dir: -1,
        },
      ],
      guards: [
        {
          x: 270,
          y: 80,
          radius: 15,
          baseAngle: Math.PI / 2,
          lookDirections: [Math.PI / 2, 0.25, Math.PI - 0.25],
          turnSpeed: 2.1,
          observeDuration: 0.9,
          visionRange: 170,
          visionFov: Math.PI / 3.4,
          patrolArea: { x: 195, y: 42, w: 155, h: 78 },
          patrolSpeed: 65,
          patrolAxis: "x",
        },
        {
          x: 500,
          y: 195,
          radius: 15,
          baseAngle: Math.PI,
          lookDirections: [Math.PI, -Math.PI / 2, 0, Math.PI / 2],
          turnSpeed: 2.4,
          observeDuration: 0.75,
          visionRange: 195,
          visionFov: Math.PI / 3.2,
          patrolArea: { x: 410, y: 162, w: 180, h: 66 },
          patrolSpeed: 72,
          patrolAxis: "x",
        },
        {
          x: 500,
          y: 495,
          radius: 15,
          baseAngle: -Math.PI / 2,
          lookDirections: [-Math.PI / 2, -Math.PI * 0.85, -Math.PI * 0.15],
          turnSpeed: 1.85,
          observeDuration: 1.05,
          visionRange: 200,
          visionFov: Math.PI / 3.2,
          patrolArea: { x: 410, y: 462, w: 180, h: 60 },
          patrolSpeed: 70,
          patrolAxis: "x",
        },
        {
          x: 710,
          y: 280,
          radius: 15,
          baseAngle: 0,
          lookDirections: [0, Math.PI / 2, Math.PI, -Math.PI / 2],
          turnSpeed: 2.6,
          observeDuration: 0.7,
          visionRange: 195,
          visionFov: Math.PI / 3.2,
          patrolArea: { x: 645, y: 215, w: 130, h: 130 },
          patrolSpeed: 66,
          patrolAxis: "y",
        },
      ],
    },
  ];

  let guards = [];

  function formatTime(seconds) {
    const clamped = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function updateTimerDisplay() {
    if (timeRemaining === null) {
      timerBadge.hidden = true;
      return;
    }
    timerBadge.hidden = false;
    timerBadge.textContent = formatTime(timeRemaining);
    if (timeRemaining <= 10) {
      timerBadge.className = "timer-badge critical";
    } else if (timeRemaining <= 20) {
      timerBadge.className = "timer-badge warning";
    } else {
      timerBadge.className = "timer-badge";
    }
  }

  function resetLevel(levelIndex = currentLevel) {
    currentLevel = clamp(levelIndex, 0, levels.length - 1);
    const level = levels[currentLevel];
    walls = level.walls || facilityWalls;
    blockers = (level.blockers || []).map((b) => ({ ...b }));

    player.x = 86;
    player.y = HEIGHT / 2;
    player.vx = 0;
    player.vy = 0;
    player.sneaking = false;
    player.angle = 0;

    guards = level.guards.map((g) => ({
      ...g,
      originX: g.x,
      originY: g.y,
      patrolDir: 1,
      waypointIndex: 0,
      dirIndex: 0,
      angle: g.lookDirections ? g.lookDirections[0] : g.baseAngle,
      targetAngle: g.lookDirections ? g.lookDirections[0] : g.baseAngle,
      observeTimer: g.observeDuration || 1.2,
      isObserving: true,
      detected: false,
    }));

    simTime = 0;
    alertFlash = 0;
    dangerLevel = 0;
    wasSpottedThisRun = false;
    timeRemaining = typeof level.timeLimit === "number" ? level.timeLimit : null;
    updateTimerDisplay();
    keys.clear();
    levelBadge.textContent = `LVL ${currentLevel + 1}`;
    objectiveText.textContent =
      currentLevel === 0
        ? "Objective: Reach the exit without entering guard vision"
        : `Objective: Reach Extraction (${level.name})`;
    levelCards.forEach((card) => {
      card.classList.toggle("active", Number(card.dataset.level) === currentLevel);
    });
  }

  function showOverlay(overlayToShow) {
    mainMenu.classList.toggle("hidden", overlayToShow !== mainMenu);
    instructionsPanel.classList.toggle("hidden", overlayToShow !== instructionsPanel);
    levelSelectPanel.classList.toggle("hidden", overlayToShow !== levelSelectPanel);
    levelCompletePanel.classList.toggle("hidden", overlayToShow !== levelCompletePanel);
    gameOverPanel.classList.toggle("hidden", overlayToShow !== gameOverPanel);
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

  nextLevelBtn.addEventListener("click", () => {
    currentLevel = (currentLevel + 1) % levels.length;
    startGame();
  });

  replayLevelBtn.addEventListener("click", startGame);
  completeMenuBtn.addEventListener("click", returnToMenu);
  retryLevelBtn.addEventListener("click", startGame);
  gameOverMenuBtn.addEventListener("click", returnToMenu);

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

  function rayRectIntersect(ox, oy, dx, dy, rect) {
    let tmin = -Infinity;
    let tmax = Infinity;

    if (Math.abs(dx) > 1e-8) {
      const tx1 = (rect.x - ox) / dx;
      const tx2 = (rect.x + rect.w - ox) / dx;
      tmin = Math.max(tmin, Math.min(tx1, tx2));
      tmax = Math.min(tmax, Math.max(tx1, tx2));
    } else if (ox < rect.x || ox > rect.x + rect.w) {
      return null;
    }

    if (Math.abs(dy) > 1e-8) {
      const ty1 = (rect.y - oy) / dy;
      const ty2 = (rect.y + rect.h - oy) / dy;
      tmin = Math.max(tmin, Math.min(ty1, ty2));
      tmax = Math.min(tmax, Math.max(ty1, ty2));
    } else if (oy < rect.y || oy > rect.y + rect.h) {
      return null;
    }

    if (tmax >= Math.max(tmin, 0)) {
      return tmin >= 0 ? tmin : tmax;
    }
    return null;
  }

  function castRay(ox, oy, angle, maxDist) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let closest = maxDist;

    for (const wall of walls) {
      const t = rayRectIntersect(ox, oy, dx, dy, wall);
      if (t !== null && t < closest) {
        closest = t;
      }
    }

    for (const blocker of blockers) {
      const t = rayRectIntersect(ox, oy, dx, dy, blocker);
      if (t !== null && t < closest) {
        closest = t;
      }
    }

    return {
      x: ox + dx * closest,
      y: oy + dy * closest,
      dist: closest,
    };
  }

  function hasLineOfSight(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-4) return true;
    const angle = Math.atan2(dy, dx);
    const hit = castRay(x1, y1, angle, dist);
    return hit.dist >= dist - 2;
  }

  function checkGuardDetection(guard, target) {
    const dx = target.x - guard.x;
    const dy = target.y - guard.y;
    const distance = Math.hypot(dx, dy);

    // Sneaking slightly reduces effective detection distance to reward stealth
    const effectiveRange = target.sneaking
      ? guard.visionRange * 0.88
      : guard.visionRange;

    const angleToTarget = Math.atan2(dy, dx);
    const angleDiff = Math.abs(normalizeAngle(angleToTarget - guard.angle));

    const unobstructed =
      distance <= effectiveRange + 65 &&
      hasLineOfSight(guard.x, guard.y, target.x, target.y);

    // Compute proximity danger (0..1) when approaching an unobstructed cone
    let proximity = 0;
    if (unobstructed) {
      const distFactor = clamp(
        1 - Math.max(0, distance - effectiveRange * 0.6) / (effectiveRange * 0.4 + 65),
        0,
        1
      );
      const halfFov = guard.visionFov / 2;
      const angleMargin = 0.42;
      const angleFactor = clamp(
        1 - Math.max(0, angleDiff - halfFov) / angleMargin,
        0,
        1
      );
      proximity = distFactor * angleFactor;
    }

    const visible =
      distance <= effectiveRange &&
      angleDiff <= guard.visionFov / 2 &&
      unobstructed;

    return { visible, distance, angleDiff, proximity };
  }

  function onPlayerDetected(guardIndex, guard, result) {
    alertFlash = 1;
    wasSpottedThisRun = true;
    canvas.dispatchEvent(
      new CustomEvent("visioncones:detected", {
        detail: {
          level: currentLevel + 1,
          guardIndex,
          distance: Math.round(result.distance),
          angleDiff: Number(result.angleDiff.toFixed(3)),
          guardX: guard.x,
          guardY: guard.y,
        },
      })
    );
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

    if (distSq >= entity.radius * entity.radius) return;

    if (distSq > 0.00001) {
      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = entity.radius - dist;
      entity.x += nx * overlap;
      entity.y += ny * overlap;

      // Cancel only the velocity component pushing into the wall for crisp diagonal sliding
      if (typeof entity.vx === "number" && typeof entity.vy === "number") {
        const vn = entity.vx * nx + entity.vy * ny;
        if (vn < 0) {
          entity.vx -= vn * nx;
          entity.vy -= vn * ny;
        }
      }
    } else {
      // Fallback when center is inside the rect: push out along shallowest axis
      const left = entity.x - rect.x;
      const right = rect.x + rect.w - entity.x;
      const top = entity.y - rect.y;
      const bottom = rect.y + rect.h - entity.y;
      const minOverlap = Math.min(left, right, top, bottom);

      if (minOverlap === left) {
        entity.x = rect.x - entity.radius;
        if (typeof entity.vx === "number" && entity.vx > 0) entity.vx = 0;
      } else if (minOverlap === right) {
        entity.x = rect.x + rect.w + entity.radius;
        if (typeof entity.vx === "number" && entity.vx < 0) entity.vx = 0;
      } else if (minOverlap === top) {
        entity.y = rect.y - entity.radius;
        if (typeof entity.vy === "number" && entity.vy > 0) entity.vy = 0;
      } else {
        entity.y = rect.y + rect.h + entity.radius;
        if (typeof entity.vy === "number" && entity.vy < 0) entity.vy = 0;
      }
    }
  }

  function moveAndCollidePlayer(dt) {
    const totalDx = player.vx * dt;
    const totalDy = player.vy * dt;
    const moveDist = Math.hypot(totalDx, totalDy);
    const maxStep = player.radius * 0.4;
    const steps = Math.max(1, Math.ceil(moveDist / maxStep));
    const stepDt = dt / steps;

    for (let s = 0; s < steps; s++) {
      player.x += player.vx * stepDt;
      player.y += player.vy * stepDt;

      // Two relaxation passes resolve corner contacts accurately
      for (let pass = 0; pass < 2; pass++) {
        for (const wall of walls) {
          resolveCircleRect(player, wall);
        }
        for (const blocker of blockers) {
          resolveCircleRect(player, blocker);
        }
        player.x = clamp(player.x, WALL_T + player.radius, WIDTH - WALL_T - player.radius);
        player.y = clamp(player.y, WALL_T + player.radius, HEIGHT - WALL_T - player.radius);
      }
    }
  }

  function update(dt) {
    if (gameState !== "playing") return;

    simTime += dt;

    if (timeRemaining !== null) {
      timeRemaining -= dt;
      updateTimerDisplay();
      if (timeRemaining <= 0) {
        timeRemaining = 0;
        updateTimerDisplay();
        gameState = "gameover";
        keys.clear();
        showOverlay(gameOverPanel);
        statusBadge.textContent = "TIME UP";
        statusBadge.className = "status alert";
        return;
      }
    }

    player.sneaking = keys.has("shift");
    const currentMaxSpeed = player.sneaking ? player.sneakSpeed : player.maxSpeed;

    let moveX = 0;
    let moveY = 0;

    if (keys.has("w") || keys.has("arrowup")) moveY -= 1;
    if (keys.has("s") || keys.has("arrowdown")) moveY += 1;
    if (keys.has("a") || keys.has("arrowleft")) moveX -= 1;
    if (keys.has("d") || keys.has("arrowright")) moveX += 1;

    if (moveX !== 0 || moveY !== 0) {
      const length = Math.hypot(moveX, moveY);
      const targetVx = (moveX / length) * currentMaxSpeed;
      const targetVy = (moveY / length) * currentMaxSpeed;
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

    // Move sliding security blockers smoothly along their predefined tracks
    for (const blocker of blockers) {
      if (blocker.axis === "x") {
        blocker.x += blocker.dir * blocker.speed * dt;
        if (blocker.x >= blocker.max) {
          blocker.x = blocker.max;
          blocker.dir = -1;
        } else if (blocker.x <= blocker.min) {
          blocker.x = blocker.min;
          blocker.dir = 1;
        }
      } else {
        blocker.y += blocker.dir * blocker.speed * dt;
        if (blocker.y >= blocker.max) {
          blocker.y = blocker.max;
          blocker.dir = -1;
        } else if (blocker.y <= blocker.min) {
          blocker.y = blocker.min;
          blocker.dir = 1;
        }
      }
    }

    moveAndCollidePlayer(dt);

    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

    let anyDetected = false;
    let maxProximity = 0;
    guards.forEach((guard, index) => {
      // Patrol using waypoint loop or back-and-forth inside the fixed patrol area
      const area = guard.patrolArea;
      if (guard.patrolPath && guard.patrolPath.length > 1) {
        const target = guard.patrolPath[guard.waypointIndex];
        const dx = target.x - guard.x;
        const dy = target.y - guard.y;
        const dist = Math.hypot(dx, dy);
        const step = guard.patrolSpeed * dt;
        if (dist <= step) {
          guard.x = target.x;
          guard.y = target.y;
          guard.waypointIndex = (guard.waypointIndex + 1) % guard.patrolPath.length;
        } else {
          guard.x += (dx / dist) * step;
          guard.y += (dy / dist) * step;
        }
      } else if (area) {
        if (guard.patrolAxis === "x") {
          guard.x += guard.patrolDir * guard.patrolSpeed * dt;
          const minX = area.x + guard.radius + 4;
          const maxX = area.x + area.w - guard.radius - 4;
          if (guard.x >= maxX) {
            guard.x = maxX;
            guard.patrolDir = -1;
          } else if (guard.x <= minX) {
            guard.x = minX;
            guard.patrolDir = 1;
          }
        } else {
          guard.y += guard.patrolDir * guard.patrolSpeed * dt;
          const minY = area.y + guard.radius + 4;
          const maxY = area.y + area.h - guard.radius - 4;
          if (guard.y >= maxY) {
            guard.y = maxY;
            guard.patrolDir = -1;
          } else if (guard.y <= minY) {
            guard.y = minY;
            guard.patrolDir = 1;
          }
        }
      }

      // Smoothly rotate between predefined viewing directions with observation intervals
      if (guard.lookDirections && guard.lookDirections.length > 0) {
        if (guard.isObserving) {
          guard.observeTimer -= dt;
          if (guard.observeTimer <= 0) {
            guard.isObserving = false;
            guard.dirIndex = (guard.dirIndex + 1) % guard.lookDirections.length;
            guard.targetAngle = guard.lookDirections[guard.dirIndex];
          }
        } else {
          const diff = normalizeAngle(guard.targetAngle - guard.angle);
          const maxStep = (guard.turnSpeed || 1.6) * dt;
          if (Math.abs(diff) <= maxStep) {
            guard.angle = guard.targetAngle;
            guard.isObserving = true;
            guard.observeTimer = guard.observeDuration || 1.2;
          } else {
            guard.angle = normalizeAngle(guard.angle + Math.sign(diff) * maxStep);
          }
        }
      }

      const wasDetected = guard.detected;
      const detection = checkGuardDetection(guard, player);
      guard.detected = detection.visible;
      if (detection.proximity > maxProximity) {
        maxProximity = detection.proximity;
      }

      if (guard.detected && !wasDetected) {
        onPlayerDetected(index, guard, detection);
      }
      if (guard.detected) anyDetected = true;
    });

    dangerLevel = anyDetected ? 1 : maxProximity;

    if (alertFlash > 0) {
      alertFlash = Math.max(0, alertFlash - dt * 2.4);
    }

    if (anyDetected) {
      statusBadge.textContent = "DETECTED";
      statusBadge.className = "status alert";
    } else if (dangerLevel > 0.25) {
      statusBadge.textContent = "CAUTION";
      statusBadge.className = "status caution";
    } else {
      statusBadge.textContent = "CLEAR";
      statusBadge.className = "status safe";
    }

    // Check if the player reached the extraction exit pad
    const inExit =
      player.x >= extractionZone.x &&
      player.x <= extractionZone.x + extractionZone.w &&
      player.y >= extractionZone.y &&
      player.y <= extractionZone.y + extractionZone.h;

    if (inExit) {
      gameState = "complete";
      keys.clear();
      const isLast = currentLevel === levels.length - 1;
      if (isLast) {
        completeSubtitle.textContent = wasSpottedThisRun
          ? "All sectors cleared! Try a flawless undetected run next."
          : "All sectors cleared completely undetected! You completed Vision Cones.";
        nextLevelBtn.textContent = "Play Again (Lvl 1)";
      } else if (currentLevel === 0) {
        completeSubtitle.textContent = wasSpottedThisRun
          ? "Exit reached! Next time try avoiding guard vision completely."
          : "Level 1 Complete! You reached the exit without entering guard vision.";
        nextLevelBtn.textContent = "Proceed to Level 2";
      } else {
        completeSubtitle.textContent = wasSpottedThisRun
          ? `Exit reached on Level ${currentLevel + 1}: ${levels[currentLevel].name}.`
          : `Level ${currentLevel + 1} (${levels[currentLevel].name}) cleared undetected!`;
        nextLevelBtn.textContent = `Proceed to Level ${currentLevel + 2}`;
      }
      showOverlay(levelCompletePanel);
      statusBadge.textContent = "EXTRACTED";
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

  function drawBlockers() {
    for (const b of blockers) {
      // Draw subtle track rail
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      if (b.axis === "x") {
        const cy = b.y + b.h / 2;
        ctx.moveTo(b.min + b.w / 2, cy);
        ctx.lineTo(b.max + b.w / 2, cy);
      } else {
        const cx = b.x + b.w / 2;
        ctx.moveTo(cx, b.min + b.h / 2);
        ctx.lineTo(cx, b.max + b.h / 2);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Soft drop shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(b.x + 3, b.y + 4, b.w, b.h);

      // Steel barrier body
      ctx.fillStyle = "#334155";
      ctx.fillRect(b.x, b.y, b.w, b.h);

      // Hazard stripe accent
      ctx.strokeStyle = "rgba(245, 158, 11, 0.85)";
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);

      // Inner amber core bar
      ctx.fillStyle = "rgba(245, 158, 11, 0.45)";
      if (b.w > b.h) {
        ctx.fillRect(b.x + 6, b.y + b.h / 2 - 2, b.w - 12, 4);
      } else {
        ctx.fillRect(b.x + b.w / 2 - 2, b.y + 6, 4, b.h - 12);
      }
      ctx.restore();
    }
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

  function drawVisionCone(x, y, angle, range, fov, rgb, edgeAlpha) {
    const steps = 42;
    const startAngle = angle - fov / 2;

    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i <= steps; i++) {
      const rayAngle = startAngle + (fov * i) / steps;
      const hit = castRay(x, y, rayAngle, range);
      ctx.lineTo(hit.x, hit.y);
    }
    ctx.closePath();

    // Smooth radial gradient overlay fading outward
    const grad = ctx.createRadialGradient(x, y, 8, x, y, range);
    grad.addColorStop(0, `rgba(${rgb}, ${edgeAlpha + 0.16})`);
    grad.addColorStop(0.65, `rgba(${rgb}, ${edgeAlpha})`);
    grad.addColorStop(1, `rgba(${rgb}, 0.03)`);

    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = `rgba(${rgb}, ${Math.min(0.85, edgeAlpha + 0.35)})`;
    ctx.lineWidth = 1.4;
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

    // Ground glow halo (tighter when sneaking; amber tint when near danger)
    const haloRadius = p.sneaking ? p.radius + 7 : p.radius + 12;
    const isCaution = dangerLevel > 0.25 && dangerLevel < 1;
    const haloColor = isCaution
      ? `245, 158, 11`
      : p.sneaking
      ? `52, 211, 153`
      : `56, 189, 248`;
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, haloRadius);
    halo.addColorStop(0, `rgba(${haloColor}, ${p.sneaking ? 0.24 : 0.35})`);
    halo.addColorStop(1, `rgba(${haloColor}, 0)`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle dashed stealth ring when holding Shift
    if (p.sneaking) {
      ctx.strokeStyle = "rgba(52, 211, 153, 0.5)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Proximity danger warning ring around player
    if (isCaution) {
      ctx.strokeStyle = `rgba(245, 158, 11, ${0.3 + dangerLevel * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 10 + Math.sin(simTime * 10) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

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

  function drawPatrolAreas() {
    ctx.save();
    for (const guard of guards) {
      if (!guard.patrolArea) continue;
      const area = guard.patrolArea;
      ctx.fillStyle = guard.detected
        ? "rgba(239, 68, 68, 0.08)"
        : "rgba(245, 158, 11, 0.045)";
      ctx.fillRect(area.x, area.y, area.w, area.h);

      ctx.strokeStyle = guard.detected
        ? "rgba(239, 68, 68, 0.38)"
        : "rgba(245, 158, 11, 0.24)";
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(area.x + 0.5, area.y + 0.5, area.w - 1, area.h - 1);
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawGuard(g) {
    ctx.save();
    ctx.translate(g.x, g.y);

    // Ground alert ring
    const accent = g.detected ? "239, 68, 68" : "245, 158, 11";
    ctx.fillStyle = `rgba(${accent}, 0.14)`;
    ctx.strokeStyle = `rgba(${accent}, 0.55)`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, g.radius + 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(g.angle);

    // Angular heavy armor torso/shoulders (visually distinct from player)
    ctx.fillStyle = g.detected ? "#991b1b" : "#b45309";
    ctx.strokeStyle = g.detected ? "#fecaca" : "#fde68a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-g.radius * 0.72, -g.radius * 1.0, g.radius * 1.35, g.radius * 2.0, 4);
    ctx.fill();
    ctx.stroke();

    // Tactical helmet block
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = g.detected ? "#f87171" : "#fbbf24";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(1, 0, g.radius * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dual-optic visor eyes
    ctx.fillStyle = g.detected ? "#ff4d4d" : "#fcd34d";
    ctx.beginPath();
    ctx.arc(6, -3.5, 2.2, 0, Math.PI * 2);
    ctx.arc(6, 3.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Directional sight pointer
    ctx.fillStyle = g.detected ? "#fecaca" : "#fde68a";
    ctx.beginPath();
    ctx.moveTo(g.radius + 9, 0);
    ctx.lineTo(g.radius + 2, -4.5);
    ctx.lineTo(g.radius + 2, 4.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Floating alert icon when player is detected
    if (g.detected) {
      ctx.save();
      ctx.fillStyle = "#ef4444";
      ctx.font = "800 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText("!", g.x, g.y - g.radius - 10);
      ctx.restore();
    }
  }

  function render() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawFloors();
    drawPatrolAreas();

    // Player vision cone
    drawVisionCone(
      player.x,
      player.y,
      player.angle,
      player.visionRange,
      player.visionFov,
      "56, 189, 248",
      0.14
    );

    // Guard vision cones (rotate with each guard's facing direction)
    for (const guard of guards) {
      if (guard.detected) {
        drawVisionCone(
          guard.x,
          guard.y,
          guard.angle,
          guard.visionRange,
          guard.visionFov,
          "239, 68, 68",
          0.26
        );
      } else {
        drawVisionCone(
          guard.x,
          guard.y,
          guard.angle,
          guard.visionRange,
          guard.visionFov,
          "245, 158, 11",
          0.18
        );
      }
    }

    drawWalls();
    drawBlockers();

    for (const guard of guards) {
      if (guard.detected) {
        ctx.save();
        ctx.strokeStyle = "rgba(239, 68, 68, 0.7)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(guard.x, guard.y);
        ctx.lineTo(player.x, player.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      drawGuard(guard);
    }

    drawPlayer(player);

    // Subtle amber border warning when approaching a dangerous viewing area
    if (dangerLevel > 0.25 && dangerLevel < 1) {
      ctx.save();
      ctx.strokeStyle = `rgba(245, 158, 11, ${(dangerLevel - 0.25) * 0.55})`;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, WIDTH - 6, HEIGHT - 6);
      ctx.restore();
    }

    // Subtle red screen-edge alert flash on detection event
    if (alertFlash > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${alertFlash * 0.75})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, WIDTH - 8, HEIGHT - 8);
      ctx.restore();
    }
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
