import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * 程序化风格化低模查看器：基于条目 model 规格，用基础几何体组合出意象化 3D 形象。
 * 不依赖外部 GLB 资产，保证纯静态仓库可直接上线；后续可替换为高精度 glTF。
 */

function parseFeatures(features = []) {
  const m = {};
  features.forEach((f) => {
    const [k, v] = String(f).split(':');
    m[k] = parseInt(v || '1', 10);
  });
  return m;
}

function mat(color, rough = 0.75) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05 });
}

function makeMesh(geo, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  return mesh;
}

/** 尾巴：count 根细锥从身后扇形展开 */
function addTails(group, count, accent, spread = 1.4) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    const tail = makeMesh(new THREE.ConeGeometry(0.06, 0.7, 8), mat(accent), -0.7, 0.1, t * spread);
    tail.rotation.z = Math.PI / 2.4;
    tail.rotation.y = -t * spread;
    group.add(tail);
  }
}

/** 翅膀：count 片扁平扁锥 */
function addWings(group, count, accent, side = 1) {
  for (let i = 0; i < count; i++) {
    const wing = makeMesh(new THREE.ConeGeometry(0.18, 0.9, 4), mat(accent, 0.6), side * 0.55, 0.25, 0);
    wing.scale.set(0.35, 1, 1);
    wing.rotation.z = side * -0.9;
    group.add(wing);
  }
}

