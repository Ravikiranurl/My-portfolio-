/* Pure HTML5 Canvas 2D Fallback: Galaxy Zoom -> Executive Obsidian Astrolabe
 * Includes twinkling connected star constellation lines for non-WebGL / mobile devices.
 */
window.createFallbackScene = function createFallbackScene(canvas, data, callbacks) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  let width = 1, height = 1, dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  let rafId = 0, disposed = false;

  const state = {
    intro: 0, zoom: 1, targetZoom: 1, yaw: 0, targetYaw: 0,
    offsetX: 0.2, targetOffsetX: 0.2, explode: 0, targetExplode: 0,
    autoRotate: true, reduceMotion: false,
    time: 0, dragging: false, lastX: 0,
    frames: 0, fpsLast: performance.now(), fps: 60
  };

  const stars = Array.from({ length: 76 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.8 + Math.random() * 1.8,
    p: Math.random() * Math.PI * 2
  }));

  const edges = [];
  for (let i = 0; i < stars.length; i++) {
    let links = 0;
    for (let j = i + 1; j < stars.length; j++) {
      if (Math.hypot(stars[i].x - stars[j].x, stars[i].y - stars[j].y) < 0.16 && links < 2) {
        edges.push([i, j]);
        links++;
      }
    }
  }

  function resize() {
    width = Math.max(1, canvas.clientWidth || window.innerWidth);
    height = Math.max(1, canvas.clientHeight || window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function render(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(render);
    const dt = state.reduceMotion ? 0 : 0.016;
    state.time += dt;
    if (state.intro < 1) state.intro = state.reduceMotion ? 1 : Math.min(1, state.intro + 0.01);
    const ease = 1 - Math.pow(1 - state.intro, 3);

    if (state.autoRotate && !state.dragging && !state.reduceMotion) state.targetYaw += 0.004;
    state.yaw += (state.targetYaw - state.yaw) * 0.08;
    state.zoom += (state.targetZoom - state.zoom) * 0.08;
    state.offsetX += (state.targetOffsetX - state.offsetX) * 0.08;
    state.explode += (state.targetExplode - state.explode) * 0.08;

    state.frames++;
    if (now - state.fpsLast >= 650) {
      state.fps = Math.round((state.frames * 1000) / (now - state.fpsLast));
      state.frames = 0; state.fpsLast = now;
      if (callbacks && callbacks.onTelemetry) {
        callbacks.onTelemetry({
          engine: "SPACE CANVAS",
          fps: state.fps,
          angles: `${Math.round((state.yaw * 180) / Math.PI) % 360}° / 0°`
        });
      }
    }

    ctx.fillStyle = "#03050a";
    ctx.fillRect(0, 0, width, height);

    // Constellation lines
    ctx.strokeStyle = "rgba(219, 228, 240, 0.22)";
    ctx.lineWidth = 1;
    edges.forEach(([i, j]) => {
      const a = stars[i], b = stars[j];
      ctx.beginPath();
      ctx.moveTo(a.x * width, a.y * height);
      ctx.lineTo(b.x * width, b.y * height);
      ctx.stroke();
    });

    stars.forEach((s) => {
      const a = 0.4 + 0.45 * Math.sin(state.time * 1.8 + s.p);
      ctx.fillStyle = `rgba(248, 250, 252, ${a})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Obsidian architectural core + gold & platinum meridian rings
    const cx = width * (0.5 + state.offsetX * ease);
    const cy = height * 0.5;
    const baseR = Math.min(width, height) * 0.16 * (0.25 + 0.75 * ease) * state.zoom;

    // Meridian rings
    ctx.save();
    ctx.translate(cx, cy);
    [
      { rx: 1.55, ry: 0.65, rot: 0.35 + state.time * 0.18, col: "rgba(228, 191, 118, 0.72)", lw: 1.8 },
      { rx: 1.82, ry: 0.55, rot: -0.58 - state.time * 0.12, col: "rgba(154, 166, 184, 0.58)", lw: 1.3 },
      { rx: 2.08, ry: 0.48, rot: 0.15, col: "rgba(226, 232, 240, 0.26)", lw: 1.0 }
    ].forEach((r) => {
      ctx.save();
      ctx.rotate(r.rot);
      ctx.strokeStyle = r.col;
      ctx.lineWidth = r.lw;
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * (r.rx + state.explode * 0.3), baseR * r.ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();

    // Faceted dark obsidian hexagon silhouette core
    const g = ctx.createRadialGradient(cx - baseR * 0.3, cy - baseR * 0.3, 4, cx, cy, baseR);
    g.addColorStop(0, "#242c3b");
    g.addColorStop(0.55, "#0d111a");
    g.addColorStop(1, "#05070c");
    ctx.fillStyle = g;
    ctx.strokeStyle = "rgba(230, 193, 122, 0.48)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + state.yaw * 0.5;
      const x = cx + Math.cos(a) * baseR;
      const y = cy + Math.sin(a) * baseR;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function onDown(e) { state.dragging = true; state.lastX = e.clientX; }
  function onMove(e) {
    if (!state.dragging) return;
    state.targetYaw += (e.clientX - state.lastX) * 0.007;
    state.lastX = e.clientX;
  }
  function onUp() { state.dragging = false; }

  resize();
  window.addEventListener("resize", resize);
  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  rafId = requestAnimationFrame(render);

  return {
    engineName: "SPACE CANVAS",
    setChapter(ch) {
      state.targetOffsetX = width < 1060 ? 0 : ch === "hero" || ch === "pillars" ? 0.2 : ch === "experience" || ch === "contact" ? -0.2 : 0;
    },
    setPreset(k) { state.targetZoom = k === "ai" ? 0.55 : k === "automotive" ? 1.25 : 1.0; },
    setFocus() {},
    setExperience() {},
    setMood() {},
    setExplode(v) { state.targetExplode = v; },
    setAutoRotate(f) { state.autoRotate = f; },
    setReduceMotion(f) { state.reduceMotion = f; if (f) state.intro = 1; },
    resetView() { state.intro = 0; state.targetZoom = 1.0; },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    }
  };
};
