import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js";

(() => {
  "use strict";

  const backdrop = document.getElementById("xyThemeBackdrop");
  const body = document.body;
  if (!backdrop || !body) return;

  const SUPPORTED = new Set(["default", "aurora", "ocean", "solar", "cyber", "jade", "desert", "celestial", "sakura", "crystal", "custom"]);
  const canvas = document.createElement("canvas");
  canvas.className = "xy-theme-world3d-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.xyockWorld3d = "true";
  backdrop.appendChild(canvas);

  let renderer = null;
  let scene = null;
  let camera = null;
  let world = null;
  let activeTheme = "";
  let raf = 0;
  let lastTime = 0;
  let elapsed = 0;
  let resizeObserver = null;
  let updaters = [];
  let pointerX = 0;
  let pointerY = 0;
  let reduced = false;
  let customPhotoKey = "";

  const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const isReduced = () => reduced || !!prefersReduced?.matches || body.classList.contains("xy-theme-reduced-motion");

  const material = (color, roughness = 0.62, metalness = 0.08, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  function addMesh(parent, geometry, mat, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function addBox(parent, x, y, z, w, h, d, mat) {
    return addMesh(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  }

  function cylinderBetween(parent, a, b, radius, mat, segments = 8) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const direction = new THREE.Vector3().subVectors(end, start);
    const mesh = addMesh(parent, new THREE.CylinderGeometry(radius * 0.78, radius, direction.length(), segments), mat);
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    return mesh;
  }

  function addLights(target, solar = false) {
    target.add(new THREE.HemisphereLight(solar ? 0xffe6d0 : 0xb8e6ff, solar ? 0x59445b : 0x08111c, solar ? 1.45 : 1.15));
    const key = new THREE.DirectionalLight(solar ? 0xffc68b : 0xb9e8ff, solar ? 2.25 : 1.7);
    key.position.set(-12, 22, 18);
    target.add(key);
    const rim = new THREE.PointLight(solar ? 0xff8f80 : 0x43dcca, 34, 85, 2);
    rim.position.set(12, 9, -18);
    target.add(rim);
    if (!solar) {
      const blue = new THREE.PointLight(0x4d81ff, 26, 70, 2);
      blue.position.set(-17, 3, -20);
      target.add(blue);
    }
  }

  function createStars(parent, count = 420, range = 95, yMin = 2, yMax = 34) {
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * range;
      positions[i * 3 + 1] = yMin + Math.random() * (yMax - yMin);
      positions[i * 3 + 2] = -58 + Math.random() * 40;
      sizes[i] = 0.35 + Math.random() * 1.1;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(geometry, new THREE.PointsMaterial({
      color: 0xe6f8ff, size: 0.16, transparent: true, opacity: 0.72,
      sizeAttenuation: true, depthWrite: false
    }));
    parent.add(points);
    updaters.push((t) => { points.rotation.y = Math.sin(t * 0.018) * 0.018; points.position.y = Math.sin(t * 0.12) * 0.08; });
    return points;
  }

  function createTerrain(parent, options = {}) {
    const width = options.width || 110;
    const depth = options.depth || 92;
    const segments = options.segments || 86;
    const geometry = new THREE.PlaneGeometry(width, depth, segments, Math.max(40, Math.round(segments * 0.7)));
    const pos = geometry.attributes.position;
    const original = new Float32Array(pos.array);
    for (let i = 0; i < pos.count; i++) {
      const x = original[i * 3], z = original[i * 3 + 1];
      const broad = Math.sin(x * 0.085 + (options.phase || 0)) * 1.15 + Math.cos(z * 0.11) * 0.85;
      const ridge = Math.sin(x * 0.23 + z * 0.075) * Math.cos(z * 0.13) * 0.55;
      const peaks = Math.max(0, Math.sin(x * 0.055 + 1.3)) * Math.max(0, Math.cos(z * 0.07)) * (options.peak || 2.1);
      pos.setZ(i, broad + ridge + peaks);
    }
    geometry.rotateX(-Math.PI / 2);
    geometry.computeVertexNormals();
    const mesh = addMesh(parent, geometry, options.material || material(0x142638, 0.94, 0.02), 0, options.y ?? -7, options.z ?? -28);
    return mesh;
  }

  function createAuroraRibbon(parent, color, phase, opacity) {
    const geometry = new THREE.PlaneGeometry(88, 17, 90, 14);
    const pos = geometry.attributes.position;
    const base = new Float32Array(pos.array);
    const mesh = addMesh(parent, geometry, new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false
    }), 0, 17 + phase * 1.5, -28 - phase * 2.5);
    updaters.push((t) => {
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1];
        const u = (x + 44) / 88;
        const wave = Math.sin(u * 9 + t * 0.16 + phase) * 1.5
          + Math.sin(y * 0.38 + t * 0.12 + phase * 2) * 0.65;
        pos.setXYZ(i, x, y + wave, 1.15 * Math.sin(u * 7 + t * 0.13 + phase));
      }
      pos.needsUpdate = true;
      geometry.computeVertexNormals();
      mesh.material.opacity = opacity * (0.78 + 0.22 * Math.sin(t * 0.42 + phase));
    });
    return mesh;
  }

  function buildDefault() {
    scene.background = new THREE.Color(0x07130e);
    scene.fog = new THREE.FogExp2(0x07130e, 0.012);
    camera.position.set(0, 4, 26);
    camera.lookAt(0, 1, -5);
    scene.add(new THREE.HemisphereLight(0xc5dfcb, 0x07130e, 1.08));
    const jadeKey = new THREE.DirectionalLight(0xd7eadb, 1.35);
    jadeKey.position.set(-12, 20, 18);
    scene.add(jadeKey);
    const jadeFill = new THREE.PointLight(0x5e9d77, 16, 78, 2);
    jadeFill.position.set(10, 4, -16);
    scene.add(jadeFill);
    createStars(world, 520, 100, -2, 38);

    const platform = addMesh(world, new THREE.CylinderGeometry(15, 17, 0.75, 96), material(0x10261c, 0.32, 0.7), 0, -5.1, -1);
    const platformRing = addMesh(world, new THREE.TorusGeometry(14.2, 0.08, 12, 160), new THREE.MeshBasicMaterial({ color: 0x6fae8d, transparent: true, opacity: 0.78 }), 0, -4.66, -1);
    platformRing.rotation.x = Math.PI / 2;

    const core = addMesh(world, new THREE.IcosahedronGeometry(5.7, 2), new THREE.MeshPhysicalMaterial({
      color: 0x3f8064, metalness: 0.78, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1,
      transmission: 0.14, thickness: 1.8
    }), 0, 1.5, -2);
    const wire = addMesh(world, new THREE.IcosahedronGeometry(5.82, 1), new THREE.MeshBasicMaterial({
      color: 0x80c9a0, wireframe: true, transparent: true, opacity: 0.17
    }), 0, 1.5, -2);

    const ringA = addMesh(world, new THREE.TorusGeometry(8.5, 0.085, 12, 180), new THREE.MeshStandardMaterial({
      color: 0x77bd93, emissive: 0x174b34, emissiveIntensity: 0.72, metalness: 0.65, roughness: 0.22
    }), 0, 1.5, -2);
    ringA.rotation.set(0.65, 0.1, 0.22);
    const ringB = addMesh(world, new THREE.TorusGeometry(10.3, 0.045, 10, 180), new THREE.MeshBasicMaterial({
      color: 0x9ac9a8, transparent: true, opacity: 0.34
    }), 0, 1.5, -2);
    ringB.rotation.set(1.28, -0.3, -0.18);

    const satellites = [];
    for (let i = 0; i < 8; i++) {
      const angle = i / 8 * Math.PI * 2;
      const orb = addMesh(world, new THREE.SphereGeometry(0.42 + (i % 3) * 0.12, 20, 14),
        new THREE.MeshPhysicalMaterial({ color: i % 2 ? 0x9be9e2 : 0x98b9ff, metalness: 0.68, roughness: 0.18, clearcoat: 1 }),
        Math.cos(angle) * 12, 1 + Math.sin(angle) * 5, -4 - Math.sin(angle * 2) * 5);
      satellites.push({ orb, angle, radius: 11.5 + (i % 3) * 1.1 });
    }
    const columns = [];
    for (let i = 0; i < 15; i++) {
      const x = (i - 7) * 3.1;
      const h = 3 + (i * 7 % 9);
      const col = addMesh(world, new THREE.BoxGeometry(0.38, h, 0.38),
        new THREE.MeshStandardMaterial({ color: 0x183a2c, metalness: 0.72, roughness: 0.24, emissive: 0x123c2c, emissiveIntensity: 0.28 }),
        x, -4.2 + h / 2, -19 - (i % 4) * 3);
      columns.push(col);
      const cap = addMesh(world, new THREE.BoxGeometry(0.48, 0.045, 0.48), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x77c99b : 0x98b9a2 }), x, -4.1 + h, -19 - (i % 4) * 3);
      cap.material.transparent = true;
      cap.material.opacity = 0.8;
    }
    updaters.push((t) => {
      core.rotation.y = t * 0.09; core.rotation.x = Math.sin(t * 0.24) * 0.16;
      wire.rotation.set(core.rotation.x * 0.85, -t * 0.07, t * 0.025);
      ringA.rotation.z = 0.22 + t * 0.045; ringB.rotation.y = -0.3 + t * 0.035;
      satellites.forEach(({ orb, angle, radius }, i) => {
        const a = angle + t * (0.11 + i * 0.003);
        orb.position.set(Math.cos(a) * radius, 1 + Math.sin(a * 1.35) * 4.6, -4 + Math.sin(a) * 6);
      });
      columns.forEach((col, i) => { col.position.y += Math.sin(t * 0.7 + i) * 0.002; });
    });
  }

  function buildAurora() {
    scene.background = new THREE.Color(0x06122b);
    scene.fog = new THREE.FogExp2(0x07142a, 0.009);
    camera.position.set(0, 8, 34);
    camera.lookAt(0, 8, -19);
    addLights(scene);
    createStars(world, 900, 125, -2, 42);

    createTerrain(world, { width: 130, depth: 110, y: -9, z: -36, peak: 3, material: material(0x0d2137, 0.98, 0.02) });
    const peakColors = [0x203a56, 0x2b4661, 0x172f4d, 0x314c66, 0x1b2c48];
    for (let i = 0; i < 13; i++) {
      const x = (i - 6) * 10.5 + (i % 2 ? 1.8 : -2.2);
      const h = 9 + (i * 13 % 11);
      const radius = 5.4 + (i * 7 % 5);
      const mountain = addMesh(world, new THREE.ConeGeometry(radius, h, 6, 2), material(peakColors[i % peakColors.length], 0.94, 0.02), x, -7.5 + h / 2, -35 - (i % 3) * 8);
      mountain.rotation.y = i * 0.7;
      const snow = addMesh(world, new THREE.ConeGeometry(radius * 0.31, h * 0.36, 6, 1), material(0xc4d8df, 0.9, 0.02), x, -7.5 + h * 0.86, -35 - (i % 3) * 8);
      snow.rotation.y = mountain.rotation.y;
    }
    createAuroraRibbon(world, 0x54f4d5, 0.2, 0.32);
    createAuroraRibbon(world, 0x66c5ff, 1.4, 0.25);
    createAuroraRibbon(world, 0xb879ff, 2.8, 0.22);
    const foreground = addMesh(world, new THREE.PlaneGeometry(130, 70), material(0x071426, 0.95, 0), 0, -8.2, 8);
    foreground.rotation.x = -Math.PI / 2;
  }

  function buildOcean() {
    scene.background = new THREE.Color(0x031b27);
    scene.fog = new THREE.FogExp2(0x062b38, 0.012);
    camera.position.set(0, 4, 29);
    camera.lookAt(0, 1, -8);
    addLights(scene);
    const ground = addMesh(world, new THREE.PlaneGeometry(120, 110), material(0x082b35, 0.88, 0.04), 0, -8, -26);
    ground.rotation.x = -Math.PI / 2;

    const rayMat = new THREE.MeshBasicMaterial({ color: 0x3de4e0, transparent: true, opacity: 0.055, side: THREE.DoubleSide, depthWrite: false });
    for (let i = 0; i < 6; i++) {
      const ray = addMesh(world, new THREE.CylinderGeometry(0.18, 5 + i * 0.55, 34, 18, 1, true), rayMat.clone(),
        -18 + i * 7.5, 7, -22 - (i % 3) * 6);
      ray.rotation.z = (i - 2.5) * 0.09;
      ray.rotation.x = 0.08;
      updaters.push((t) => { ray.rotation.z = (i - 2.5) * 0.09 + Math.sin(t * 0.18 + i) * 0.035; });
    }

    const rockColors = [0x124c50, 0x17636a, 0x0c414a];
    for (let i = 0; i < 30; i++) {
      const x = (Math.random() - 0.5) * 74;
      const z = -43 + Math.random() * 35;
      const scale = 1.3 + Math.random() * 3.6;
      const rock = addMesh(world, new THREE.DodecahedronGeometry(1.2, 1), material(rockColors[i % 3], 0.96, 0.02), x, -7.3 + scale * 0.25, z);
      rock.scale.set(scale, scale * (0.6 + Math.random() * 0.5), scale * 1.2);
      rock.rotation.set(Math.random(), Math.random(), Math.random());
    }

    const corals = [0xff8e75, 0xf1bb72, 0x76dbc4, 0xaa8cff];
    for (let i = 0; i < 17; i++) {
      const x = (i - 8) * 4.7 + (Math.random() - 0.5) * 2;
      const z = -30 + Math.random() * 20;
      const baseY = -7.3;
      const height = 2.5 + Math.random() * 4.5;
      const coralGroup = new THREE.Group();
      world.add(coralGroup);
      const coralMat = material(corals[i % corals.length], 0.58, 0.12, { emissive: corals[i % corals.length], emissiveIntensity: 0.1 });
      cylinderBetween(coralGroup, [0, baseY, 0], [0.2, baseY + height, 0], 0.32, coralMat);
      for (let b = 0; b < 4; b++) {
        const side = b % 2 ? 1 : -1;
        cylinderBetween(coralGroup, [0.05, baseY + height * (0.25 + b * 0.13), 0], [side * (0.9 + Math.random() * 0.6), baseY + height * (0.6 + Math.random() * 0.38), 0], 0.18, coralMat);
      }
      coralGroup.position.set(x, 0, z);
    }

    const fishMats = [0xf5bf72, 0x68d9e7, 0x8d9cff, 0xc3e5d4];
    for (let i = 0; i < 20; i++) {
      const fish = new THREE.Group();
      const color = fishMats[i % fishMats.length];
      addMesh(fish, new THREE.SphereGeometry(0.58, 18, 12), new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.38 }), 0, 0, 0).scale.set(1.5, 0.62, 0.55);
      const tail = addMesh(fish, new THREE.ConeGeometry(0.42, 0.9, 3), material(color, 0.52, 0.25), -1.05, 0, 0);
      tail.rotation.z = Math.PI / 2;
      addMesh(fish, new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: 0x04131a }), 0.62, 0.12, 0.45);
      const scale = 0.55 + Math.random() * 0.85;
      fish.scale.setScalar(scale);
      fish.position.set(-38 + Math.random() * 76, -1 + Math.random() * 12, -18 - Math.random() * 35);
      world.add(fish);
      const speed = 1.2 + Math.random() * 1.6;
      const startY = fish.position.y;
      updaters.push((t, dt) => {
        fish.position.x += speed * dt * (i % 3 === 0 ? -1 : 1);
        if (fish.position.x > 45) fish.position.x = -45;
        if (fish.position.x < -45) fish.position.x = 45;
        fish.position.y = startY + Math.sin(t * 1.4 + i) * 0.55;
        fish.rotation.y = i % 3 === 0 ? Math.PI : 0;
        tail.rotation.y = Math.sin(t * 7 + i) * 0.35;
      });
    }

    const bubbles = [];
    const bubbleMat = new THREE.MeshPhysicalMaterial({ color: 0x9cf9ee, roughness: 0.05, metalness: 0.08, transmission: 0.72, transparent: true, opacity: 0.56, thickness: 0.7 });
    for (let i = 0; i < 90; i++) {
      const size = 0.06 + Math.random() * 0.18;
      const bubble = addMesh(world, new THREE.SphereGeometry(size, 12, 10), bubbleMat.clone(),
        (Math.random() - 0.5) * 80, -9 + Math.random() * 25, -8 - Math.random() * 50);
      bubbles.push({ bubble, speed: 0.45 + Math.random() * 1.1, drift: Math.random() * 2 });
    }
    updaters.push((t, dt) => bubbles.forEach(({ bubble, speed, drift }) => {
      bubble.position.y += speed * dt;
      bubble.position.x += Math.sin(t * 0.55 + drift) * dt * 0.12;
      if (bubble.position.y > 17) { bubble.position.y = -9; bubble.position.x = (Math.random() - 0.5) * 80; }
    }));
  }

  function buildSolar() {
    scene.background = new THREE.Color(0xefb4ad);
    scene.fog = new THREE.FogExp2(0xe7b5ad, 0.008);
    camera.position.set(0, 9, 36);
    camera.lookAt(0, 5, -26);
    addLights(scene, true);

    const sun = addMesh(world, new THREE.SphereGeometry(5.8, 48, 32), new THREE.MeshBasicMaterial({ color: 0xffe7bd }), 12, 12, -46);
    const halo = addMesh(world, new THREE.SphereGeometry(9.1, 36, 22), new THREE.MeshBasicMaterial({ color: 0xffb980, transparent: true, opacity: 0.12, side: THREE.BackSide }), 12, 12, -46);
    const sunRing = addMesh(world, new THREE.TorusGeometry(7.7, 0.045, 8, 140), new THREE.MeshBasicMaterial({ color: 0xffedd0, transparent: true, opacity: 0.52 }), 12, 12, -46);
    sunRing.rotation.x = Math.PI / 2;

    createTerrain(world, { width: 130, depth: 115, y: -8, z: -34, peak: 1.8, material: material(0x796278, 0.94, 0.02), phase: 2 });
    for (let layer = 0; layer < 3; layer++) {
      const baseColor = [0xa97983, 0x82677b, 0x4d536d][layer];
      for (let i = 0; i < 11; i++) {
        const x = (i - 5) * 12 + (layer - 1) * 3.5;
        const h = 6 + (i * 11 % 8) + layer * 2;
        const cone = addMesh(world, new THREE.ConeGeometry(6 + (i % 3), h, 7), material(baseColor, 0.98, 0), x, -7.8 + h / 2 - layer * 0.65, -28 - layer * 10);
        cone.scale.z = 0.6 + (i % 4) * 0.1;
      }
    }
    const water = addMesh(world, new THREE.PlaneGeometry(120, 45), new THREE.MeshStandardMaterial({
      color: 0xc17f89, metalness: 0.28, roughness: 0.26, transparent: true, opacity: 0.7
    }), 0, -5.9, 1);
    water.rotation.x = -Math.PI / 2;
    const ripples = [];
    for (let i = 0; i < 24; i++) {
      const ring = addMesh(world, new THREE.TorusGeometry(1.1 + i * 0.14, 0.018, 6, 90), new THREE.MeshBasicMaterial({
        color: 0xffd7aa, transparent: true, opacity: 0.18
      }), -18 + i * 1.55, -5.45, -2 - (i % 5) * 1.3);
      ring.rotation.x = Math.PI / 2;
      ripples.push(ring);
    }

    const cloudGroups = [];
    for (let i = 0; i < 10; i++) {
      const cloud = new THREE.Group();
      const cloudMat = new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffeee6 : 0xffdcd5, roughness: 1, transparent: true, opacity: 0.5 });
      for (let j = 0; j < 5; j++) {
        const puff = addMesh(cloud, new THREE.SphereGeometry(1.2 + Math.random() * 1.4, 16, 12), cloudMat,
          (j - 2) * 1.5, Math.sin(j * 2) * 0.35, Math.random() * 1.5);
        puff.scale.set(1.35, 0.55, 0.75);
      }
      cloud.position.set(-35 + i * 8, 16 + Math.random() * 8, -34 - Math.random() * 16);
      world.add(cloud);
      cloudGroups.push({ cloud, speed: 0.12 + Math.random() * 0.15 });
    }
    updaters.push((t, dt) => {
      sun.position.y = 11.7 + Math.sin(t * 0.16) * 0.45;
      halo.material.opacity = 0.1 + 0.035 * Math.sin(t * 0.55);
      sunRing.rotation.z = t * 0.018;
      cloudGroups.forEach(({ cloud, speed }, i) => {
        cloud.position.x += speed * dt;
        if (cloud.position.x > 44) cloud.position.x = -44;
        cloud.position.y += Math.sin(t * 0.25 + i) * 0.0008;
      });
      ripples.forEach((ring, i) => {
        ring.scale.setScalar(0.88 + 0.12 * Math.sin(t * 0.7 + i * 0.6));
        ring.material.opacity = 0.11 + 0.1 * (0.5 + 0.5 * Math.sin(t * 0.5 + i));
      });
    });
  }

  function makeWindowTexture() {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#101b29"; ctx.fillRect(0, 0, c.width, c.height);
    for (let y = 7; y < 256; y += 18) {
      for (let x = 6; x < 128; x += 15) {
        const lit = Math.random() > 0.3;
        ctx.fillStyle = lit ? (Math.random() > 0.78 ? "#5ce8d0" : "#d5c69b") : "#152b3a";
        ctx.globalAlpha = lit ? 0.55 + Math.random() * 0.4 : 0.75;
        ctx.fillRect(x, y, 7, 10);
      }
    }
    ctx.globalAlpha = 1;
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1, 1);
    return texture;
  }

  function buildCyber() {
    scene.background = new THREE.Color(0x050a13);
    scene.fog = new THREE.FogExp2(0x07111b, 0.009);
    camera.position.set(0, 7.5, 29);
    camera.lookAt(0, 6, -32);
    addLights(scene);
    const asphalt = addMesh(world, new THREE.PlaneGeometry(100, 130), new THREE.MeshStandardMaterial({
      color: 0x101d29, roughness: 0.26, metalness: 0.58
    }), 0, -7, -32);
    asphalt.rotation.x = -Math.PI / 2;
    const road = addBox(world, 0, -6.86, -35, 20, 0.18, 115, material(0x070d18, 0.22, 0.72));
    for (let i = 0; i < 12; i++) {
      addBox(world, i % 2 ? -10.7 : 10.7, -6.82, -78 + i * 8.8, 0.16, 0.035, 4.6,
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0x5fffe1 : 0x9f6dff }));
    }
    for (let i = 0; i < 17; i++) {
      const z = -82 + i * 5.8;
      addBox(world, -0.18, -6.73, z, 0.1, 0.025, 2.8, new THREE.MeshBasicMaterial({ color: 0x75ffe0 }));
    }

    const windows = makeWindowTexture();
    const buildings = [];
    const buildingColors = [0x172c3d, 0x1d243a, 0x142d36, 0x27203b, 0x132b31];
    for (let side of [-1, 1]) {
      for (let i = 0; i < 18; i++) {
        const z = -83 + i * 5.4 + (Math.random() - 0.5) * 2;
        const h = 13 + Math.random() * 24;
        const w = 4.6 + Math.random() * 3.7;
        const x = side * (14 + Math.random() * 5);
        const towerMat = new THREE.MeshStandardMaterial({
          color: buildingColors[i % buildingColors.length], map: windows,
          emissive: i % 3 ? 0x071c22 : 0x10232b, emissiveIntensity: 0.55,
          metalness: 0.45, roughness: 0.48
        });
        const tower = addBox(world, x, -6.8 + h / 2, z, w, h, 4.4, towerMat);
        tower.rotation.y = (Math.random() - 0.5) * 0.12;
        buildings.push(tower);
        const roof = addBox(world, x, -6.8 + h + 0.15, z, w * 0.9, 0.25, 4.1,
          new THREE.MeshBasicMaterial({ color: i % 2 ? 0x42efd0 : 0x9b6bff }));
        roof.material.transparent = true; roof.material.opacity = 0.75;
        if (i % 3 === 0) {
          const sign = addBox(world, x - side * (w * 0.52), -2.8 + h * 0.48, z + 2.25, 0.12, 2.4, 0.15,
            new THREE.MeshBasicMaterial({ color: 0x55f4d2 }));
          sign.material.transparent = true; sign.material.opacity = 0.7;
        }
      }
    }

    const traffic = [];
    const carColors = [0x18d8c4, 0x776aff, 0xf28cbd, 0xe6bf78];
    for (let i = 0; i < 7; i++) {
      const car = new THREE.Group();
      const color = carColors[i % carColors.length];
      addBox(car, 0, 0, 0, 2.1, 0.72, 4.2, new THREE.MeshStandardMaterial({
        color, metalness: 0.65, roughness: 0.22, emissive: color, emissiveIntensity: 0.12
      }));
      addBox(car, 0, 0.47, -0.25, 1.55, 0.48, 1.85, material(0x152c3d, 0.18, 0.75));
      for (let side of [-1, 1]) {
        addBox(car, side * 0.72, 0.14, 2.12, 0.38, 0.16, 0.07, new THREE.MeshBasicMaterial({ color: 0x89fff0 }));
        addBox(car, side * 0.72, 0.14, -2.12, 0.38, 0.16, 0.07, new THREE.MeshBasicMaterial({ color: 0xff546f }));
      }
      car.position.set(i % 2 ? 5.8 : -5.8, -6.1, -75 + i * 15);
      world.add(car);
      traffic.push({ car, speed: 7.5 + Math.random() * 5, direction: i % 2 ? 1 : -1 });
    }
    updaters.push((t, dt) => {
      traffic.forEach(({ car, speed, direction }) => {
        car.position.z += speed * dt * direction;
        if (direction > 0 && car.position.z > 20) car.position.z = -88;
        if (direction < 0 && car.position.z < -88) car.position.z = 20;
        car.position.y = -6.1 + Math.sin(t * 5 + car.position.z) * 0.025;
      });
      buildings.forEach((b, i) => { b.position.x += Math.sin(t * 0.12 + i) * 0.0008; });
    });
    createStars(world, 180, 110, 24, 48);
  }

  function buildCustom() {
    scene.background = null;
    camera.position.set(0, 0, 26);
    camera.lookAt(0, 0, 0);
    const veil = new THREE.Group();
    world.add(veil);
    const particles = [];
    for (let i = 0; i < 150; i++) {
      const size = 0.035 + Math.random() * 0.11;
      const p = addMesh(veil, new THREE.SphereGeometry(size, 8, 6), new THREE.MeshBasicMaterial({
        color: i % 4 ? 0xd9f5ff : 0x91e9d7, transparent: true, opacity: 0.16 + Math.random() * 0.38,
        depthWrite: false
      }), (Math.random() - 0.5) * 42, (Math.random() - 0.5) * 24, -2 + Math.random() * 20);
      particles.push({ p, speed: 0.12 + Math.random() * 0.34, phase: Math.random() * 6 });
    }
    const ringGroup = new THREE.Group();
    world.add(ringGroup);
    for (let i = 0; i < 5; i++) {
      const ring = addMesh(ringGroup, new THREE.TorusGeometry(5 + i * 1.7, 0.018, 6, 120),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0x8cd9ff : 0xa2f1d9, transparent: true, opacity: 0.13 }), 0, 0, -4 - i * 1.4);
      ring.rotation.set(0.8 + i * 0.1, i * 0.25, 0.2);
    }
    updaters.push((t, dt) => {
      particles.forEach(({ p, speed, phase }) => {
        p.position.y += speed * dt;
        p.position.x += Math.sin(t * 0.24 + phase) * dt * 0.16;
        if (p.position.y > 14) p.position.y = -14;
      });
      ringGroup.rotation.y = Math.sin(t * 0.07) * 0.16;
      ringGroup.rotation.z = t * 0.012;
    });
  }

  function buildJadeGarden() {
    scene.background = new THREE.Color(0x071710);
    scene.fog = new THREE.FogExp2(0x092018, 0.012);
    camera.position.set(0, 8, 35);
    camera.lookAt(0, 6, -23);
    scene.add(new THREE.HemisphereLight(0xc6f4dc, 0x07150e, 1.45));
    const key = new THREE.DirectionalLight(0xd4ffe8, 1.9);
    key.position.set(-16, 24, 18);
    scene.add(key);
    const jadeLight = new THREE.PointLight(0x55e7ae, 42, 90, 2);
    jadeLight.position.set(0, 12, -19);
    scene.add(jadeLight);
    createStars(world, 260, 105, 3, 34);

    const pond = addMesh(world, new THREE.PlaneGeometry(120, 95), new THREE.MeshPhysicalMaterial({
      color: 0x0d5a46, roughness: 0.19, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08,
      transparent: true, opacity: 0.84
    }), 0, -6.8, -8);
    pond.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 18; i++) {
      const ripple = addMesh(world, new THREE.TorusGeometry(0.65 + (i % 4) * 0.32, 0.025, 6, 64),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0x8be8bd : 0x4ccda1, transparent: true, opacity: 0.18 }),
        -27 + (i * 13 % 55), -6.66, -20 + (i * 7 % 34));
      ripple.rotation.x = Math.PI / 2;
      updaters.push((t) => {
        ripple.scale.setScalar(0.8 + 0.24 * (0.5 + 0.5 * Math.sin(t * 0.7 + i)));
        ripple.material.opacity = 0.1 + 0.12 * (0.5 + 0.5 * Math.sin(t * 0.6 + i));
      });
    }

    const cliffMat = material(0x173d30, 0.94, 0.04);
    for (let side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const rock = addMesh(world, new THREE.DodecahedronGeometry(1.15, 1), cliffMat.clone(),
          side * (22 + (i % 2) * 5), -1 + (i % 3) * 1.1, -38 + i * 9);
        rock.scale.set(8 + (i % 3) * 1.8, 12 + (i % 2) * 5, 6 + (i % 3));
        rock.rotation.set(0.08 * i, i * 0.44, 0.04 * side);
      }
    }

    const terraceMat = material(0x174c39, 0.82, 0.12);
    for (let i = 0; i < 4; i++) {
      addBox(world, 0, -5.2 + i * 1.1, -32 - i * 3.4, 27 - i * 3.2, 0.42, 5.4, terraceMat);
    }

    function addPagoda(x, z, scale = 1) {
      const group = new THREE.Group();
      world.add(group);
      const stone = material(0x315b49, 0.68, 0.28);
      const roofMat = new THREE.MeshStandardMaterial({
        color: 0x153c31, metalness: 0.58, roughness: 0.3,
        emissive: 0x0b3f2d, emissiveIntensity: 0.22
      });
      addBox(group, 0, 0, 0, 8.8 * scale, 0.65 * scale, 7.6 * scale, stone);
      for (let y = 1; y <= 2; y++) {
        const level = y * 3.1 * scale;
        for (let sx of [-1, 1]) for (let sz of [-1, 1]) {
          addMesh(group, new THREE.CylinderGeometry(0.22 * scale, 0.28 * scale, 3.05 * scale, 10),
            material(0x8dbea0, 0.42, 0.48), sx * 3.15 * scale, level - 1.2 * scale, sz * 2.55 * scale);
        }
        const roof = addMesh(group, new THREE.CylinderGeometry(0.35 * scale, 5.15 * scale, 1.15 * scale, 4, 1),
          roofMat.clone(), 0, level + 0.45 * scale, 0);
        roof.rotation.y = Math.PI / 4;
        roof.scale.z = 0.86;
        addMesh(group, new THREE.TorusGeometry(3.1 * scale, 0.055 * scale, 8, 64),
          new THREE.MeshBasicMaterial({ color: 0x83d5a7, transparent: true, opacity: 0.58 }),
          0, level - 0.05 * scale, 0).rotation.x = Math.PI / 2;
      }
      addMesh(group, new THREE.ConeGeometry(0.24 * scale, 2.1 * scale, 8),
        material(0xb0dcb2, 0.34, 0.62), 0, 8.4 * scale, 0);
      group.position.set(x, -5.4, z);
      return group;
    }
    const pagoda = addPagoda(0, -35, 1.05);
    const smallerPagoda = addPagoda(-17, -23, 0.48);
    // Arched stone bridge across the jade pond: individual slabs follow a raised curve.
    const bridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-14, -5.45, -4),
      new THREE.Vector3(-10, -4.35, -4.4),
      new THREE.Vector3(-5, -3.65, -4.7),
      new THREE.Vector3(0, -3.42, -4.8),
      new THREE.Vector3(5, -3.65, -4.7),
      new THREE.Vector3(10, -4.35, -4.4),
      new THREE.Vector3(14, -5.45, -4)
    ]);
    const bridgeStone = material(0x6c8875, 0.83, 0.12);
    for (let i = 0; i < 22; i++) {
      const u = i / 21;
      const p = bridgeCurve.getPoint(u);
      const tangent = bridgeCurve.getTangent(u);
      const slab = addMesh(world, new THREE.BoxGeometry(1.42, 0.34, 2.65), bridgeStone.clone(), p.x, p.y, p.z);
      slab.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
      slab.rotation.y += Math.PI / 2;
    }
    for (const side of [-1, 1]) {
      const railCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-14, -5.0, -4 + side * 1.1),
        new THREE.Vector3(-9, -3.95, -4.4 + side * 1.1),
        new THREE.Vector3(-4, -3.25, -4.7 + side * 1.1),
        new THREE.Vector3(0, -3.02, -4.8 + side * 1.1),
        new THREE.Vector3(4, -3.25, -4.7 + side * 1.1),
        new THREE.Vector3(9, -3.95, -4.4 + side * 1.1),
        new THREE.Vector3(14, -5.0, -4 + side * 1.1)
      ]);
      addMesh(world, new THREE.TubeGeometry(railCurve, 48, 0.12, 8, false), bridgeStone.clone());
      for (let i = 0; i < 9; i++) {
        const p = railCurve.getPoint(i / 8);
        addMesh(world, new THREE.CylinderGeometry(0.12, 0.16, 0.85, 8), bridgeStone.clone(), p.x, p.y - 0.18, p.z);
      }
    }
    // Carved stone lanterns and low garden lights on the near bank.
    for (let i = 0; i < 4; i++) {
      const x = -25 + i * 16.5;
      const z = 4 + (i % 2) * 2;
      const stone = material(0x577666, 0.78, 0.18);
      addMesh(world, new THREE.CylinderGeometry(0.34, 0.48, 1.55, 8), stone, x, -5.45, z);
      addMesh(world, new THREE.BoxGeometry(1.15, 0.22, 1.15), stone, x, -4.58, z);
      const glow = addMesh(world, new THREE.BoxGeometry(0.7, 0.75, 0.7),
        new THREE.MeshBasicMaterial({ color: 0xb4edc8, transparent: true, opacity: 0.34 }), x, -4.05, z);
      addMesh(world, new THREE.ConeGeometry(0.78, 0.42, 4), stone, x, -3.55, z).rotation.y = Math.PI / 4;
      glow.material.opacity = 0.24;
    }
    // Soft white spray at the base of each waterfall.
    const sprayPositions = new Float32Array(210 * 3);
    for (let i = 0; i < 210; i++) {
      sprayPositions[i * 3] = (Math.random() - 0.5) * 35;
      sprayPositions[i * 3 + 1] = -6.2 + Math.random() * 3.8;
      sprayPositions[i * 3 + 2] = -30 + Math.random() * 8;
    }
    const sprayGeo = new THREE.BufferGeometry();
    sprayGeo.setAttribute("position", new THREE.BufferAttribute(sprayPositions, 3));
    const spray = new THREE.Points(sprayGeo, new THREE.PointsMaterial({
      color: 0xd8fff0, size: 0.13, transparent: true, opacity: 0.56, depthWrite: false
    }));
    world.add(spray);
    updaters.push((t, dt) => {
      spray.position.y = Math.sin(t * 1.8) * 0.12;
      spray.rotation.y = Math.sin(t * 0.22) * 0.025;
    });

    const waterfallMat = new THREE.MeshBasicMaterial({
      color: 0x81efd0, transparent: true, opacity: 0.26,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const falls = [];
    for (let i = 0; i < 3; i++) {
      const geometry = new THREE.PlaneGeometry(2.6 + i * 0.45, 17, 18, 52);
      const positions = geometry.attributes.position;
      const base = new Float32Array(positions.array);
      const fall = addMesh(world, geometry, waterfallMat.clone(), -15 + i * 15, 1.6, -28 - (i % 2) * 4);
      falls.push({ fall, geometry, positions, base, phase: i * 1.7 });
    }
    updaters.push((t) => {
      falls.forEach(({ fall, geometry, positions, base, phase }) => {
        for (let j = 0; j < positions.count; j++) {
          const x = base[j * 3], y = base[j * 3 + 1];
          positions.setZ(j, 0.18 * Math.sin(x * 2.4 + y * 0.6 + t * 2.1 + phase));
        }
        positions.needsUpdate = true;
        geometry.computeVertexNormals();
        fall.material.opacity = 0.2 + 0.07 * (0.5 + 0.5 * Math.sin(t * 1.5 + phase));
      });
      pagoda.rotation.y = Math.sin(t * 0.12) * 0.018;
      smallerPagoda.rotation.y = -Math.sin(t * 0.13) * 0.025;
    });

    const fireflyPositions = new Float32Array(190 * 3);
    for (let i = 0; i < 190; i++) {
      fireflyPositions[i * 3] = (Math.random() - 0.5) * 72;
      fireflyPositions[i * 3 + 1] = -3 + Math.random() * 22;
      fireflyPositions[i * 3 + 2] = -45 + Math.random() * 44;
    }
    const fireflyGeo = new THREE.BufferGeometry();
    fireflyGeo.setAttribute("position", new THREE.BufferAttribute(fireflyPositions, 3));
    const fireflies = new THREE.Points(fireflyGeo, new THREE.PointsMaterial({
      color: 0xa6ffd0, size: 0.18, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    world.add(fireflies);
    updaters.push((t) => { fireflies.rotation.y = Math.sin(t * 0.15) * 0.07; fireflies.position.y = Math.sin(t * 0.7) * 0.22; });
  }

  function buildDesertMirage() {
    scene.background = new THREE.Color(0x24130f);
    scene.fog = new THREE.FogExp2(0x3a2118, 0.009);
    camera.position.set(0, 9, 37);
    camera.lookAt(0, 6, -23);
    scene.add(new THREE.HemisphereLight(0xffd9b2, 0x28120e, 1.25));
    const sunLight = new THREE.DirectionalLight(0xffc18c, 2.15);
    sunLight.position.set(-14, 26, 15);
    scene.add(sunLight);
    const amber = new THREE.PointLight(0xff743c, 46, 95, 2);
    amber.position.set(12, 8, -32);
    scene.add(amber);

    const sun = addMesh(world, new THREE.SphereGeometry(5.4, 48, 32),
      new THREE.MeshBasicMaterial({ color: 0xffc27d }), 12, 16, -54);
    const sunHalo = addMesh(world, new THREE.SphereGeometry(8.1, 36, 24),
      new THREE.MeshBasicMaterial({ color: 0xff8f58, transparent: true, opacity: 0.12, side: THREE.BackSide }), 12, 16, -54);
    const sand = addMesh(world, new THREE.PlaneGeometry(140, 120, 100, 70),
      material(0x9a5837, 0.96, 0.02), 0, -7.4, -25);
    sand.rotation.x = -Math.PI / 2;
    const sandPos = sand.geometry.attributes.position;
    const sandBase = new Float32Array(sandPos.array);
    for (let i = 0; i < sandPos.count; i++) {
      const x = sandBase[i * 3], z = sandBase[i * 3 + 1];
      sandPos.setZ(i, Math.sin(x * 0.095 + z * 0.035) * 1.6 + Math.cos(z * 0.12 - x * 0.025) * 1.1);
    }
    sand.geometry.computeVertexNormals();

    const canyonColors = [0x743b2a, 0x9c5135, 0x613326, 0xb36643];
    for (let side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const cliff = addMesh(world, new THREE.DodecahedronGeometry(1.1, 1),
          material(canyonColors[(i + (side > 0 ? 1 : 0)) % canyonColors.length], 0.94, 0.02),
          side * (23 + (i % 2) * 5), 0.5 + (i % 3) * 2.3, -42 + i * 12);
        cliff.scale.set(8 + (i % 2) * 2, 17 + (i % 3) * 4, 7 + (i % 2) * 2);
        cliff.rotation.set(0.12 * i, side * 0.4, side * 0.05);
      }
    }
    const arch = addMesh(world, new THREE.TorusGeometry(7.4, 1.15, 12, 90, Math.PI),
      material(0xc37a4c, 0.88, 0.04), 0, 5.7, -42);
    arch.rotation.z = Math.PI;
    const archInner = addMesh(world, new THREE.TorusGeometry(5.4, 0.09, 8, 90, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0xf1a66c, transparent: true, opacity: 0.45 }), 0, 5.7, -40.8);
    archInner.rotation.z = Math.PI;

    // Layered sandstone faces and eroded hoodoos make the canyon walls read as rock, not blocks.
    const strataColors = [0x6b3427, 0xc17a51, 0x8e4933, 0xd18a5c, 0x713727];
    for (let side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = side * (25 + (i % 2) * 4);
        const z = -47 + i * 11;
        const height = 23 + (i % 3) * 5;
        const face = addMesh(world, new THREE.CylinderGeometry(7.5, 9.8, height, 7, 6),
          material(strataColors[i % strataColors.length], 0.96, 0.01), x, 1.2, z);
        face.scale.z = 0.72;
        face.rotation.z = side * (0.035 + i * 0.012);
        for (let band = 0; band < 5; band++) {
          const y = -7 + band * (height / 5) + (i % 2) * 0.24;
          const ledge = addMesh(world, new THREE.TorusGeometry(8.0 + (band % 2) * 0.8, 0.16, 5, 36, Math.PI * 1.15),
            material(strataColors[(i + band + 1) % strataColors.length], 0.98, 0.0),
            x, y, z + 0.5);
          ledge.rotation.y = side > 0 ? Math.PI : 0;
          ledge.rotation.z = Math.PI;
        }
      }
    }
    // Tall weathered sandstone fins on the skyline.
    for (let i = 0; i < 7; i++) {
      const x = -31 + i * 10.3;
      const h = 10 + (i * 7 % 13);
      const spire = addMesh(world, new THREE.ConeGeometry(3.1 + (i % 3) * 0.8, h, 6, 3),
        material(strataColors[i % strataColors.length], 0.98, 0.0),
        x, -5.6 + h * 0.48, -50 - (i % 3) * 5);
      spire.rotation.z = (i % 2 ? 1 : -1) * 0.08;
      const cap = addMesh(world, new THREE.DodecahedronGeometry(1.4, 1),
        material(0xc17a51, 0.98, 0), x + 0.6, -5.2 + h, -50 - (i % 3) * 5);
      cap.scale.set(2.4, 1.0, 2.0);
    }
    // Broad foreground dune ridges, shaped by a custom height field.
    for (let layer = 0; layer < 3; layer++) {
      const duneGeo = new THREE.PlaneGeometry(120, 28, 72, 22);
      const pos = duneGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getY(i);
        pos.setZ(i, Math.sin(x * 0.055 + layer * 1.4) * 1.25 + Math.cos(z * 0.16 + x * 0.018) * 0.5);
      }
      duneGeo.computeVertexNormals();
      const dune = addMesh(world, duneGeo,
        material([0xb87950, 0x98583b, 0x75402e][layer], 0.98, 0.0),
        0, -6.5 - layer * 0.28, 8 + layer * 7);
      dune.rotation.x = -Math.PI / 2;
    }

    const duneLines = [];
    for (let i = 0; i < 13; i++) {
      const line = addMesh(world, new THREE.TorusGeometry(5 + i * 1.15, 0.035, 6, 100, Math.PI),
        new THREE.MeshBasicMaterial({ color: 0xf4b77e, transparent: true, opacity: 0.13 }),
        -22 + i * 3.7, -5.6 + (i % 3) * 0.18, -3 - (i % 4) * 2);
      line.rotation.x = Math.PI / 2;
      duneLines.push(line);
    }
    const dustCount = 720;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 125;
      dustPositions[i * 3 + 1] = -5 + Math.random() * 25;
      dustPositions[i * 3 + 2] = -65 + Math.random() * 65;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
      color: 0xffd09a, size: 0.13, transparent: true, opacity: 0.5, depthWrite: false
    }));
    world.add(dust);
    updaters.push((t, dt) => {
      sunHalo.material.opacity = 0.08 + 0.04 * Math.sin(t * 0.35);
      sun.scale.setScalar(1 + Math.sin(t * 0.22) * 0.018);
      duneLines.forEach((line, i) => { line.rotation.z = Math.sin(t * 0.1 + i) * 0.025; });
      const positions = dust.geometry.attributes.position;
      for (let i = 0; i < dustCount; i++) {
        let x = positions.getX(i) + (3.1 + (i % 5) * 0.55) * dt;
        let y = positions.getY(i) + Math.sin(t * 0.7 + i) * dt * 0.08;
        if (x > 66) x = -66;
        positions.setXYZ(i, x, y, positions.getZ(i));
      }
      positions.needsUpdate = true;
      dust.rotation.z = Math.sin(t * 0.12) * 0.012;
      amber.intensity = 34 + 8 * (0.5 + 0.5 * Math.sin(t * 0.65));
    });
  }

  function buildCelestialObservatory() {
    scene.background = new THREE.Color(0x080d21);
    scene.fog = new THREE.FogExp2(0x0a1028, 0.0065);
    camera.position.set(0, 8, 34);
    camera.lookAt(0, 7, -22);
    scene.add(new THREE.HemisphereLight(0xc7d5ff, 0x080d21, 1.22));
    const key = new THREE.DirectionalLight(0xd9d0ff, 1.7);
    key.position.set(-18, 25, 12);
    scene.add(key);
    const starlight = new THREE.PointLight(0x9d8bff, 52, 100, 2);
    starlight.position.set(0, 12, -34);
    scene.add(starlight);
    createStars(world, 1450, 145, -4, 55);

    const platform = addMesh(world, new THREE.CylinderGeometry(14, 16, 0.8, 96),
      material(0x171d3e, 0.3, 0.72), 0, -5.8, -3);
    platform.rotation.y = 0.08;
    const platformRing = addMesh(world, new THREE.TorusGeometry(13.5, 0.09, 10, 160),
      new THREE.MeshBasicMaterial({ color: 0x9e8dff, transparent: true, opacity: 0.76 }), 0, -5.3, -3);
    platformRing.rotation.x = Math.PI / 2;

    const orrery = new THREE.Group();
    world.add(orrery);
    const armMat = new THREE.MeshStandardMaterial({ color: 0xd9c18c, metalness: 0.88, roughness: 0.2 });
    for (let i = 0; i < 3; i++) {
      const ring = addMesh(orrery, new THREE.TorusGeometry(7.2 + i * 2.05, 0.055, 8, 150),
        armMat.clone(), 0, 7.2, -15);
      ring.rotation.set(0.48 + i * 0.58, i * 0.36, 0.2 + i * 0.42);
    }
    const central = addMesh(orrery, new THREE.SphereGeometry(3.05, 48, 32),
      new THREE.MeshPhysicalMaterial({ color: 0xf0c88b, emissive: 0x6b3b8c, emissiveIntensity: 0.48, metalness: 0.48, roughness: 0.2, clearcoat: 1 }),
      0, 7.2, -15);
    const centralHalo = addMesh(orrery, new THREE.SphereGeometry(4.5, 36, 22),
      new THREE.MeshBasicMaterial({ color: 0x9e85ff, transparent: true, opacity: 0.12, side: THREE.BackSide }), 0, 7.2, -15);

    const planet = addMesh(world, new THREE.SphereGeometry(6.6, 56, 40),
      new THREE.MeshStandardMaterial({ color: 0x476a9e, roughness: 0.76, metalness: 0.16, emissive: 0x182d64, emissiveIntensity: 0.45 }),
      16, 16, -48);
    const planetRing = addMesh(world, new THREE.TorusGeometry(10.1, 0.52, 12, 180),
      new THREE.MeshStandardMaterial({ color: 0xd8c49b, metalness: 0.68, roughness: 0.27, transparent: true, opacity: 0.82 }),
      16, 16, -48);
    planetRing.rotation.set(1.12, -0.2, 0.16);
    const satellite = addMesh(world, new THREE.SphereGeometry(0.85, 24, 16),
      material(0xe7b9ff, 0.35, 0.55), -13, 7, -23);
    const orbit = addMesh(world, new THREE.TorusGeometry(14.6, 0.035, 6, 150),
      new THREE.MeshBasicMaterial({ color: 0x6c8dff, transparent: true, opacity: 0.42 }), 0, 7, -15);
    orbit.rotation.set(0.9, 0.2, 0.15);
    // Observatory terrace with radial brass inlays and a real telescope assembly.
    const observatory = new THREE.Group();
    world.add(observatory);
    const marble = material(0x26294a, 0.34, 0.62);
    addMesh(observatory, new THREE.CylinderGeometry(10.5, 11.4, 1.15, 64), marble, 0, -4.45, -3);
    addMesh(observatory, new THREE.TorusGeometry(10.7, 0.12, 8, 144),
      new THREE.MeshBasicMaterial({ color: 0xd6bd86, transparent: true, opacity: 0.72 }), 0, -3.82, -3).rotation.x = Math.PI / 2;
    for (let i = 0; i < 24; i++) {
      const angle = i / 24 * Math.PI * 2;
      const marker = addMesh(observatory, new THREE.BoxGeometry(0.12, 0.035, 1.45),
        new THREE.MeshBasicMaterial({ color: 0xbca77f, transparent: true, opacity: 0.7 }),
        Math.cos(angle) * 8.8, -3.82, -3 + Math.sin(angle) * 8.8);
      marker.rotation.y = -angle;
    }
    const domeBase = addMesh(observatory, new THREE.CylinderGeometry(5.2, 5.5, 3.1, 48),
      material(0x242747, 0.48, 0.52), -22, -1.9, -18);
    const dome = addMesh(observatory, new THREE.SphereGeometry(5.25, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x33365e, metalness: 0.62, roughness: 0.28 }), -22, -0.35, -18);
    const domeSeam = addMesh(observatory, new THREE.TorusGeometry(5.25, 0.09, 8, 80),
      new THREE.MeshBasicMaterial({ color: 0x9f9bd4, transparent: true, opacity: 0.65 }), -22, -0.35, -18);
    domeSeam.rotation.x = Math.PI / 2;
    addBox(observatory, -22, -0.15, -12.75, 1.35, 2.2, 0.16,
      new THREE.MeshBasicMaterial({ color: 0x8b91cf, transparent: true, opacity: 0.75 }));
    const telescope = new THREE.Group();
    observatory.add(telescope);
    addMesh(telescope, new THREE.CylinderGeometry(0.8, 1.25, 1.15, 16),
      material(0xb8a37e, 0.28, 0.82), 0, 0, 0);
    cylinderBetween(telescope, [0, 0.35, 0], [0, 5.4, -7.5], 0.22, material(0xd9c18c, 0.24, 0.9), 12);
    const tube = cylinderBetween(telescope, [0, 5.1, -7.05], [0, 6.0, -10.6], 0.72,
      new THREE.MeshStandardMaterial({ color: 0x4b537d, metalness: 0.82, roughness: 0.2 }), 20);
    const lens = addMesh(telescope, new THREE.CircleGeometry(0.62, 32),
      new THREE.MeshPhysicalMaterial({ color: 0x91d7ff, emissive: 0x354d9e, emissiveIntensity: 0.7, metalness: 0.3, roughness: 0.08, transparent: true, opacity: 0.82 }),
      0, 6.0, -10.66);
    lens.rotation.x = Math.PI;
    telescope.position.set(-22, -3.1, -18);
    const observatoryPillars = [];
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      const x = Math.cos(a) * 12.4;
      const z = -3 + Math.sin(a) * 12.4;
      const pillar = addMesh(world, new THREE.CylinderGeometry(0.42, 0.62, 6.2, 12),
        material(0x33375b, 0.5, 0.52), x, -2.5, z);
      addMesh(world, new THREE.CylinderGeometry(0.78, 0.78, 0.32, 12),
        material(0xd0b98d, 0.3, 0.76), x, 0.72, z);
      observatoryPillars.push(pillar);
    }
    // A softly banded procedural planet surface rather than a flat-colour sphere.
    const planetCanvas = document.createElement("canvas");
    planetCanvas.width = 512; planetCanvas.height = 256;
    const planetCtx = planetCanvas.getContext("2d");
    const planetGrad = planetCtx.createLinearGradient(0, 0, 512, 256);
    planetGrad.addColorStop(0, "#263b76");
    planetGrad.addColorStop(0.35, "#7994bc");
    planetGrad.addColorStop(0.62, "#394d86");
    planetGrad.addColorStop(1, "#c0a0a8");
    planetCtx.fillStyle = planetGrad;
    planetCtx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 45; i++) {
      planetCtx.fillStyle = i % 2 ? "rgba(190,205,230,.12)" : "rgba(12,24,65,.18)";
      planetCtx.beginPath();
      planetCtx.ellipse(Math.random() * 512, Math.random() * 256, 24 + Math.random() * 130, 2 + Math.random() * 12, Math.random() * 0.2, 0, Math.PI * 2);
      planetCtx.fill();
    }
    const planetTexture = new THREE.CanvasTexture(planetCanvas);
    planetTexture.colorSpace = THREE.SRGBColorSpace;
    planet.material.map = planetTexture;
    planet.material.color.set(0xffffff);
    planet.material.needsUpdate = true;
    updaters.push((t) => {
      telescope.rotation.y = Math.sin(t * 0.08) * 0.1;
      dome.rotation.y = Math.sin(t * 0.035) * 0.12;
      observatoryPillars.forEach((pillar, i) => {
        pillar.material.emissive = new THREE.Color(0x27234c);
        pillar.material.emissiveIntensity = 0.12 + 0.08 * Math.sin(t * 0.4 + i);
      });
    });

    const meteorCount = 160;
    const meteorPositions = new Float32Array(meteorCount * 3);
    for (let i = 0; i < meteorCount; i++) {
      meteorPositions[i * 3] = (Math.random() - 0.5) * 110;
      meteorPositions[i * 3 + 1] = -2 + Math.random() * 48;
      meteorPositions[i * 3 + 2] = -75 + Math.random() * 50;
    }
    const meteorGeo = new THREE.BufferGeometry();
    meteorGeo.setAttribute("position", new THREE.BufferAttribute(meteorPositions, 3));
    const meteors = new THREE.Points(meteorGeo, new THREE.PointsMaterial({
      color: 0xded8ff, size: 0.12, transparent: true, opacity: 0.65, depthWrite: false
    }));
    world.add(meteors);
    updaters.push((t) => {
      orrery.rotation.y = t * 0.045;
      orrery.rotation.x = Math.sin(t * 0.12) * 0.035;
      central.rotation.y = t * 0.12;
      centralHalo.material.opacity = 0.08 + 0.05 * Math.sin(t * 0.7);
      planet.rotation.y = t * 0.035;
      planetRing.rotation.z = 0.16 + Math.sin(t * 0.09) * 0.035;
      satellite.position.set(Math.cos(t * 0.24) * 14, 7 + Math.sin(t * 0.24) * 4, -23 + Math.sin(t * 0.24) * 9);
      meteors.rotation.y = t * 0.006;
    });
  }

  function buildSakuraNight() {
    scene.background = new THREE.Color(0x160f24);
    scene.fog = new THREE.FogExp2(0x20142c, 0.011);
    camera.position.set(0, 8, 34);
    camera.lookAt(0, 5, -22);
    scene.add(new THREE.HemisphereLight(0xf8d6ed, 0x140d22, 1.22));
    const moonLight = new THREE.DirectionalLight(0xffd8ee, 1.65);
    moonLight.position.set(-15, 24, 10);
    scene.add(moonLight);
    const lanternGlow = new THREE.PointLight(0xff9ecb, 38, 85, 2);
    lanternGlow.position.set(0, 7, -15);
    scene.add(lanternGlow);
    createStars(world, 420, 115, 7, 44);

    const moon = addMesh(world, new THREE.SphereGeometry(4.4, 48, 32),
      new THREE.MeshBasicMaterial({ color: 0xf8ddec }), 19, 19, -52);
    addMesh(world, new THREE.SphereGeometry(5.8, 36, 22),
      new THREE.MeshBasicMaterial({ color: 0xe9a8d0, transparent: true, opacity: 0.12, side: THREE.BackSide }), 19, 19, -52);

    const pond = addMesh(world, new THREE.PlaneGeometry(100, 62),
      new THREE.MeshPhysicalMaterial({ color: 0x171b39, roughness: 0.16, metalness: 0.48, clearcoat: 1, transparent: true, opacity: 0.88 }),
      0, -6.7, -9);
    pond.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 17; i++) {
      const reflection = addMesh(world, new THREE.TorusGeometry(0.9 + (i % 4) * 0.35, 0.018, 6, 70),
        new THREE.MeshBasicMaterial({ color: 0xffb7dc, transparent: true, opacity: 0.25 }),
        -24 + (i * 11 % 48), -6.55, -24 + (i * 7 % 32));
      reflection.rotation.x = Math.PI / 2;
      updaters.push((t) => { reflection.scale.setScalar(0.82 + 0.2 * Math.sin(t * 0.65 + i)); });
    }

    const groundMat = material(0x241a31, 0.93, 0.04);
    addBox(world, 0, -7.35, -34, 110, 0.8, 26, groundMat);
    function addBlossomTree(x, z, scale, phase) {
      const trunkMat = material(0x34232b, 0.9, 0.04);
      const trunk = cylinderBetween(world, [x, -6.7, z], [x + 1.4 * scale, 8.5 * scale - 6.7, z], 0.48 * scale, trunkMat, 10);
      trunk.rotation.z = 0.03;
      for (let branch = 0; branch < 5; branch++) {
        const side = branch % 2 ? 1 : -1;
        cylinderBetween(world,
          [x + 0.75 * scale, 3.6 * scale - 6.7, z],
          [x + (0.75 + side * (1.8 + branch * 0.22)) * scale, (6 + branch * 0.8) * scale - 6.7, z],
          0.2 * scale, trunkMat, 8);
      }
      const blossoms = [0xffa9d1, 0xffc3de, 0xe88dbb, 0xffd8e8];
      for (let i = 0; i < 36; i++) {
        const angle = i * 2.399 + phase;
        const radius = (1.2 + (i % 7) * 0.23) * scale;
        const puff = addMesh(world, new THREE.IcosahedronGeometry(0.58 * scale, 1),
          new THREE.MeshStandardMaterial({ color: blossoms[i % blossoms.length], roughness: 0.82, emissive: blossoms[i % blossoms.length], emissiveIntensity: 0.075 }),
          x + 1.4 * scale + Math.cos(angle) * radius,
          7.2 * scale - 6.7 + Math.sin(angle) * radius * 0.72,
          z + Math.sin(angle * 1.7) * radius * 0.7);
        puff.scale.set(1.1, 0.85, 1);
        const blossomBaseY = puff.position.y;
        updaters.push((t) => {
          puff.rotation.y = t * 0.08 + phase;
          puff.position.y = blossomBaseY + Math.sin(t * 0.42 + i + phase) * 0.14;
        });
      }
    }
    addBlossomTree(-25, -20, 1.05, 0.2);
    addBlossomTree(25, -18, 0.88, 1.6);
    addBlossomTree(-40, -34, 0.65, 2.4);

    const pagoda = new THREE.Group();
    world.add(pagoda);
    const wood = material(0x513143, 0.66, 0.34);
    const roof = new THREE.MeshStandardMaterial({ color: 0x34203b, metalness: 0.48, roughness: 0.38 });
    addBox(pagoda, 0, 0, 0, 9, 0.8, 8, wood);
    for (let level = 0; level < 3; level++) {
      const y = 2 + level * 3.2;
      for (let sx of [-1, 1]) for (let sz of [-1, 1]) {
        addMesh(pagoda, new THREE.CylinderGeometry(0.2, 0.25, 2.7, 9), wood, sx * 3.1, y, sz * 2.6);
      }
      const eave = addMesh(pagoda, new THREE.CylinderGeometry(0.35, 5.4 - level * 0.9, 1.15, 4, 1),
        roof.clone(), 0, y + 1.25, 0);
      eave.rotation.y = Math.PI / 4;
      eave.scale.z = 0.85;
    }
    pagoda.position.set(0, -5.2, -36);
    const lanterns = [];
    for (let i = 0; i < 7; i++) {
      const lantern = addMesh(world, new THREE.BoxGeometry(0.9, 1.35, 0.9),
        new THREE.MeshPhysicalMaterial({ color: 0xffa0c9, emissive: 0xff5c9e, emissiveIntensity: 0.62, roughness: 0.3, transmission: 0.12 }),
        -21 + i * 7, -2.2, -8 - (i % 3) * 7);
      addMesh(world, new THREE.ConeGeometry(0.72, 0.34, 4), material(0x47304b, 0.42, 0.45),
        lantern.position.x, -1.35, lantern.position.z).rotation.y = Math.PI / 4;
      lanterns.push(lantern);
    }

    // Vermilion torii gate framed by the blossom trees.
    const torii = new THREE.Group();
    world.add(torii);
    const vermilion = new THREE.MeshStandardMaterial({ color: 0x9e3349, metalness: 0.22, roughness: 0.48 });
    for (const x of [-4.6, 4.6]) {
      addMesh(torii, new THREE.CylinderGeometry(0.42, 0.56, 9.8, 14), vermilion, x, 0, 0);
      addMesh(torii, new THREE.CylinderGeometry(0.62, 0.62, 0.34, 14), vermilion, x, -4.45, 0);
    }
    addBox(torii, 0, 5.0, 0, 12.8, 0.8, 1.2, vermilion);
    addBox(torii, 0, 4.1, 0, 9.4, 0.46, 0.82, vermilion);
    const toriiCap = addMesh(torii, new THREE.BoxGeometry(13.8, 0.52, 1.55), vermilion, 0, 5.62, 0);
    toriiCap.rotation.z = -0.025;
    addBox(torii, 0, 2.1, 0, 0.9, 0.5, 0.9, material(0xd4aa80, 0.5, 0.32));
    torii.position.set(0, -0.7, -26);

    // Gently arched wooden footbridge and carved balustrades over the pond.
    const moonBridge = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-13, -5.65, -1),
      new THREE.Vector3(-9, -4.75, -1.4),
      new THREE.Vector3(-4, -4.05, -1.7),
      new THREE.Vector3(0, -3.82, -1.8),
      new THREE.Vector3(4, -4.05, -1.7),
      new THREE.Vector3(9, -4.75, -1.4),
      new THREE.Vector3(13, -5.65, -1)
    ]);
    const bridgeWood = material(0x63384d, 0.62, 0.32);
    for (let i = 0; i < 20; i++) {
      const u = i / 19;
      const p = moonBridge.getPoint(u);
      const tangent = moonBridge.getTangent(u);
      const plank = addMesh(world, new THREE.BoxGeometry(1.28, 0.22, 2.2), bridgeWood.clone(), p.x, p.y, p.z);
      plank.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
    }
    for (const side of [-1, 1]) {
      const rail = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-13, -5.1, -1 + side * 0.95),
        new THREE.Vector3(-8, -4.15, -1.3 + side * 0.95),
        new THREE.Vector3(0, -3.25, -1.8 + side * 0.95),
        new THREE.Vector3(8, -4.15, -1.3 + side * 0.95),
        new THREE.Vector3(13, -5.1, -1 + side * 0.95)
      ]);
      addMesh(world, new THREE.TubeGeometry(rail, 42, 0.1, 8, false), bridgeWood.clone());
      for (let i = 0; i < 7; i++) {
        const p = rail.getPoint(i / 6);
        addMesh(world, new THREE.CylinderGeometry(0.1, 0.13, 0.7, 8), bridgeWood.clone(), p.x, p.y - 0.16, p.z);
      }
    }
    // Stone tōrō lanterns beside the approach to the gate.
    for (let i = 0; i < 3; i++) {
      const x = -16 + i * 16;
      const z = -9 - (i % 2) * 3;
      const stone = material(0x696176, 0.86, 0.1);
      addMesh(world, new THREE.CylinderGeometry(0.28, 0.4, 1.75, 8), stone, x, -5.7, z);
      addMesh(world, new THREE.BoxGeometry(1.2, 0.75, 1.2), stone, x, -4.55, z);
      addMesh(world, new THREE.BoxGeometry(0.82, 0.88, 0.82),
        new THREE.MeshBasicMaterial({ color: 0xffb5d7, transparent: true, opacity: 0.38 }), x, -3.72, z);
      addMesh(world, new THREE.ConeGeometry(0.9, 0.42, 4), stone, x, -3.05, z).rotation.y = Math.PI / 4;
    }

    const petalCount = 430;
    const petalPositions = new Float32Array(petalCount * 3);
    const petalPhases = new Float32Array(petalCount);
    for (let i = 0; i < petalCount; i++) {
      petalPositions[i * 3] = (Math.random() - 0.5) * 88;
      petalPositions[i * 3 + 1] = -1 + Math.random() * 27;
      petalPositions[i * 3 + 2] = -48 + Math.random() * 55;
      petalPhases[i] = Math.random() * Math.PI * 2;
    }
    const petalGeo = new THREE.BufferGeometry();
    petalGeo.setAttribute("position", new THREE.BufferAttribute(petalPositions, 3));
    const petals = new THREE.Points(petalGeo, new THREE.PointsMaterial({
      color: 0xffb8d8, size: 0.22, transparent: true, opacity: 0.76, depthWrite: false
    }));
    world.add(petals);
    updaters.push((t, dt) => {
      const positions = petals.geometry.attributes.position;
      for (let i = 0; i < petalCount; i++) {
        let x = positions.getX(i) + Math.sin(t * 0.42 + petalPhases[i]) * dt * 1.45;
        let y = positions.getY(i) - (0.48 + (i % 5) * 0.09) * dt;
        if (y < -7.5) { y = 22 + Math.random() * 8; x = (Math.random() - 0.5) * 88; }
        positions.setXY(i, x, y);
      }
      positions.needsUpdate = true;
      moon.position.y = 19 + Math.sin(t * 0.12) * 0.25;
      lanterns.forEach((lantern, i) => {
        lantern.material.emissiveIntensity = 0.42 + 0.24 * (0.5 + 0.5 * Math.sin(t * 1.3 + i));
      });
      pagoda.rotation.y = Math.sin(t * 0.1) * 0.014;
    });
  }

  function buildCrystalCavern() {
    scene.background = new THREE.Color(0x09091c);
    scene.fog = new THREE.FogExp2(0x11102a, 0.014);
    camera.position.set(0, 7, 32);
    camera.lookAt(0, 6, -18);
    scene.add(new THREE.HemisphereLight(0xbcc9ff, 0x080817, 1.18));
    const violet = new THREE.PointLight(0x9067ff, 52, 88, 2);
    violet.position.set(-12, 8, -20);
    scene.add(violet);
    const cyan = new THREE.PointLight(0x4bdde8, 34, 78, 2);
    cyan.position.set(15, 10, -17);
    scene.add(cyan);

    const floor = addMesh(world, new THREE.PlaneGeometry(120, 100),
      material(0x17152a, 0.35, 0.62), 0, -7, -18);
    floor.rotation.x = -Math.PI / 2;
    const basalt = material(0x19182d, 0.91, 0.16);
    for (let side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const pillar = addMesh(world, new THREE.DodecahedronGeometry(1.1, 1), basalt.clone(),
          side * (27 + (i % 2) * 4), -0.5 + (i % 3) * 1.2, -42 + i * 8);
        pillar.scale.set(5 + (i % 3), 14 + (i % 4) * 3, 5 + (i % 2) * 2);
        pillar.rotation.set(i * 0.12, i * 0.4, side * 0.06);
      }
    }
    const palette = [0x9b7cff, 0x62ddec, 0xc39aff, 0x6d94ff, 0x77f1dc];
    const crystals = [];
    function addCrystalCluster(x, z, scale, phase) {
      const group = new THREE.Group();
      world.add(group);
      for (let i = 0; i < 9; i++) {
        const height = (4 + (i * 7 % 9)) * scale;
        const radius = (0.72 + (i % 3) * 0.24) * scale;
        const color = palette[(i + Math.floor(phase)) % palette.length];
        const crystal = addMesh(group, new THREE.CylinderGeometry(0.02, radius, height, 6, 1),
          new THREE.MeshPhysicalMaterial({
            color, metalness: 0.44, roughness: 0.16, transmission: 0.16,
            emissive: color, emissiveIntensity: 0.35, clearcoat: 1, clearcoatRoughness: 0.08
          }),
          (i - 4) * 0.82 * scale, height * 0.45 - 5.4 * scale, Math.sin(i * 3.1) * 0.75 * scale);
        crystal.rotation.z = (i - 4) * 0.075;
        crystal.rotation.x = (i % 3 - 1) * 0.08;
        crystals.push({ crystal, phase: phase + i * 0.4 });
      }
      group.position.set(x, 0, z);
      return group;
    }
    addCrystalCluster(-19, -22, 1.05, 0.4);
    addCrystalCluster(18, -24, 0.92, 1.7);
    addCrystalCluster(0, -39, 1.35, 2.5);
    addCrystalCluster(-34, -4, 0.55, 3.2);
    addCrystalCluster(34, -3, 0.62, 4.1);

    // Enclosed cavern ceiling with irregular rock ribs and hanging crystal spears.
    const ceiling = addMesh(world, new THREE.PlaneGeometry(112, 96, 64, 48),
      material(0x17152a, 0.98, 0.04), 0, 25, -18);
    ceiling.rotation.x = Math.PI / 2;
    const ceilingPos = ceiling.geometry.attributes.position;
    for (let i = 0; i < ceilingPos.count; i++) {
      const x = ceilingPos.getX(i), z = ceilingPos.getY(i);
      ceilingPos.setZ(i, -3.5 + Math.sin(x * 0.14) * 2.0 + Math.cos(z * 0.12) * 1.7 + Math.sin(x * 0.32 + z * 0.18) * 0.8);
    }
    ceiling.geometry.computeVertexNormals();
    const stalactiteColors = [0x34304e, 0x262b49, 0x332444];
    for (let i = 0; i < 22; i++) {
      const x = -52 + (i * 17 % 105);
      const z = -53 + (i * 13 % 67);
      const h = 5 + (i * 11 % 12);
      const rock = addMesh(world, new THREE.ConeGeometry(1.8 + (i % 3) * 0.45, h, 6, 2),
        material(stalactiteColors[i % stalactiteColors.length], 0.98, 0.02), x, 22 - h * 0.48, z);
      rock.rotation.z = (i % 2 ? 1 : -1) * 0.06;
      if (i % 3 === 0) {
        const inner = addMesh(world, new THREE.ConeGeometry(0.55, h * 0.65, 6, 1),
          new THREE.MeshPhysicalMaterial({ color: 0x8c78dd, emissive: 0x4933a1, emissiveIntensity: 0.28, roughness: 0.18, metalness: 0.38, clearcoat: 1 }),
          x, 20 - h * 0.4, z + 0.25);
        inner.rotation.z = Math.PI;
      }
    }
    // Large central amethyst geode with layered, sharply faceted points.
    const geodeBase = addMesh(world, new THREE.DodecahedronGeometry(1.4, 1),
      material(0x24213c, 0.55, 0.42), 0, -4.9, -34);
    geodeBase.scale.set(13, 5.8, 8);
    const geodeColors = [0x6d4fd0, 0x9378f0, 0x4fbacb, 0xb49aff, 0x526fe0, 0x77d9e3];
    for (let i = 0; i < 32; i++) {
      const angle = i * 2.399;
      const height = 5.5 + (i * 7 % 13);
      const radius = 0.65 + (i % 4) * 0.28;
      const x = Math.cos(angle) * (3.2 + (i % 3) * 1.4);
      const z = -34 + Math.sin(angle) * (2.4 + (i % 4) * 0.55);
      const crystal = addMesh(world, new THREE.CylinderGeometry(0.015, radius, height, 6, 1),
        new THREE.MeshPhysicalMaterial({
          color: geodeColors[i % geodeColors.length],
          emissive: geodeColors[i % geodeColors.length],
          emissiveIntensity: 0.4, metalness: 0.38, roughness: 0.12,
          transmission: 0.22, clearcoat: 1, clearcoatRoughness: 0.04
        }), x, -2.7 + height * 0.42, z);
      crystal.rotation.z = Math.cos(angle) * 0.16;
      crystal.rotation.x = Math.sin(angle) * 0.12;
      crystals.push({ crystal, phase: angle });
    }
    // Glossy underground pool catches the coloured lights from the crystal walls.
    const pool = addMesh(world, new THREE.PlaneGeometry(74, 36),
      new THREE.MeshPhysicalMaterial({ color: 0x111b38, metalness: 0.58, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.78 }),
      0, -6.78, -4);
    pool.rotation.x = -Math.PI / 2;
    const poolRings = [];
    for (let i = 0; i < 12; i++) {
      const ring = addMesh(world, new THREE.TorusGeometry(0.8 + (i % 4) * 0.4, 0.022, 6, 72),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0x81ddec : 0xb59bff, transparent: true, opacity: 0.2 }),
        -22 + (i * 9 % 44), -6.65, -18 + (i * 7 % 26));
      ring.rotation.x = Math.PI / 2;
      poolRings.push(ring);
    }
    updaters.push((t) => {
      poolRings.forEach((ring, i) => {
        ring.scale.setScalar(0.8 + 0.22 * Math.sin(t * 0.7 + i));
        ring.material.opacity = 0.1 + 0.12 * (0.5 + 0.5 * Math.sin(t * 0.45 + i));
      });
      geodeBase.rotation.y = Math.sin(t * 0.08) * 0.018;
    });

    const floating = [];
    for (let i = 0; i < 18; i++) {
      const shard = addMesh(world, new THREE.OctahedronGeometry(0.75 + (i % 4) * 0.3, 0),
        new THREE.MeshStandardMaterial({
          color: palette[i % palette.length], emissive: palette[i % palette.length],
          emissiveIntensity: 0.42, metalness: 0.55, roughness: 0.18
        }),
        (Math.random() - 0.5) * 48, 1 + Math.random() * 18, -35 + Math.random() * 30);
      floating.push({ shard, phase: Math.random() * Math.PI * 2, speed: 0.12 + Math.random() * 0.15, baseY: shard.position.y });
    }
    const moteCount = 360;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = (Math.random() - 0.5) * 90;
      motePositions[i * 3 + 1] = -4 + Math.random() * 28;
      motePositions[i * 3 + 2] = -54 + Math.random() * 52;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
    const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
      color: 0xcab7ff, size: 0.14, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    world.add(motes);
    updaters.push((t) => {
      crystals.forEach(({ crystal, phase }) => {
        crystal.rotation.y = Math.sin(t * 0.15 + phase) * 0.06;
        crystal.material.emissiveIntensity = 0.22 + 0.2 * (0.5 + 0.5 * Math.sin(t * 0.8 + phase));
      });
      floating.forEach(({ shard, phase, speed, baseY }) => {
        shard.rotation.x = t * speed + phase;
        shard.rotation.y = t * speed * 0.8 + phase;
        shard.position.y = baseY + Math.sin(t * 0.55 + phase) * 0.42;
      });
      violet.intensity = 40 + 14 * (0.5 + 0.5 * Math.sin(t * 0.45));
      cyan.intensity = 24 + 12 * (0.5 + 0.5 * Math.sin(t * 0.52 + 1.4));
      motes.rotation.y = Math.sin(t * 0.1) * 0.04;
    });
  }

  const builders = {
    default: buildDefault,
    aurora: buildAurora,
    ocean: buildOcean,
    solar: buildSolar,
    cyber: buildCyber,
    jade: buildJadeGarden,
    desert: buildDesertMirage,
    celestial: buildCelestialObservatory,
    sakura: buildSakuraNight,
    crystal: buildCrystalCavern,
    custom: buildCustom
  };

  function ensureRenderer() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: window.innerWidth > 700,
      powerPreference: "low-power",
      stencil: false,
      depth: true
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.15 : 1.5));
    renderer.setSize(backdrop.clientWidth || window.innerWidth, backdrop.clientHeight || window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(backdrop);
    window.addEventListener("resize", resize, { passive: true });
  }

  function resize() {
    if (!renderer || !camera) return;
    const width = Math.max(1, backdrop.clientWidth || window.innerWidth);
    const height = Math.max(1, backdrop.clientHeight || window.innerHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function disposeWorld() {
    updaters = [];
    if (world && scene) scene.remove(world);
    if (world) {
      world.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((mat) => {
            if (mat.map) mat.map.dispose();
            mat.dispose();
          });
        }
      });
    }
    world = null;
    scene = null;
    camera = null;
  }

  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    lastTime = 0;
  }

  function startLoop() {
    if (raf || !renderer || !scene || document.hidden || isReduced()) return;
    const tick = (now) => {
      raf = 0;
      if (!renderer || !scene || document.hidden || isReduced()) return;
      const dt = Math.min(0.04, lastTime ? (now - lastTime) / 1000 : 0.016);
      lastTime = now;
      elapsed += dt;
      updaters.forEach((update) => update(elapsed, dt));
      camera.position.x += (pointerX * 0.8 - camera.position.x * 0.018) * 0.018;
      camera.position.y += (pointerY * 0.34 - (camera.position.y - baseCameraY) * 0.018) * 0.018;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    var baseCameraY = camera.position.y;
    raf = requestAnimationFrame(tick);
  }

  function renderStaticFrame() {
    if (renderer && scene) renderer.render(scene, camera);
  }

  function activate(theme) {
    if (theme === "metro") {
      activeTheme = "metro";
      stopLoop();
      disposeWorld();
      body.classList.remove("xy-theme-3d-enabled");
      canvas.style.display = "none";
      return;
    }
    if (!SUPPORTED.has(theme)) theme = "default";
    if (activeTheme === theme && scene) {
      canvas.style.display = "block";
      if (isReduced()) { stopLoop(); renderStaticFrame(); } else startLoop();
      return;
    }

    activeTheme = theme;
    stopLoop();
    disposeWorld();
    ensureRenderer();
    canvas.style.display = "block";
    body.classList.add("xy-theme-3d-enabled");
    scene = new THREE.Scene();
    world = new THREE.Group();
    scene.add(world);
    camera = new THREE.PerspectiveCamera(theme === "custom" ? 42 : 43, 1, 0.1, 220);
    elapsed = 0;
    builders[theme]();
    resize();
    if (isReduced()) renderStaticFrame();
    else startLoop();
    if (theme === "custom") backdrop.style.backgroundPosition = "center center";
  }

  const currentTheme = () => body.dataset.xyTheme || document.documentElement.dataset.xyTheme || "default";

  function syncTheme() {
    const next = currentTheme();
    reduced = body.classList.contains("xy-theme-reduced-motion");
    if (next !== activeTheme || (next === "custom" && !scene)) activate(next);
    else if (scene) {
      if (isReduced()) { stopLoop(); renderStaticFrame(); }
      else startLoop();
    }
  }

  const observer = new MutationObserver((changes) => {
    const themeChanged = changes.some((change) => change.type === "attributes" && change.attributeName === "data-xy-theme");
    const motionChanged = changes.some((change) => change.type === "attributes" && change.attributeName === "class");
    if (themeChanged || motionChanged) syncTheme();
  });
  observer.observe(body, { attributes: true, attributeFilter: ["data-xy-theme", "class"] });

  body.addEventListener("pointermove", (event) => {
    if (activeTheme === "metro") return;
    pointerX = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    pointerY = (0.5 - event.clientY / Math.max(1, window.innerHeight)) * 2;
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopLoop();
    else if (scene && !isReduced()) startLoop();
    else renderStaticFrame();
  });
  prefersReduced?.addEventListener?.("change", () => syncTheme());

  const initialTheme = currentTheme();
  if (initialTheme !== "metro") activate(initialTheme);
  else activate("metro");
  window.addEventListener("pagehide", () => { stopLoop(); observer.disconnect(); }, { once: true });
})();
