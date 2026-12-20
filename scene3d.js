/* Three.js WebGL 2 Executive Space Scene:
 * Deep Spiral Galaxy Zoom-In + Connected Star Constellations + Minimalist
 * Obsidian & Brushed Champagne-Gold Architectural Astrolabe (Swiss Tourbillon aesthetic).
 * Adaptive quality + full touch drag & pinch-to-zoom for PC & mobile.
 */
window.createThreeScene = function createThreeScene(canvas, data, callbacks) {
  if (!window.THREE) return null;
  const THREE = window.THREE;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    });
  } catch (err) {
    return null;
  }

  let width = Math.max(1, canvas.clientWidth || window.innerWidth);
  let height = Math.max(1, canvas.clientHeight || window.innerHeight);
  const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "") || width < 768;

  renderer.setClearColor(0x03050a, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 220);
  // Opening far-galaxy vantage point
  camera.position.set(0, 4.6, 32.0);

  /* ----------------------------------------------------------
   * Procedural Executive Studio Environment (PMREM Softboxes)
   * Gives obsidian facets, brushed titanium & champagne gold real reflections
   * ---------------------------------------------------------- */
  function createEnvMap(warmHex, coolHex) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d");

    const bg = ctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, "#141923");
    bg.addColorStop(0.5, "#05070c");
    bg.addColorStop(1, "#0d1118");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);

    function softbox(x, y, rx, ry, col, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
      g.addColorStop(0, col);
      g.addColorStop(0.4, col);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = alpha;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    softbox(256, 34, 180, 22, "#f8fafc", 0.92);
    softbox(390, 96, 110, 48, warmHex, 0.85);
    softbox(115, 112, 115, 50, coolHex, 0.72);
    softbox(256, 218, 160, 30, "#94a3b8", 0.35);

    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.encoding = THREE.sRGBEncoding;

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const rt = pmrem.fromEquirectangular(tex);
    tex.dispose();
    pmrem.dispose();
    return rt.texture;
  }

  let envTex = createEnvMap("#f5c77e", "#cbd5e1");
  scene.environment = envTex;

  /* ----------------------------------------------------------
   * 1. Refined Deep Spiral Galaxy Backdrop (Restrained & Cinematic)
   * ---------------------------------------------------------- */
  const galaxyGroup = new THREE.Group();
  galaxyGroup.rotation.set(0.42, -0.22, 0.14);
  scene.add(galaxyGroup);

  const starCount = isMobile ? 1200 : 2500;
  const gPos = new Float32Array(starCount * 3);
  const gCol = new Float32Array(starCount * 3);
  const gSize = new Float32Array(starCount);

  const cWarm = new THREE.Color(0xf6d8a6);
  const cSilver = new THREE.Color(0xe2e8f0);
  const cSlate = new THREE.Color(0x93a8c7);

  for (let i = 0; i < starCount; i++) {
    const arm = i % 4;
    const radius = Math.pow(Math.random(), 0.74) * 42;
    const spin = radius * 0.26;
    const branch = (arm / 4) * Math.PI * 2;
    const scatter = 0.4 + radius * 0.09;

    gPos[i * 3] = Math.cos(branch + spin) * radius + (Math.random() - 0.5) * scatter * 2.2;
    gPos[i * 3 + 1] = (Math.random() - 0.5) * (radius < 6 ? 3.2 : scatter * 1.45);
    gPos[i * 3 + 2] = Math.sin(branch + spin) * radius + (Math.random() - 0.5) * scatter * 2.2 - 18;

    const t = Math.min(1, radius / 34);
    const col = cWarm.clone().lerp(t < 0.5 ? cSilver : cSlate, t);
    gCol[i * 3] = col.r;
    gCol[i * 3 + 1] = col.g;
    gCol[i * 3 + 2] = col.b;
    gSize[i] = 8 + Math.random() * 20;
  }

  const gGeo = new THREE.BufferGeometry();
  gGeo.setAttribute("position", new THREE.BufferAttribute(gPos, 3));
  gGeo.setAttribute("aColor", new THREE.BufferAttribute(gCol, 3));
  gGeo.setAttribute("aSize", new THREE.BufferAttribute(gSize, 1));

  const gMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      uniform float uTime;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vTwinkle = 0.7 + 0.3 * sin(uTime * 1.4 + position.x * 0.35 + position.z * 0.25);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (16.0 / max(1.0, -mv.z)), 1.2, 16.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        float glow = pow(smoothstep(0.5, 0.0, d), 2.3);
        gl_FragColor = vec4(vColor, glow * vTwinkle * 0.78);
      }
    `
  });
  galaxyGroup.add(new THREE.Points(gGeo, gMat));

  // Subtle deep cosmic vignette haze behind centerpiece
  const nebulaMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColorA: { value: new THREE.Color(0x94a3b8) },
      uColorB: { value: new THREE.Color(0xd4a359) }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5);
        float core = pow(smoothstep(0.5, 0.0, d), 2.8);
        vec3 col = mix(uColorA, uColorB, smoothstep(0.35, 0.0, d) * 0.55);
        gl_FragColor = vec4(col, core * 0.2);
      }
    `
  });
  const nebulaPlane = new THREE.Mesh(new THREE.PlaneGeometry(66, 66), nebulaMat);
  nebulaPlane.position.set(0, 0, -44);
  scene.add(nebulaPlane);

  /* ----------------------------------------------------------
   * 2. Connected Star Constellation Lines (Refined Celestial Web)
   * ---------------------------------------------------------- */
  const constGroup = new THREE.Group();
  scene.add(constGroup);

  const nodeCount = isMobile ? 54 : 96;
  const nodes = [];
  const nodePos = new Float32Array(nodeCount * 3);

  for (let i = 0; i < nodeCount; i++) {
    const r = 5.4 + Math.random() * 19.0;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = (Math.random() - 0.5) * 16.5;
    const z = r * Math.sin(phi) * Math.sin(theta) - 3.0;
    nodes.push(new THREE.Vector3(x, y, z));
    nodePos[i * 3] = x;
    nodePos[i * 3 + 1] = y;
    nodePos[i * 3 + 2] = z;
  }

  const lineVerts = [];
  const maxDist = isMobile ? 7.0 : 6.1;
  for (let i = 0; i < nodeCount; i++) {
    let links = 0;
    for (let j = i + 1; j < nodeCount; j++) {
      if (nodes[i].distanceTo(nodes[j]) < maxDist && links < 3) {
        lineVerts.push(
          nodes[i].x, nodes[i].y, nodes[i].z,
          nodes[j].x, nodes[j].y, nodes[j].z
        );
        links++;
      }
    }
  }

  const constLineGeo = new THREE.BufferGeometry();
  constLineGeo.setAttribute("position", new THREE.Float32BufferAttribute(lineVerts, 3));
  const constLineMat = new THREE.LineBasicMaterial({
    color: 0xdbe4f0,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending
  });
  constGroup.add(new THREE.LineSegments(constLineGeo, constLineMat));

  const constNodeGeo = new THREE.BufferGeometry();
  constNodeGeo.setAttribute("position", new THREE.BufferAttribute(nodePos, 3));
  const constNodeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xf8fafc) }
    },
    vertexShader: `
      uniform float uTime;
      varying float vGlow;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vGlow = 0.62 + 0.38 * sin(uTime * 1.9 + position.x * 0.7 + position.y * 0.5);
        gl_PointSize = clamp(105.0 / max(1.5, -mv.z), 2.2, 9.5);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vGlow;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        float s = pow(smoothstep(0.5, 0.0, d), 1.9);
        gl_FragColor = vec4(uColor, s * vGlow * 0.92);
      }
    `
  });
  constGroup.add(new THREE.Points(constNodeGeo, constNodeMat));

  /* ----------------------------------------------------------
   * 3. Executive Centerpiece: Obsidian Facet Core & Meridian Astrolabe
   * ---------------------------------------------------------- */
  const heroRoot = new THREE.Group();
  heroRoot.position.set(2.05, 0, 0);
  scene.add(heroRoot);

  // Subtle architectural lighting
  const keyLight = new THREE.DirectionalLight(0xffe6bd, 2.1);
  keyLight.position.set(7, 5, 5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xcbd5e1, 1.7);
  rimLight.position.set(-6, 3, -4);
  scene.add(rimLight);

  const accentLight = new THREE.PointLight(0xf59e0b, 1.8, 12);
  accentLight.position.set(2.6, 1.4, 2.2);
  scene.add(accentLight);

  const interactables = [];
  function registerInteractive(mesh, label, action) {
    mesh.userData.label = label;
    mesh.userData.action = action;
    interactables.push(mesh);
  }

  // Central dark matte-satin obsidian faceted monolith sphere
  const coreGroup = new THREE.Group();
  heroRoot.add(coreGroup);

  const obsidianMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f141e,
    metalness: 0.84,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.14,
    flatShading: true,
    envMapIntensity: 1.9
  });

  const facetGeo = new THREE.IcosahedronGeometry(1.18, 1);
  const obsidianCore = new THREE.Mesh(facetGeo, obsidianMat);
  registerInteractive(obsidianCore, "Obsidian Facet Core", { type: "pillar", id: "ai" });
  coreGroup.add(obsidianCore);

  // Razor-thin luminous gold-silver wireframe over obsidian facets
  const facetWireMat = new THREE.LineBasicMaterial({
    color: 0xe6c17a,
    transparent: true,
    opacity: 0.34
  });
  const facetWire = new THREE.LineSegments(new THREE.EdgesGeometry(facetGeo), facetWireMat);
  facetWire.scale.setScalar(1.008);
  coreGroup.add(facetWire);

  // Inner subtle warm ambient pulse core visible along facet depth
  const innerCoreMat = new THREE.MeshBasicMaterial({
    color: 0xd4a359,
    transparent: true,
    opacity: 0.18,
    wireframe: true
  });
  const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), innerCoreMat);
  coreGroup.add(innerCore);

  // Precision Swiss-Watch Meridian & Gimbal Rings
  const ringsGroup = new THREE.Group();
  heroRoot.add(ringsGroup);

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe4bf76,
    metalness: 0.94,
    roughness: 0.18,
    clearcoat: 0.8,
    envMapIntensity: 2.1
  });

  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: 0x9aa6b8,
    metalness: 0.95,
    roughness: 0.22,
    clearcoat: 0.7,
    envMapIntensity: 2.0
  });

  // Ring 1: Precision Champagne-Gold Outer Gimbal Ring with degree tick notches
  const gimbal1 = new THREE.Group();
  gimbal1.rotation.set(0.32, 0.2, -0.18);
  const ring1Mesh = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.024, 20, 128), goldMat);
  registerInteractive(ring1Mesh, "Champagne Meridian Ring", { type: "pillar", id: "service" });
  gimbal1.add(ring1Mesh);

  // Minimalist machined degree tick markers around outer ring
  const tickGeo = new THREE.BoxGeometry(0.014, 0.09, 0.028);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isMajor = i % 3 === 0;
    const tick = new THREE.Mesh(tickGeo, isMajor ? goldMat : titaniumMat);
    tick.scale.y = isMajor ? 1.45 : 0.72;
    tick.position.set(Math.cos(a) * 1.97, Math.sin(a) * 1.97, 0);
    tick.rotation.z = a - Math.PI / 2;
    gimbal1.add(tick);
  }
  ringsGroup.add(gimbal1);

  // Ring 2: Counter-rotating Satin Titanium Meridian
  const gimbal2 = new THREE.Group();
  gimbal2.rotation.set(-0.62, 0.55, 0.25);
  const ring2Mesh = new THREE.Mesh(new THREE.TorusGeometry(2.16, 0.018, 18, 128), titaniumMat);
  gimbal2.add(ring2Mesh);
  ringsGroup.add(gimbal2);

  // Ring 3: Ultra-thin Equatorial Reference Hairline
  const gimbal3 = new THREE.Group();
  gimbal3.rotation.set(Math.PI * 0.44, -0.25, 0.08);
  const ring3Mesh = new THREE.Mesh(
    new THREE.TorusGeometry(2.44, 0.008, 12, 128),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.34 })
  );
  gimbal3.add(ring3Mesh);
  ringsGroup.add(gimbal3);

  // Delicate outer orbital arc fragments for architectural balance
  const arcMat = new THREE.MeshBasicMaterial({
    color: 0xe4bf76,
    transparent: true,
    opacity: 0.48
  });
  for (let k = 0; k < 2; k++) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(2.74, 0.009, 10, 64, Math.PI * 0.28),
      arcMat
    );
    arc.rotation.set(Math.PI * 0.36, 0, k * Math.PI + 0.5);
    ringsGroup.add(arc);
  }

  /* ----------------------------------------------------------
   * 4. Experience Orbital Track (5 Minimalist Jewel Markers)
   * ---------------------------------------------------------- */
  const orbitGroup = new THREE.Group();
  orbitGroup.rotation.set(0.26, 0.1, -0.12);
  heroRoot.add(orbitGroup);

  const orbitTrack = new THREE.Mesh(
    new THREE.TorusGeometry(2.96, 0.006, 8, 128),
    new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.2 })
  );
  orbitTrack.rotation.x = Math.PI / 2;
  orbitGroup.add(orbitTrack);

  const expMarkers = [];
  data.experience.forEach((role, idx) => {
    const a = ((role.angle || idx * 72) * Math.PI) / 180;
    const holder = new THREE.Group();
    holder.position.set(Math.cos(a) * 2.96, 0, Math.sin(a) * 2.96);

    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(role.accent),
      emissive: new THREE.Color(role.accent),
      emissiveIntensity: idx === 0 ? 1.8 : 0.45,
      roughness: 0.14,
      metalness: 0.5
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 20, 20), mat);
    registerInteractive(orb, `${role.index} · ${role.company}`, { type: "experience", index: idx });
    holder.add(orb);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.008, 8, 32),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(role.accent),
        transparent: true,
        opacity: idx === 0 ? 0.9 : 0.22
      })
    );
    holder.add(halo);

    orbitGroup.add(holder);
    expMarkers.push({ holder, orb, halo, mat, idx });
  });

  /* ----------------------------------------------------------
   * State, Opening Galaxy Zoom & Mobile Touch Controls
   * ---------------------------------------------------------- */
  const state = {
    chapter: "hero",
    focus: "all",
    mood: "amber",
    activeExpIdx: 0,
    explode: 0.0,
    targetExplode: 0.0,
    autoRotate: true,
    reduceMotion: false,
    introProgress: 0,
    introDone: false,
    userYaw: 0,
    targetYaw: 0,
    userPitch: 0,
    targetPitch: 0,
    zoomScale: 1.0,
    targetZoomScale: 1.0,
    orbitYaw: 0,
    targetOrbitYaw: 0,
    pointerX: 0,
    pointerY: 0,
    dragging: false,
    dragMoved: false,
    lastX: 0,
    lastY: 0,
    pinchDist: 0,
    time: 0,
    frames: 0,
    fpsLast: performance.now(),
    fps: 60
  };

  const targetRootPos = new THREE.Vector3(2.05, 0, 0);
  const targetCamZ = { value: 8.4 };
  const targetAccentColor = new THREE.Color(0xe6c17a);

  function updateLayoutForChapter(ch) {
    const narrow = width < 1060;
    if (narrow) {
      targetRootPos.set(0, 0.12, 0);
      targetCamZ.value = ch === "inspector" ? 8.8 : 10.2;
      return;
    }
    switch (ch) {
      case "hero":
        targetRootPos.set(2.05, -0.02, 0);
        targetCamZ.value = 8.4;
        break;
      case "pillars":
        targetRootPos.set(2.15, 0.04, 0);
        targetCamZ.value = 8.0;
        break;
      case "experience":
        targetRootPos.set(-2.25, 0.0, 0);
        targetCamZ.value = 8.3;
        break;
      case "credentials":
        targetRootPos.set(0, 0.18, -0.5);
        targetCamZ.value = 9.6;
        break;
      case "inspector":
        targetRootPos.set(0, 0.15, 0);
        targetCamZ.value = 8.2;
        break;
      case "contact":
        targetRootPos.set(-2.15, 0.0, -0.2);
        targetCamZ.value = 8.9;
        break;
      default:
        targetRootPos.set(0, 0, 0);
        targetCamZ.value = 8.4;
    }
  }

  function applyPalette() {
    const m = data.lightingMoods[state.mood] || data.lightingMoods.amber;
    if (state.focus === "service") {
      targetAccentColor.setHex(0xe6c17a);
      constLineMat.color.setHex(0xf6dfad);
    } else if (state.focus === "ai") {
      targetAccentColor.setHex(0x7dd3fc);
      constLineMat.color.setHex(0xbae6fd);
    } else if (state.focus === "mobility") {
      targetAccentColor.setHex(0x6ee7b7);
      constLineMat.color.setHex(0xa7f3d0);
    } else {
      targetAccentColor.setHex(m.key);
      constLineMat.color.setHex(0xdbe4f0);
    }
    accentLight.color.copy(targetAccentColor);
    nebulaMat.uniforms.uColorA.value.setHex(m.rim);
    nebulaMat.uniforms.uColorB.value.copy(targetAccentColor);
  }

  function replayIntroZoom() {
    state.introProgress = state.reduceMotion ? 1 : 0;
    state.introDone = state.reduceMotion;
    state.targetZoomScale = 1.0;
    state.targetYaw = 0;
    state.targetPitch = 0;
    if (!state.reduceMotion) {
      camera.position.set(0, 4.6, 32.0);
    }
  }

  /* ----------------------------------------------------------
   * Pointer, Raycast & Mobile Touch Pinch Controls
   * ---------------------------------------------------------- */
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2(-10, -10);

  function updateHover(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(interactables, false);
    if (hits.length > 0 && hits[0].object.userData.label) {
      if (callbacks && callbacks.onHover) {
        callbacks.onHover({ label: hits[0].object.userData.label, x: clientX, y: clientY });
      }
      return hits[0].object;
    }
    if (callbacks && callbacks.onHover) callbacks.onHover(null);
    return null;
  }

  function onPointerDown(e) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    state.dragging = true;
    state.dragMoved = false;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
  }

  function onPointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    state.pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    state.pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;

    if (state.dragging) {
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      if (Math.hypot(dx, dy) > 2) state.dragMoved = true;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.targetYaw += dx * 0.0068;
      state.targetPitch = Math.max(-0.6, Math.min(0.65, state.targetPitch + dy * 0.005));
      if (callbacks && callbacks.onHover) callbacks.onHover(null);
      return;
    }

    if (e.target !== canvas) {
      if (callbacks && callbacks.onHover) callbacks.onHover(null);
      return;
    }
    updateHover(e.clientX, e.clientY);
  }

  function onPointerUp(e) {
    if (!state.dragging) return;
    state.dragging = false;
    if (!state.dragMoved && e.target === canvas) {
      const hitObj = updateHover(e.clientX, e.clientY);
      if (hitObj && hitObj.userData.action && callbacks && callbacks.onSelect) {
        callbacks.onSelect(hitObj.userData.action);
      }
    }
  }

  function onWheel(e) {
    if (e.ctrlKey || (state.chapter === "inspector" && e.target === canvas)) {
      e.preventDefault();
      state.targetZoomScale = Math.max(0.62, Math.min(2.2, state.targetZoomScale + e.deltaY * 0.0009));
    }
  }

  function onTouchMove(e) {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      if (state.pinchDist > 0) {
        state.targetZoomScale = Math.max(0.65, Math.min(2.2, state.targetZoomScale * (state.pinchDist / dist)));
      }
      state.pinchDist = dist;
    }
  }

  function onTouchEnd() { state.pinchDist = 0; }

  function onResize() {
    width = Math.max(1, canvas.clientWidth || window.innerWidth);
    height = Math.max(1, canvas.clientHeight || window.innerHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 2));
    renderer.setSize(width, height, false);
    updateLayoutForChapter(state.chapter);
  }

  window.addEventListener("resize", onResize);
  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("touchmove", onTouchMove, { passive: true });
  canvas.addEventListener("touchend", onTouchEnd, { passive: true });

  const _tmpGoalPos = new THREE.Vector3();

  /* ----------------------------------------------------------
   * Render Loop
   * ---------------------------------------------------------- */
  let rafId = 0;
  let disposed = false;
  let prevTime = performance.now();

  updateLayoutForChapter("hero");

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);

    const rawDt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;
    const dt = state.reduceMotion ? 0 : rawDt;
    state.time += dt;

    state.frames++;
    if (now - state.fpsLast >= 650) {
      state.fps = Math.round((state.frames * 1000) / (now - state.fpsLast));
      state.frames = 0;
      state.fpsLast = now;
      if (callbacks && callbacks.onTelemetry) {
        const yawDeg = Math.round(((coreGroup.rotation.y * 180) / Math.PI) % 360);
        const pitchDeg = Math.round((heroRoot.rotation.x * 180) / Math.PI);
        callbacks.onTelemetry({
          engine: isMobile ? "WEBGL MOBILE" : "WEBGL 2",
          fps: state.fps,
          angles: `${yawDeg}° / ${pitchDeg}°`
        });
      }
    }

    const lerp = state.reduceMotion ? 1 : Math.min(1, rawDt * 4.0);

    // Cinematic opening galaxy fly-in (~3.2s)
    if (!state.introDone) {
      if (state.reduceMotion) {
        state.introProgress = 1;
        state.introDone = true;
      } else {
        state.introProgress = Math.min(1, state.introProgress + rawDt / 3.2);
        if (state.introProgress >= 1) state.introDone = true;
      }
    }
    const easedIntro = easeOutCubic(state.introProgress);

    const goalZ = targetCamZ.value * state.zoomScale;
    const flyZ = 32.0 + (goalZ - 32.0) * easedIntro;
    const flyY = 4.6 * (1 - easedIntro) + (0.2 - (state.reduceMotion ? 0 : state.pointerY * 0.35)) * easedIntro;
    const flyX = (state.reduceMotion ? 0 : state.pointerX * 0.5) * easedIntro;

    camera.position.z += (flyZ - camera.position.z) * (state.introDone ? lerp : 0.16);
    camera.position.y += (flyY - camera.position.y) * (state.introDone ? lerp : 0.14);
    camera.position.x += (flyX - camera.position.x) * (state.introDone ? lerp : 0.14);
    camera.lookAt(0, 0, 0);

    _tmpGoalPos.copy(targetRootPos).multiplyScalar(easedIntro);
    heroRoot.position.lerp(_tmpGoalPos, lerp);

    if (state.autoRotate && !state.dragging && !state.reduceMotion) {
      state.targetYaw += rawDt * 0.15;
    }
    state.userYaw += (state.targetYaw - state.userYaw) * lerp;
    state.userPitch += (state.targetPitch - state.userPitch) * lerp;
    state.zoomScale += (state.targetZoomScale - state.zoomScale) * lerp;
    state.explode += (state.targetExplode - state.explode) * lerp;

    // Executive Swiss-watch gimbal kinematics
    heroRoot.rotation.x = state.userPitch;
    coreGroup.rotation.y = state.userYaw * 0.9 + state.time * 0.12;
    coreGroup.rotation.x = state.time * 0.08;
    innerCore.rotation.y -= dt * 0.38;

    gimbal1.rotation.z += dt * 0.16;
    gimbal1.rotation.y = state.userYaw * 0.5;
    gimbal2.rotation.z -= dt * 0.12;
    gimbal2.rotation.x = -0.62 + state.time * 0.07;
    gimbal3.rotation.z += dt * 0.07;

    // Explode layer expansion
    const exp = state.explode;
    ringsGroup.scale.setScalar(1.0 + exp * 0.34);
    coreGroup.scale.setScalar(1.0 - exp * 0.08);
    orbitGroup.scale.setScalar(1.0 + exp * 0.28);

    // Experience beacon orbit ring
    state.orbitYaw += (state.targetOrbitYaw - state.orbitYaw) * lerp;
    orbitGroup.rotation.y = state.orbitYaw;
    expMarkers.forEach((m) => {
      const active = m.idx === state.activeExpIdx;
      const s = active ? 1.45 + Math.sin(state.time * 3.0) * 0.08 : 0.8;
      m.orb.scale.setScalar(m.orb.scale.x + (s - m.orb.scale.x) * lerp);
      m.halo.lookAt(camera.position);
      m.mat.emissiveIntensity += ((active ? 1.9 : 0.4) - m.mat.emissiveIntensity) * lerp;
      m.halo.material.opacity += ((active ? 0.92 : 0.2) - m.halo.material.opacity) * lerp;
    });

    // Subtle accent shift across meridian wire & gold highlights
    facetWireMat.color.lerp(targetAccentColor, lerp);
    innerCoreMat.color.lerp(targetAccentColor, lerp);
    gMat.uniforms.uTime.value = state.time;
    constNodeMat.uniforms.uTime.value = state.time;
    constLineMat.opacity = 0.22 + Math.sin(state.time * 1.1) * 0.06;

    galaxyGroup.rotation.y += dt * 0.015;
    constGroup.rotation.y -= dt * 0.01;
    constGroup.rotation.x = state.pointerY * 0.025;

    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(animate);

  return {
    engineName: isMobile ? "WEBGL MOBILE" : "WEBGL 2",
    setChapter(ch) {
      state.chapter = ch;
      const cfg = data.cameraChapters[ch];
      if (!cfg) return;
      state.targetExplode = cfg.explode;
      state.focus = cfg.focus;
      state.targetZoomScale = 1.0;
      updateLayoutForChapter(ch);
      applyPalette();
    },
    setPreset(presetKey) {
      state.focus = (data.cameraPresets[presetKey] && data.cameraPresets[presetKey].focus) || "all";
      if (presetKey === "ai") {
        state.targetZoomScale = 2.05;
        state.targetPitch = 0.2;
      } else if (presetKey === "automotive") {
        state.targetZoomScale = 0.72;
        state.targetPitch = 0.08;
      } else if (presetKey === "grid") {
        state.targetZoomScale = 1.38;
        state.targetPitch = 0.24;
      } else {
        state.targetZoomScale = 1.0;
        state.targetPitch = 0.0;
      }
      applyPalette();
    },
    setFocus(focusKey) {
      state.focus = focusKey;
      applyPalette();
    },
    setExperience(idx) {
      state.activeExpIdx = idx;
      const role = data.experience[idx];
      if (role) {
        state.targetOrbitYaw = -((role.angle || idx * 72) * Math.PI) / 180 + Math.PI * 0.22;
      }
    },
    setMood(moodKey) {
      state.mood = moodKey;
      const m = data.lightingMoods[moodKey];
      if (m) {
        keyLight.color.setHex(m.key);
        rimLight.color.setHex(m.rim);
        const wHex = "#" + m.key.toString(16).padStart(6, "0");
        const cHex = "#" + m.rim.toString(16).padStart(6, "0");
        const nextEnv = createEnvMap(wHex, cHex);
        scene.environment = nextEnv;
        if (envTex) envTex.dispose();
        envTex = nextEnv;
      }
      applyPalette();
    },
    setExplode(value) {
      state.targetExplode = Math.max(0, Math.min(1, value));
    },
    setAutoRotate(flag) {
      state.autoRotate = Boolean(flag);
    },
    setReduceMotion(flag) {
      state.reduceMotion = Boolean(flag);
      if (flag) {
        state.introProgress = 1;
        state.introDone = true;
      }
    },
    resetView() {
      state.targetExplode = 0.1;
      state.focus = "all";
      updateLayoutForChapter(state.chapter);
      applyPalette();
      replayIntroZoom();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", onTouchEnd);
      if (envTex) envTex.dispose();
      renderer.dispose();
    }
  };
};