function buildCreature(spec = {}) {
  const body = new THREE.Group();
  const bodyColor = spec.bodyColor || '#8a7a5a';
  const accent = spec.accentColor || '#4a3f28';
  const f = parseFeatures(spec.features || []);
  const B = mat(bodyColor);
  const A = mat(accent);

  switch (spec.type) {
    case 'bird': {
      const torso = makeMesh(new THREE.SphereGeometry(0.55, 24, 18), B, 0, 0.1, 0);
      torso.scale.set(1, 1.15, 0.8);
      body.add(torso);
      const head = makeMesh(new THREE.SphereGeometry(0.28, 20, 16), B, 0, 0.75, 0.15);
      body.add(head);
      const beak = makeMesh(new THREE.ConeGeometry(0.08, 0.22, 8), A, 0, 0.72, 0.42);
      beak.rotation.x = Math.PI / 2;
      body.add(beak);
      addWings(body, Math.max(1, f.wings || 2) / 2, accent, 1);
      addWings(body, Math.max(1, f.wings || 2) / 2, accent, -1);
      const legs = f.legs || 2;
      for (let i = 0; i < legs; i++) {
        const leg = makeMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), A, i === 0 ? -0.12 : 0.12, -0.5, 0);
        body.add(leg);
      }
      break;
    }
    case 'ox': {
      const torso = makeMesh(new THREE.CapsuleGeometry(0.55, 0.9, 8, 16), B, 0, 0.1, 0);
      torso.rotation.z = Math.PI / 2;
      body.add(torso);
      const head = makeMesh(new THREE.SphereGeometry(0.32, 20, 16), B, 0.85, 0.25, 0);
      body.add(head);
      const legs = f.legs || 1;
      for (let i = 0; i < Math.max(1, legs); i++) {
        const leg = makeMesh(new THREE.CylinderGeometry(0.08, 0.06, 0.7, 8), A, i === 0 ? -0.25 : 0.25, -0.5, 0);
        body.add(leg);
      }
      break;
    }
    case 'serpent': {
      const coils = f.coil || 3;
      for (let i = 0; i < coils; i++) {
        const seg = makeMesh(new THREE.SphereGeometry(0.34 - i * 0.03, 18, 14), B, i * 0.28, Math.sin(i * 0.9) * 0.18, i * 0.12);
        body.add(seg);
      }
      const heads = f.heads || 1;
      for (let h = 0; h < heads; h++) {
        const hd = makeMesh(new THREE.SphereGeometry(0.24, 18, 14), A, coils * 0.28, 0.4 + h * 0.05, 0);
        hd.position.x += (h - (heads - 1) / 2) * 0.18;
        body.add(hd);
      }
      if (f.wings) { addWings(body, f.wings / 2, accent, 1); addWings(body, f.wings / 2, accent, -1); }
      break;
    }
    case 'humanoid': {
      const torso = makeMesh(new THREE.CylinderGeometry(0.34, 0.42, 0.9, 16), B, 0, 0.2, 0);
      body.add(torso);
      const head = makeMesh(new THREE.SphereGeometry(0.26, 20, 16), B, 0, 0.9, 0);
      body.add(head);
      const armL = makeMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8), A, -0.45, 0.25, 0);
      const armR = makeMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8), A, 0.45, 0.25, 0);
      armL.rotation.z = 0.35; armR.rotation.z = -0.35;
      body.add(armL, armR);
      const legL = makeMesh(new THREE.CylinderGeometry(0.08, 0.07, 0.7, 8), A, -0.15, -0.6, 0);
      const legR = makeMesh(new THREE.CylinderGeometry(0.08, 0.07, 0.7, 8), A, 0.15, -0.6, 0);
      body.add(legL, legR);
      if (f.shield) {
        const shield = makeMesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 20), A, -0.7, 0.2, 0.1);
        shield.rotation.z = Math.PI / 2; body.add(shield);
      }
      if (f.axe) {
        const axe = makeMesh(new THREE.ConeGeometry(0.14, 0.4, 6), A, 0.7, 0.4, 0);
        body.add(axe);
      }
      if (f.staff) {
        const staff = makeMesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 8), A, 0.6, 0, 0);
        body.add(staff);
      }
      if (f.crown) {
        const crown = makeMesh(new THREE.TorusGeometry(0.18, 0.04, 8, 18), A, 0, 1.15, 0);
        crown.rotation.x = Math.PI / 2; body.add(crown);
      }
      if (f.tail) {
        const tail = makeMesh(new THREE.ConeGeometry(0.07, 0.6, 8), A, -0.3, -0.1, 0);
        tail.rotation.z = Math.PI / 2.2; body.add(tail);
      }
      break;
    }
    case 'ball': {
      const core = makeMesh(new THREE.SphereGeometry(0.6, 24, 18), B, 0, 0.1, 0);
      body.add(core);
      const legs = f.legs || 6;
      for (let i = 0; i < legs; i++) {
        const a = (i / legs) * Math.PI * 2;
        const leg = makeMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), A, Math.cos(a) * 0.5, -0.2, Math.sin(a) * 0.5);
        leg.rotation.z = Math.cos(a) * 0.5; leg.rotation.x = Math.sin(a) * 0.5;
        body.add(leg);
      }
      addWings(body, (f.wings || 4) / 2, accent, 1);
      addWings(body, (f.wings || 4) / 2, accent, -1);
      break;
    }
    default: {
      // beast
      const torso = makeMesh(new THREE.CapsuleGeometry(0.5, 0.8, 8, 16), B, 0, 0.1, 0);
      torso.rotation.z = Math.PI / 2;
      body.add(torso);
      const head = makeMesh(new THREE.SphereGeometry(0.3, 20, 16), B, 0.8, 0.3, 0);
      body.add(head);
      const ears = f.ears || 2;
      for (let i = 0; i < ears; i++) {
        const ear = makeMesh(new THREE.ConeGeometry(0.07, 0.2, 8), A, 0.8, 0.55, i === 0 ? -0.12 : 0.12);
        body.add(ear);
      }
      const legs = f.legs || 4;
      for (let i = 0; i < legs; i++) {
        const lx = i % 2 === 0 ? -0.25 : 0.25;
        const lz = i < 2 ? -0.2 : 0.2;
        const leg = makeMesh(new THREE.CylinderGeometry(0.07, 0.06, 0.6, 8), A, lx, -0.5, lz);
        body.add(leg);
      }
      addTails(body, f.tail || 1, accent);
    }
  }

  body.position.y = 0.1;
  return body;
}

export function createStage(canvas, spec) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2e2a24);
  scene.fog = new THREE.Fog(0x2e2a24, 6, 16);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(3.2, 2.2, 4.2);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.4;
  controls.minDistance = 2.5;
  controls.maxDistance = 9;

  scene.add(new THREE.AmbientLight(0xfff2d8, 0.55));
  const dir = new THREE.DirectionalLight(0xffe6b8, 1.1);
  dir.position.set(4, 6, 3);
  scene.add(dir);
  const fill = new THREE.PointLight(0xa8352a, 0.6, 12);
  fill.position.set(-3, 1.5, -2);
  scene.add(fill);

  const ground = makeMesh(
    new THREE.CylinderGeometry(2.4, 2.6, 0.12, 48),
    mat(0x4a3f2e, 0.9),
    0, -1.1, 0
  );
  scene.add(ground);

  const creature = buildCreature(spec);
  scene.add(creature);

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

  let raf;
  function loop() {
    raf = requestAnimationFrame(loop);
    controls.update();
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
