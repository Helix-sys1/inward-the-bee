import * as THREE from 'three';
import { renderPhilosophySlides } from './philosophySlides.js';
import './philosophy.css';

const root = document.querySelector('#philosophy-experience');
const stage = document.querySelector('#philosophy-stage');

function initPhilosophy() {
  if (!root || !stage) return;

  const slides = renderPhilosophySlides(document.querySelector('#philosophy-slides'));

  /* ---------------------------------------------------------------- renderer */
  const scene = new THREE.Scene();
  const SKY = 0xe9dcc2;
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 14, 46);

  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 140);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  stage.appendChild(renderer.domElement);

  /* ---------------------------------------------------------------- textures */
  /* Everything is drawn here, in code: no image files, nothing to license. */
  function stoneTexture(base, joint) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    // Grain: fine speckle, warmer and cooler, kept low so it reads as stone.
    for (let i = 0; i < 5000; i += 1) {
      const alpha = Math.random() * 0.07;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(255, 248, 234, ${alpha})` : `rgba(64, 52, 40, ${alpha})`;
      const s = Math.random() * 2 + 1;
      ctx.fillRect(Math.random() * size, Math.random() * size, s, s);
    }
    // Bed joints: a course of blocks, so the wall reads as built, not painted.
    if (joint) {
      ctx.strokeStyle = joint;
      ctx.lineWidth = 1.4;
      const rows = 4;
      for (let r = 1; r < rows; r += 1) {
        const y = (size / rows) * r;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
      for (let r = 0; r < rows; r += 1) {
        const y0 = (size / rows) * r;
        const offset = r % 2 === 0 ? 0 : size / 4;
        for (let c = 0; c < 2; c += 1) {
          const x = offset + (size / 2) * c;
          ctx.beginPath();
          ctx.moveTo(x, y0);
          ctx.lineTo(x, y0 + size / rows);
          ctx.stroke();
        }
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  function lightTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255, 244, 220, 0.95)');
    gradient.addColorStop(0.5, 'rgba(255, 226, 178, 0.35)');
    gradient.addColorStop(1, 'rgba(255, 220, 170, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  const floorMap = stoneTexture('#c9b89c', 'rgba(72, 58, 44, 0.22)');
  floorMap.repeat.set(6, 14);
  const wallMap = stoneTexture('#d3c4ab', 'rgba(78, 62, 46, 0.26)');
  wallMap.repeat.set(2, 3);
  const columnMap = stoneTexture('#d8c9b0', 'rgba(80, 64, 48, 0.18)');
  columnMap.repeat.set(1, 2);

  /* --------------------------------------------------------------- materials */
  const stoneFloor = new THREE.MeshStandardMaterial({ map: floorMap, color: 0xffffff, roughness: 0.95, metalness: 0 });
  const stoneWall = new THREE.MeshStandardMaterial({ map: wallMap, color: 0xffffff, roughness: 0.9, metalness: 0 });
  const stoneColumn = new THREE.MeshStandardMaterial({ map: columnMap, color: 0xffffff, roughness: 0.88, metalness: 0 });
  const stoneTrim = new THREE.MeshStandardMaterial({ color: 0xbfae93, roughness: 0.85, metalness: 0 });
  const stoneCeiling = new THREE.MeshStandardMaterial({ color: 0x9c8d76, roughness: 0.95, metalness: 0 });

  /* ------------------------------------------------------------------ temple */
  const temple = new THREE.Group();
  scene.add(temple);

  const box = (w, h, d, material, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    temple.add(mesh);
    return mesh;
  };

  const AISLE = 2.75; // column line, either side
  const COLUMN_H = 5.2;
  const Z_FRONT = 20;
  const Z_BACK = -8;
  const COLUMN_Z = [17, 13, 9, 5, 1];

  // Floor, from the entrance to the far wall.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, Z_FRONT - Z_BACK + 4), stoneFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, (Z_FRONT + Z_BACK) / 2);
  temple.add(floor);

  // Ceiling: the roof over the walk, in shadow.
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(13, Z_FRONT - Z_BACK + 4), stoneCeiling);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, COLUMN_H + 0.75, (Z_FRONT + Z_BACK) / 2);
  temple.add(ceiling);

  // Columns: base, shaft, capital.
  for (const z of COLUMN_Z) {
    for (const side of [-1, 1]) {
      const x = side * AISLE;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, COLUMN_H, 16, 1), stoneColumn);
      shaft.position.set(x, COLUMN_H / 2, z);
      temple.add(shaft);
      box(0.95, 0.22, 0.95, stoneTrim, x, 0.11, z); // base
      box(0.9, 0.26, 0.9, stoneTrim, x, COLUMN_H - 0.13, z); // capital
    }
  }

  // Architrave over each colonnade, and a cross beam at every column pair.
  for (const side of [-1, 1]) {
    box(0.62, 0.5, Z_FRONT - 1 - (Z_BACK + 1), stoneTrim, side * AISLE, COLUMN_H + 0.25, (Z_FRONT - 1 + Z_BACK + 1) / 2);
  }
  for (const z of COLUMN_Z) {
    box(AISLE * 2 + 1.2, 0.34, 0.42, stoneCeiling, 0, COLUMN_H + 0.18, z);
  }

  // Left wall: solid, in shade.
  box(0.5, COLUMN_H + 0.75, Z_FRONT - Z_BACK, stoneWall, -4.9, (COLUMN_H + 0.75) / 2, (Z_FRONT + Z_BACK) / 2);
  box(1.1, 0.3, Z_FRONT - Z_BACK, stoneTrim, -4.75, 0.15, (Z_FRONT + Z_BACK) / 2);

  // Right wall: panels with tall openings, so daylight comes in bands.
  for (let z = Z_BACK + 1.1; z < Z_FRONT; z += 3.1) {
    box(0.5, COLUMN_H + 0.75, 2.0, stoneWall, 4.9, (COLUMN_H + 0.75) / 2, z);
  }
  box(1.1, 0.3, Z_FRONT - Z_BACK, stoneTrim, 4.75, 0.15, (Z_FRONT + Z_BACK) / 2);

  // Outside, beyond the openings: warm daylight, not a blue sky.
  const outside = new THREE.Mesh(
    new THREE.PlaneGeometry(Z_FRONT - Z_BACK + 10, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff2d8, fog: false }),
  );
  outside.rotation.y = -Math.PI / 2;
  outside.position.set(9, 6, (Z_FRONT + Z_BACK) / 2);
  temple.add(outside);

  // Far wall with a doorway: the lit end of the walk.
  box(6.2, COLUMN_H + 0.75, 0.6, stoneWall, -4.6, (COLUMN_H + 0.75) / 2, Z_BACK);
  box(6.2, COLUMN_H + 0.75, 0.6, stoneWall, 4.6, (COLUMN_H + 0.75) / 2, Z_BACK);
  box(3.2, COLUMN_H + 0.75 - 3.6, 0.6, stoneWall, 0, 3.6 + (COLUMN_H + 0.75 - 3.6) / 2, Z_BACK);
  const doorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 3.6),
    new THREE.MeshBasicMaterial({ color: 0xfff8ea, fog: false }),
  );
  doorGlow.position.set(0, 1.8, Z_BACK - 0.4);
  temple.add(doorGlow);

  // Pools of daylight on the floor, under the openings.
  const poolTexture = lightTexture();
  for (let z = Z_BACK + 2.6; z < Z_FRONT; z += 3.1) {
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 4.2),
      new THREE.MeshBasicMaterial({
        map: poolTexture,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.5,
      }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(2.2, 0.012, z);
    temple.add(pool);
  }

  /* -------------------------------------------------------------------- air */
  const DUST = 420;
  const dustPositions = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i += 1) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 9;
    dustPositions[i * 3 + 1] = Math.random() * 5;
    dustPositions[i * 3 + 2] = Z_BACK + Math.random() * (Z_FRONT - Z_BACK);
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
    color: 0xfff0d6,
    size: 0.035,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  }));
  scene.add(dust);

  /* ------------------------------------------------------------------ lights */
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x6d5c46, 1.15));

  const sun = new THREE.DirectionalLight(0xffe9c6, 2.1);
  sun.position.set(14, 11, 6);
  sun.target.position.set(-1, 1, 4);
  scene.add(sun, sun.target);

  const fill = new THREE.DirectionalLight(0xd8c9ae, 0.45);
  fill.position.set(-8, 6, -6);
  scene.add(fill);

  const endLight = new THREE.PointLight(0xffe6bd, 12, 18, 2);
  endLight.position.set(0, 2.6, Z_BACK + 1.4);
  scene.add(endLight);

  /* ------------------------------------------------------------------ camera */
  /* One stop per slide: at the entrance, between the columns, deep inside at
     the lit doorway. */
  const CAMERA_PATH = [
    [0.55, 1.68, 18.6],
    [0.35, 1.68, 10.5],
    [0.15, 1.7, 3.2],
  ];
  const LOOK_PATH = [
    [0.1, 2.3, 6],
    [0.05, 2.2, -3],
    [0, 2.1, Z_BACK],
  ];
  const positionCurve = new THREE.CatmullRomCurve3(CAMERA_PATH.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.4);
  const lookCurve = new THREE.CatmullRomCurve3(LOOK_PATH.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.4);

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let motion = motionQuery.matches ? 0.3 : 1;
  motionQuery.addEventListener?.('change', (event) => {
    motion = event.matches ? 0.3 : 1;
  });

  const look = new THREE.Vector3();
  let progress = 0;
  let narrow = false;

  function chapterProgress() {
    const span = root.offsetHeight - window.innerHeight;
    if (span <= 0) return 0;
    return Math.min(1, Math.max(0, -root.getBoundingClientRect().top / span));
  }

  function updateCamera(time) {
    camera.position.copy(positionCurve.getPoint(progress));
    look.copy(lookCurve.getPoint(progress));
    // A slow breath of the hand rather than a locked tripod.
    if (motion > 0.5) {
      camera.position.x += Math.sin(time * 0.3) * 0.03;
      camera.position.y += Math.sin(time * 0.42 + 0.7) * 0.02;
    }
    camera.lookAt(look);
  }

  function resize() {
    const width = stage.clientWidth || window.innerWidth;
    const height = stage.clientHeight || window.innerHeight;
    camera.aspect = width / height;
    narrow = camera.aspect < 0.9;
    camera.fov = narrow ? 64 : 52;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  /* -------------------------------------------------------------------- loop */
  const clock = new THREE.Clock();
  let frame = 0;
  let isActive = false;

  function render() {
    if (!isActive) return;
    frame = requestAnimationFrame(render);
    const delta = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;

    progress = chapterProgress();
    updateCamera(time);

    dust.rotation.y += delta * 0.01 * motion;
    dust.position.y = Math.sin(time * 0.2) * 0.05 * motion;

    renderer.render(scene, camera);
  }

  function setActive(active) {
    document.body.classList.toggle('is-philosophy-active', active);
    if (active && !isActive) {
      isActive = true;
      clock.getDelta();
      render();
    } else if (!active && isActive) {
      isActive = false;
      cancelAnimationFrame(frame);
    }
  }

  /** One pass of the scroll-dependent state, also used on load and on resize. */
  function sync() {
    const rect = root.getBoundingClientRect();
    setActive(rect.top < window.innerHeight * 0.75 && rect.bottom > window.innerHeight * 0.25);
  }

  let scrollTick = false;
  window.addEventListener('scroll', () => {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => {
      sync();
      scrollTick = false;
    });
  }, { passive: true });

  window.addEventListener('resize', () => {
    resize();
    sync();
  });

  document.querySelector('#back-to-start')?.addEventListener('click', (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  resize();
  sync();
  // main.js sets the scroll track's height after this module runs, so the
  // layout at the first frame is not the final one: check again once it is.
  requestAnimationFrame(() => sync());
  window.addEventListener('load', sync, { once: true });
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(frame);
    renderer.dispose();
  }, { once: true });
}

try {
  initPhilosophy();
} catch (error) {
  // The journey, the Bee and the medical chapter above must survive anything
  // that goes wrong in this one.
  console.error('[philosophy] chapter failed to start', error);
}
