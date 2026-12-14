import * as THREE from 'three';
import { renderPhilosophySlides } from './philosophySlides.js';
import './philosophy.css';

const root = document.querySelector('#philosophy-experience');
const stage = document.querySelector('#philosophy-stage');

const smoothstep = (edge0, edge1, x) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

function initPhilosophy() {
  if (!root || !stage) return;

  const slides = renderPhilosophySlides(document.querySelector('#philosophy-slides'));

  const BG = 0x05060a;

  /* ------------------------------------------------------------------ scene */
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 13, 40);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 120);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(BG, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  stage.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 1));

  /** Soft radial sprite, used for the core, the halo and the orbit nodes. */
  function glowTexture(inner, mid) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, inner);
    gradient.addColorStop(0.45, mid);
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  /* The person: a standing human silhouette sampled as a point cloud out of a
     handful of capsules. Nothing is loaded from a file. */
  const BODY_PARTS = [
    { a: [0, 1.52, 0.02], b: [0, 1.52, 0.02], r: 0.135 }, // head
    { a: [0, 1.36, 0], b: [0, 1.38, 0], r: 0.05 }, // neck
    { a: [0, 1.28, 0], b: [0, 0.86, 0], r: 0.19 }, // chest to waist
    { a: [0, 0.86, 0], b: [0, 0.66, 0], r: 0.165 }, // hips
    { a: [0.19, 1.24, 0], b: [0.33, 0.88, 0.02], r: 0.062 }, // upper arms
    { a: [0.33, 0.88, 0.02], b: [0.39, 0.58, 0.06], r: 0.052 },
    { a: [-0.19, 1.24, 0], b: [-0.33, 0.88, 0.02], r: 0.062 },
    { a: [-0.33, 0.88, 0.02], b: [-0.39, 0.58, 0.06], r: 0.052 },
    { a: [0.095, 0.66, 0], b: [0.115, 0.07, 0], r: 0.088 }, // legs
    { a: [-0.095, 0.66, 0], b: [-0.115, 0.07, 0], r: 0.088 },
  ];
  const CORE = new THREE.Vector3(0, 1.02, 0);
  const WARM = new THREE.Color(0xffd7a6);
  const COOL = new THREE.Color(0x9cc2ff);

  function buildFigure(count) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const point = new THREE.Vector3();
    const colour = new THREE.Color();
    for (let i = 0; i < count; i += 1) {
      const part = BODY_PARTS[(Math.random() * BODY_PARTS.length) | 0];
      const t = Math.random();
      point.set(
        part.a[0] + (part.b[0] - part.a[0]) * t,
        part.a[1] + (part.b[1] - part.a[1]) * t,
        part.a[2] + (part.b[2] - part.a[2]) * t,
      );
      let dx = 0;
      let dy = 0;
      let dz = 0;
      do {
        dx = Math.random() * 2 - 1;
        dy = Math.random() * 2 - 1;
        dz = Math.random() * 2 - 1;
      } while (dx * dx + dy * dy + dz * dz > 1);
      const shell = 0.55 + 0.45 * Math.cbrt(Math.random());
      positions[i * 3] = point.x + dx * part.r * shell;
      positions[i * 3 + 1] = point.y + dy * part.r * shell;
      positions[i * 3 + 2] = point.z + dz * part.r * shell;

      const closeness = 1 - Math.min(1, point.distanceTo(CORE) / 1.1);
      colour.copy(COOL).lerp(WARM, closeness * closeness);
      colors[i * 3] = colour.r;
      colors[i * 3 + 1] = colour.g;
      colors[i * 3 + 2] = colour.b;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return new THREE.Points(geometry, new THREE.PointsMaterial({
      size: 0.019,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    }));
  }

  const FIGURE_SCALE = 1.8;
  const figure = buildFigure(9000);
  figure.scale.setScalar(FIGURE_SCALE);
  scene.add(figure);

  const core = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture('rgba(255, 226, 180, 0.85)', 'rgba(255, 186, 120, 0.22)'),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.5,
  }));
  core.position.copy(CORE).multiplyScalar(FIGURE_SCALE);
  core.scale.setScalar(1.7 * FIGURE_SCALE);
  scene.add(core);

  /* The case: graph paper behind the person and a clinical grid under its
     feet. The person rises out of this and leaves it behind. */
  const latticePoints = [];
  const line = (x1, y1, z1, x2, y2, z2) => latticePoints.push(x1, y1, z1, x2, y2, z2);
  const WALL_Z = -3.4;
  for (let x = -7; x <= 7.001; x += 1) line(x, 0, WALL_Z, x, 5.2, WALL_Z);
  for (let y = 0; y <= 5.201; y += 0.5) line(-7, y, WALL_Z, 7, y, WALL_Z);
  for (let x = -10; x <= 10.001; x += 2) line(x, 0, -9, x, 0, 9);
  for (let z = -9; z <= 9.001; z += 2) line(-10, 0, z, 10, 0, z);
  const latticeGeometry = new THREE.BufferGeometry();
  latticeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(latticePoints, 3));
  const lattice = new THREE.LineSegments(latticeGeometry, new THREE.LineBasicMaterial({
    color: 0x6f8cc9,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  scene.add(lattice);

  /* Warm light gathering on the person: dignity, as light rather than framing. */
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture('rgba(255, 214, 160, 0.9)', 'rgba(255, 176, 104, 0.25)'),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.2,
  }));
  halo.position.copy(CORE).multiplyScalar(FIGURE_SCALE);
  halo.scale.setScalar(2 * FIGURE_SCALE);
  scene.add(halo);

  /* The whole person: five dimensions as five distinct layers and orbits
     around the figure, each one its own ring and its own travelling light. */
  const DIMENSIONS = [
    { radius: 1.25, y: 0.55, tilt: 0, color: 0x8fb3ff, speed: 0.16 },
    { radius: 1.5, y: 1.2, tilt: 0, color: 0x9cc2ff, speed: -0.13 },
    { radius: 1.75, y: 1.85, tilt: 0, color: 0xb9c9ea, speed: 0.1 },
    { radius: 2.0, y: 1.45, tilt: 1.15, color: 0xffd7a6, speed: -0.09 },
    { radius: 2.2, y: 1.45, tilt: -1.0, color: 0xe8eefb, speed: 0.07 },
  ];
  const nodeTexture = glowTexture('rgba(255, 255, 255, 0.95)', 'rgba(200, 220, 255, 0.25)');
  const orbits = DIMENSIONS.map((dimension) => {
    const group = new THREE.Group();
    group.position.y = dimension.y;
    group.rotation.z = dimension.tilt;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(dimension.radius, 0.011, 6, 200),
      new THREE.MeshBasicMaterial({
        color: dimension.color,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    const node = new THREE.Sprite(new THREE.SpriteMaterial({
      map: nodeTexture,
      color: dimension.color,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    node.position.set(dimension.radius, 0, 0);
    node.scale.setScalar(0.42);
    group.add(node);

    scene.add(group);
    return { group, ring, node, speed: dimension.speed };
  });

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70),
    new THREE.MeshBasicMaterial({
      map: glowTexture('rgba(120, 158, 255, 0.42)', 'rgba(60, 84, 150, 0.14)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.005;
  scene.add(floor);

  /* Dust: the only thing that keeps the empty space alive. */
  const DUST = 900;
  const dustPositions = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i += 1) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 26;
    dustPositions[i * 3 + 1] = Math.random() * 9;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 30;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
    color: 0xbfd4ff,
    size: 0.026,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  }));
  scene.add(dust);

  /* ----------------------------------------------------------------- camera */
  /* One keyframe per slide: the camera comes in as the argument moves from
     the case, through dignity, to the whole person. */
  const CAMERA_PATH = [
    [0, 1.75, 17],
    [0, 1.6, 13],
    [0, 1.5, 10.5],
  ];
  const positionCurve = new THREE.CatmullRomCurve3(CAMERA_PATH.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5);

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
    if (narrow) {
      // A phone screen is tall and thin: step back so the figure still fits.
      camera.position.z += 2.6;
    }
    // Look left of the person, so the figure lands in the right of the frame
    // and the left column stays clear for the text. On a phone the figure sits
    // behind the copy instead, with a wash under it.
    look.set(narrow ? 0 : -0.13 * camera.position.z, narrow ? 1.35 : 1.5, 0);
    if (motion > 0.5) {
      camera.position.x += Math.sin(time * 0.32) * 0.09;
      camera.position.y += Math.sin(time * 0.47 + 1.1) * 0.05;
    }
    camera.lookAt(look);
  }

  function resize() {
    const width = stage.clientWidth || window.innerWidth;
    const height = stage.clientHeight || window.innerHeight;
    camera.aspect = width / height;
    narrow = camera.aspect < 0.9;
    camera.fov = narrow ? 58 : 45;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  /* ------------------------------------------------------------------ loop */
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

    // Position within the argument: 0 on the first slide, slides.length-1 on
    // the last. Each element of the scene belongs to one step of it.
    const step = progress * Math.max(1, slides.length - 1);
    // A phone screen is small and the copy sits over the scene, so the scene
    // is pushed a little brighter there to stay readable through the wash.
    const boost = narrow ? 1.45 : 1;

    // The person rises out of the case and leaves the grid behind.
    const rise = 1 - smoothstep(0.05, 0.8, step);
    figure.position.y = -1.5 * rise;
    core.position.y = CORE.y * FIGURE_SCALE - 1.5 * rise;
    halo.position.y = core.position.y;
    lattice.material.opacity = (0.05 + 0.5 * (1 - smoothstep(0.25, 1.1, step))) * boost;

    // Warm light gathers on the person as the framing recedes.
    const dignity = smoothstep(0.95, 1.7, step);
    halo.material.opacity = (0.16 + 0.62 * dignity) * boost;
    halo.scale.setScalar(FIGURE_SCALE * (1.7 + 1.1 * dignity));
    core.material.opacity = 0.4 + 0.28 * dignity + Math.sin(time * 0.8) * 0.06 * motion;

    // The five dimensions arrive as layers and orbits around the figure.
    const whole = smoothstep(1.7, 2.15, step);
    for (let i = 0; i < orbits.length; i += 1) {
      const orbit = orbits[i];
      orbit.group.rotation.y += delta * orbit.speed * motion * (0.35 + whole);
      orbit.group.scale.setScalar(0.9 + 0.1 * whole);
      orbit.ring.material.opacity = whole * (0.55 - i * 0.04) * boost;
      orbit.node.material.opacity = whole * 0.85 * boost;
      orbit.node.scale.setScalar(0.42 * (0.6 + 0.4 * whole));
    }

    figure.rotation.y = Math.sin(time * 0.12) * 0.12 * motion;
    const breath = 1 + Math.sin(time * 0.9) * 0.012 * motion;
    figure.scale.set(
      FIGURE_SCALE * breath,
      FIGURE_SCALE * (1 + Math.sin(time * 0.9 + 0.4) * 0.01 * motion),
      FIGURE_SCALE * breath,
    );

    dust.rotation.y += delta * 0.012 * motion;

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
  // The journey and the Bee chapter above must survive anything that goes
  // wrong in this one.
  console.error('[philosophy] chapter failed to start', error);
}
