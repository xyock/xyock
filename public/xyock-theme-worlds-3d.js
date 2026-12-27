import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js";

(() => {
  "use strict";

  const backdrop = document.getElementById("xyThemeBackdrop");
  const body = document.body;
  if (!backdrop || !body) return;

  const SUPPORTED = new Set(["default", "aurora", "ocean", "solar", "cyber", "custom"]);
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
    scene.background = new THREE.Color(0x080d16);
    scene.fog = new THREE.FogExp2(0x080d16, 0.012);
    camera.position.set(0, 4, 26);
    camera.lookAt(0, 1, -5);
    addLights(scene);
    createStars(world, 520, 100, -2, 38);

    const platform = addMesh(world, new THREE.CylinderGeometry(15, 17, 0.75, 96), material(0x101c2c, 0.32, 0.7), 0, -5.1, -1);
    const platformRing = addMesh(world, new THREE.TorusGeometry(14.2, 0.08, 12, 160), new THREE.MeshBasicMaterial({ color: 0x55d9d0, transparent: true, opacity: 0.78 }), 0, -4.66, -1);
    platformRing.rotation.x = Math.PI / 2;

    const core = addMesh(world, new THREE.IcosahedronGeometry(5.7, 2), new THREE.MeshPhysicalMaterial({
      color: 0x9cc7d7, metalness: 0.86, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08,
      transmission: 0.12, thickness: 1.8
    }), 0, 1.5, -2);
    const wire = addMesh(world, new THREE.IcosahedronGeometry(5.82, 1), new THREE.MeshBasicMaterial({
      color: 0x6debdc, wireframe: true, transparent: true, opacity: 0.22
    }), 0, 1.5, -2);

    const ringA = addMesh(world, new THREE.TorusGeometry(8.5, 0.085, 12, 180), new THREE.MeshStandardMaterial({
      color: 0x62e5d5, emissive: 0x1a9e9b, emissiveIntensity: 1.1, metalness: 0.65, roughness: 0.22
    }), 0, 1.5, -2);
    ringA.rotation.set(0.65, 0.1, 0.22);
    const ringB = addMesh(world, new THREE.TorusGeometry(10.3, 0.045, 10, 180), new THREE.MeshBasicMaterial({
      color: 0x879dff, transparent: true, opacity: 0.62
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
        new THREE.MeshStandardMaterial({ color: 0x1c3444, metalness: 0.72, roughness: 0.24, emissive: 0x123c4b, emissiveIntensity: 0.42 }),
        x, -4.2 + h / 2, -19 - (i % 4) * 3);
      columns.push(col);
      const cap = addMesh(world, new THREE.BoxGeometry(0.48, 0.045, 0.48), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x5bf2db : 0x7b9cff }), x, -4.1 + h, -19 - (i % 4) * 3);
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

  const builders = {
    default: buildDefault,
    aurora: buildAurora,
    ocean: buildOcean,
    solar: buildSolar,
    cyber: buildCyber,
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
