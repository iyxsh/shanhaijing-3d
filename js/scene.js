import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * 国风意境舞台（非生物建模）：
 * 远山剪影 + 石台 + 魂环 + 光球 + 氛围粒子，按条目 atmosphere 的 element / 配色驱动。
 * 不依赖外部 GLB 资产，纯静态仓库可直接运行。
 */

function hex(c) {
  return new THREE.Color(c);
}

/** 锯齿山脊剪影 */
function createRidge(width, height, color, opacity, z, seed = 1) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  const peaks = 5;
  for (let i = 0; i <= peaks; i++) {
    const x = -width / 2 + (width / peaks) * i;
    const y = height * (0.35 + 0.65 * Math.abs(Math.sin(seed * 1.7 + i * 1.3)));
    shape.lineTo(x, y);
  }
  shape.lineTo(width / 2, 0);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, fog: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -1.05, z);
  return mesh;
}

/** 氛围粒子 */
function createParticles(count, glow, element) {
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const r = 1.2 + Math.random() * 1.6;
    const a = Math.random() * Math.PI * 2;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = -0.8 + Math.random() * 2.4;
    positions[i * 3 + 2] = Math.sin(a) * r;
    speeds[i] = 0.15 + Math.random() * 0.35;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.045,
    color: hex(glow),
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.userData = { speeds, element };
  return points;
}

function updateParticles(points, dt, t) {
  const pos = points.geometry.attributes.position;
  const { speeds, element } = points.userData;
  const n = pos.count;
  for (let i = 0; i < n; i++) {
    let y = pos.getY(i);
    let x = pos.getX(i);
    let z = pos.getZ(i);
    const sp = speeds[i];

    if (element === 'fire') {
      y += sp * dt * 0.8;
    } else if (element === 'storm') {
      x += Math.sin(t * 1.3 + i) * dt * 0.35;
      y += sp * dt * 0.2;
    } else if (element === 'water') {
      const a = Math.atan2(z, x) + dt * 0.25;
      const r = Math.hypot(x, z);
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      y += sp * dt * 0.12;
    } else {
      y += sp * dt * 0.18;
    }

    if (y > 1.6) {
      y = -0.9;
      const r = 1.2 + Math.random() * 1.6;
      const a = Math.random() * Math.PI * 2;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;

  if (element === 'light') {
    points.material.opacity = 0.55 + 0.3 * Math.sin(t * 2.2);
  }
}

export function createStage(canvas, entry) {
  const atm = (entry && entry.atmosphere) || {};
  const model = (entry && entry.model) || {};
  const element = atm.element || 'earth';
  const glow = atm.glow || '#e8d9a0';
  const accent = atm.accent || model.accentColor || '#c9a86a';
  const primary = atm.primary || model.bodyColor || '#8a6a4a';

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1c1a16);
  scene.fog = new THREE.Fog(0x1c1a16, 6, 15);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(3.0, 1.8, 3.8);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.0;
  controls.minDistance = 2.4;
  controls.maxDistance = 9;

  // 灯光：暖主光 + 冷补光 + 氛围点光
  scene.add(new THREE.AmbientLight(0xfff2d8, 0.45));
  const dir = new THREE.DirectionalLight(0xffe6b8, 1.0);
  dir.position.set(4, 6, 3);
  scene.add(dir);
  const fill = new THREE.PointLight(hex(accent), 0.7, 12);
  fill.position.set(-3, 1.5, -2);
  scene.add(fill);

  // 远山剪影（三层，由远及近）
  scene.add(createRidge(9, 1.6, 0x2a2620, 0.55, -5.5, 2));
  scene.add(createRidge(8, 1.2, 0x332e26, 0.7, -4.0, 5));
  scene.add(createRidge(7, 0.9, 0x3b352b, 0.85, -2.6, 9));

  // 石台圆盘
  const ground = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.5, 0.12, 48),
    new THREE.MeshStandardMaterial({ color: hex(primary), roughness: 0.9, metalness: 0.05 })
  );
  ground.position.y = -1.1;
  scene.add(ground);

  // 魂环：两道交错光环
  const ringGroup = new THREE.Group();
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.014, 12, 72),
    new THREE.MeshBasicMaterial({ color: hex(glow), transparent: true, opacity: 0.55 })
  );
  ring1.rotation.x = Math.PI / 2.3;
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.01, 12, 64),
    new THREE.MeshBasicMaterial({ color: hex(accent), transparent: true, opacity: 0.4 })
  );
  ring2.rotation.x = Math.PI / 1.8;
  ring2.rotation.y = Math.PI / 4;
  ringGroup.add(ring1, ring2);
  ringGroup.position.y = 0.1;
  scene.add(ringGroup);

  // 中央光球
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 24, 18),
    new THREE.MeshBasicMaterial({ color: hex(glow), transparent: true, opacity: 0.95 })
  );
  orb.position.y = 0.1;
  scene.add(orb);
  const orbLight = new THREE.PointLight(hex(glow), 0.8, 6);
  orbLight.position.copy(orb.position);
  scene.add(orbLight);

  // 氛围粒子
  const particles = createParticles(140, glow, element);
  scene.add(particles);

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    if (canvas.width !== Math.floor(w) || canvas.height !== Math.floor(h)) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const clock = new THREE.Clock();
  let raf;
  function loop() {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    controls.update();

    ringGroup.rotation.y += dt * 0.4;
    ring1.rotation.z += dt * 0.2;
    const breathe = 1 + 0.06 * Math.sin(t * 1.6);
    orb.scale.setScalar(breathe);
    orbLight.intensity = 0.6 + 0.25 * Math.sin(t * 1.6);

    updateParticles(particles, dt, t);
    renderer.render(scene, camera);
  }
  loop();

  return {
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
        }
      });
      renderer.dispose();
    }
  };
}
