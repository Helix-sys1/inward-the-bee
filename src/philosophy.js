import * as THREE from 'three';
import { renderPhilosophySlides } from './philosophySlides.js';
import './philosophy.css';

const root = document.querySelector('#philosophy-experience');
const stage = document.querySelector('#philosophy-stage');

function initPhilosophy() {
  if (!root || !stage) return;

  renderPhilosophySlides(document.querySelector('#philosophy-slides'));

  const BG = 0x05060a;

  /* ------------------------------------------------------------------ scene */
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 13, 38);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 120);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(BG, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  stage.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 1));

  /** Soft radial sprite, used for the core glow and the floor pool. */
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

  /* The figure: a standing human silhouette, sampled as a point cloud out of a
     handful of capsules. Nothing is loaded from a file, so the chapter has no
     asset of its own beyond the code. */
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
      // A random point inside the capsule's radius, thinned towards the skin.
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
    const material = new THREE.PointsMaterial({
      size: 0.019,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    return new THREE.Points(geometry, material);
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
    opacity: 0.55,
  }));
  core.position.copy(CORE).multiplyScalar(FIGURE_SCALE);
  core.scale.setScalar(1.7 * FIGURE_SCALE);
  scene.add(core);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70),
    new THREE.MeshBasicMaterial({
      map: glowTexture('rgba(120, 158, 255, 0.5)', 'rgba(60, 84, 150, 0.16)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.005;
  scene.add(floor);

  /* Thresholds: rectangular frames the camera passes through on its way in.
     They shrink as they come closer, so the space reads as depth, not a room. */
  const thresholds = [];
  const FRAMES = 7;
  for (let i = 0; i < FRAMES; i += 1) {
    const t = i / (FRAMES - 1);
    const width = 6.2 - 3.6 * t;
    const height = 4.6 - 2.3 * t;
    const z = 13.5 - 9 * t;
    const corners = [
      -width / 2, 0, 0, width / 2, 0, 0,
      width / 2, 0, 0, width / 2, height, 0,
      width / 2, height, 0, -width / 2, height, 0,
      -width / 2, height, 0, -width / 2, 0, 0,
    ];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
    const frame = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
      color: 0x8fadff,
      transparent: true,
      opacity: 0.34 - 0.24 * t,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    frame.position.z = z;
    frame.userData.baseOpacity = frame.material.opacity;
    scene.add(frame);
    thresholds.push(frame);
  }

  /* Three rings around the figure: the person held inside something wider. */
  const rings = [];
  for (let i = 0; i < 3; i += 1) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry((0.8 + i * 0.25) * FIGURE_SCALE, 0.005 * FIGURE_SCALE, 6, 160),
      new THREE.MeshBasicMaterial({
        color: i === 1 ? 0xffd7a6 : 0x8fadff,
        transparent: true,
        opacity: 0.26 - i * 0.05,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    ring.position.y = 0.95 * FIGURE_SCALE;
    ring.rotation.x = Math.PI / 2 + (i - 1) * 0.22;
    ring.rotation.z = i * 0.5;
    scene.add(ring);
    rings.push(ring);
  }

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
  /* One keyframe per slide. The scroll picks the segment; the position and the
     look-at point are both interpolated along a smooth curve, so the camera
     keeps moving between slides instead of jumping. */
  const CAMERA_PATH = [
    [0, 1.6, 16.2],
    [0, 1.5, 11.4],
    [0, 1.4, 7.6],
    [0, 1.32, 5.0],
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
    // Catmull-Rom needs n-1 segments, and the curve is parameterised 0..1
    // across all of them, so progress maps straight onto it.
    camera.position.copy(positionCurve.getPoint(progress));
    if (narrow) {
      // A phone screen is tall and thin: step back so the figure still fits.
      camera.position.z += 2.6;
    }
    // Look left of the person, so the figure lands in the right of the frame
    // and the left column stays clear for the text. On a phone the figure sits
    // behind the copy instead, with a wash under it.
    look.set(narrow ? 0 : -0.13 * camera.position.z, narrow ? 1.35 : 1.5, 0);
    // A little life while the reader stops to read.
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

    figure.rotation.y = Math.sin(time * 0.12) * 0.12 * motion;
    const breath = 1 + Math.sin(time * 0.9) * 0.012 * motion;
    figure.scale.set(
      FIGURE_SCALE * breath,
      FIGURE_SCALE * (1 + Math.sin(time * 0.9 + 0.4) * 0.01 * motion),
      FIGURE_SCALE * breath,
    );
    core.material.opacity = 0.45 + Math.sin(time * 0.8) * 0.1 * motion;

    // A threshold the camera has reached fades out, so no line ever cuts
    // across the frame while the reader is reading.
    for (const threshold of thresholds) {
      const ahead = camera.position.z - threshold.position.z;
      threshold.material.opacity = threshold.userData.baseOpacity * Math.min(1, Math.max(0, ahead / 1.2));
    }
    for (let i = 0; i < rings.length; i += 1) {
      rings[i].rotation.z += delta * (0.05 + i * 0.02) * motion;
    }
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
