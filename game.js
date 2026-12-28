(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const statusBadge = document.getElementById("status-badge");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const GRID_SIZE = 40;

  const keys = new Set();
  const mouse = { x: WIDTH / 2, y: HEIGHT / 2 };

  const player = {
    x: 100,
    y: HEIGHT / 2,
    radius: 14,
    speed: 220,
    angle: 0,
    visionRange: 210,
    visionFov: Math.PI / 3,
  };

  const guards = [
    {
      x: 520,
      y: 160,
      radius: 15,
      angle: Math.PI / 2,
      baseAngle: Math.PI / 2,
      sweepRange: 0.9,
      sweepSpeed: 0.9,
      visionRange: 220,
      visionFov: Math.PI / 3.4,
      detected: false,
    },
    {
      x: 720,
      y: 380,
      radius: 15,
      angle: -Math.PI * 0.75,
      baseAngle: -Math.PI * 0.75,
      sweepRange: 0.75,
      sweepSpeed: 1.15,
      visionRange: 200,
      visionFov: Math.PI / 3.6,
      detected: false,
    },
  ];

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

  function update(dt, elapsed) {
    let moveX = 0;
    let moveY = 0;

    if (keys.has("w") || keys.has("arrowup")) moveY -= 1;
    if (keys.has("s") || keys.has("arrowdown")) moveY += 1;
    if (keys.has("a") || keys.has("arrowleft")) moveX -= 1;
    if (keys.has("d") || keys.has("arrowright")) moveX += 1;

    if (moveX !== 0 || moveY !== 0) {
      const length = Math.hypot(moveX, moveY);
      player.x += (moveX / length) * player.speed * dt;
      player.y += (moveY / length) * player.speed * dt;
    }

    player.x = clamp(player.x, player.radius, WIDTH - player.radius);
    player.y = clamp(player.y, player.radius, HEIGHT - player.radius);
    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

    let anyDetected = false;
    for (const guard of guards) {
      guard.angle =
        guard.baseAngle + Math.sin(elapsed * guard.sweepSpeed) * guard.sweepRange;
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

  function drawGrid() {
    ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;

    ctx.beginPath();
    for (let x = 0; x <= WIDTH; x += GRID_SIZE) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT);
    }
    for (let y = 0; y <= HEIGHT; y += GRID_SIZE) {
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
    }
    ctx.stroke();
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

    // Direction indicator
    ctx.beginPath();
    ctx.moveTo(radius * 0.4, 0);
    ctx.lineTo(radius + 6, 0);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawGrid();

    // Player vision cone
    drawVisionCone(
      player.x,
      player.y,
      player.angle,
      player.visionRange,
      player.visionFov,
      "rgba(56, 189, 248, 0.16)",
      "rgba(56, 189, 248, 0.45)"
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

    // Draw guards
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

    // Draw player
    drawEntity(
      player.x,
      player.y,
      player.radius,
      player.angle,
      "#38bdf8",
      "#e0f2fe"
    );
  }

  let lastTime = performance.now();
  const startTime = lastTime;

  function gameLoop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    const elapsed = (now - startTime) / 1000;
    lastTime = now;

    update(dt, elapsed);
    render();
    requestAnimationFrame(gameLoop);
  }

  requestAnimationFrame(gameLoop);
})();
