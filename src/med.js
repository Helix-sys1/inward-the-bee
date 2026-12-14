import * as THREE from 'three';
import { MED_SLIDES } from './content/med-slides.js';
import { renderMedSlides } from './medSlides.js';
import './med.css';

const root = document.querySelector('#med-experience');
const stage = document.querySelector('#med-stage');

/* The Medicine chapter: one continuous scene of a joint, running the disease
   from the first beat to the last while the scroll moves the camera inside it.
   Every object is generated in code - no model, no image, no video - so the
   chapter borrows nothing from the reference clip and carries its own assets. */

const BG = 0x0a0406;
const BG_INFLAMED = 0x160608;

const smoothstep = (edge0, edge1, x) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

/* ------------------------------------------------------------------ textures */

/** Soft round sprite: a bright core falling off to nothing. */
function glowTexture(core = 'rgba(255,255,255,0.95)', mid = 'rgba(255,255,255,0.28)') {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, core);
  gradient.addColorStop(0.35, mid);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A cell: soft body, brighter nucleus. */
function cellTexture(body = 'rgba(186,202,255,0.55)', nucleus = 'rgba(236,244,255,0.95)') {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const outer = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  outer.addColorStop(0, body);
  outer.addColorStop(0.72, body);
  outer.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(64, 64, 62, 0, Math.PI * 2);
  ctx.fill();
  const inner = ctx.createRadialGradient(60, 58, 2, 64, 64, 26);
  inner.addColorStop(0, nucleus);
  inner.addColorStop(1, 'rgba(120,150,255,0.1)');
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.arc(64, 64, 26, 0, Math.PI * 2);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** An antibody: the Y, drawn as three tapered arms. */
function antibodyTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.translate(64, 64);
  ctx.strokeStyle = 'rgba(190,240,255,0.95)';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(140,220,255,0.9)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.lineTo(0, -2);
  ctx.moveTo(0, -2);
  ctx.lineTo(-26, -32);
  ctx.moveTo(0, -2);
  ctx.lineTo(26, -32);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Bone: mottled ivory, drawn once into a canvas and used as the map. */
function boneTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e3d4bd';
  ctx.fillRect(0, 0, size, size);
  // Coarse blotches, then finer pores: enough to read as mineral, not marble.
  for (let i = 0; i < 220; i += 1) {
    const r = 6 + Math.random() * 46;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    const tone = Math.random() > 0.5 ? '150,128,104' : '245,236,220';
    g.addColorStop(0, `rgba(${tone},${0.05 + Math.random() * 0.12})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.translate(Math.random() * size, Math.random() * size);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 2600; i += 1) {
    ctx.fillStyle = `rgba(120,98,78,${0.03 + Math.random() * 0.09})`;
    ctx.beginPath();
    ctx.arc(Math.random() * size, Math.random() * size, 0.6 + Math.random() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

/* ------------------------------------------------------------------- shaders */

/* Value noise in world space, so a surface can be eaten away without a texture
   and without the seam a UV would leave on a sphere. */
const NOISE_GLSL = /* glsl */ `
float hash31(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float vnoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31(i + vec3(0.0, 0.0, 0.0)), hash31(i + vec3(1.0, 0.0, 0.0)), f.x),
        mix(hash31(i + vec3(0.0, 1.0, 0.0)), hash31(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(hash31(i + vec3(0.0, 0.0, 1.0)), hash31(i + vec3(1.0, 0.0, 1.0)), f.x),
        mix(hash31(i + vec3(0.0, 1.0, 1.0)), hash31(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
    f.z);
}
float fbm3(vec3 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 4; i++) {
    s += a * vnoise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return s;
}
`;

/**
 * Gives a standard material a surface that dissolves: fragments where the noise
 * falls under uErosion are discarded, and the rim of every hole glows warm, so
 * the loss reads as inflammation eating the tissue rather than as holes.
 */
function makeErodible(material, uniforms, options = {}) {
  const { scale = 2.4, rim = [1.0, 0.42, 0.26], rimPower = 1.0, rimWidth = 0.07, centreWear = false } = options;
  // A loaded joint wears at the middle of the surface first, so the loss is
  // weighted towards the centre of the cap rather than spread evenly.
  const pitLine = centreWear
    ? `  float radial = length(vWPos.xz);
  float bias = mix(1.4, 0.3, clamp(radial / 1.9, 0.0, 1.0));
  float pit = uErosion * bias;`
    : '  float pit = uErosion;';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uErosion = uniforms.uErosion;
    shader.vertexShader = `varying vec3 vWPos;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vWPos = (modelMatrix * vec4(position, 1.0)).xyz;',
    );
    shader.fragmentShader = `varying vec3 vWPos;\nuniform float uErosion;\nfloat gRim = 0.0;\n${NOISE_GLSL}\n${shader.fragmentShader}`
      .replace(
        'void main() {',
        `void main() {
  float n = fbm3(vWPos * ${scale.toFixed(2)});
${pitLine}
  if (n < pit) discard;
  gRim = (1.0 - smoothstep(pit, pit + ${rimWidth.toFixed(3)}, n)) * step(0.002, uErosion);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
  totalEmissiveRadiance += vec3(${rim[0].toFixed(2)}, ${rim[1].toFixed(2)}, ${rim[2].toFixed(2)}) * gRim * ${rimPower.toFixed(2)};
  float sheen = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
  totalEmissiveRadiance += vec3(0.30, 0.46, 0.60) * sheen * 0.6;
  diffuseColor.rgb *= 0.88 + 0.24 * fbm3(vWPos * 16.0);`,
      );
    material.userData.shader = shader;
  };
  material.needsUpdate = true;
  return material;
}

/** One lumpy organic mass: a sphere pushed around by noise, built once. */
function lumpyGeometry(radius, detail = 4, amount = 0.28, seed = 0) {
  const geometry = new THREE.IcosahedronGeometry(radius, detail);
  const position = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    v.fromBufferAttribute(position, i);
    const n =
      Math.sin(v.x * 3.1 + seed) * Math.cos(v.y * 2.7 - seed) * 0.5 +
      Math.sin(v.z * 4.3 + seed * 2) * 0.3 +
      Math.cos(v.x * 7.1 - v.z * 5.3 + seed) * 0.2;
    v.multiplyScalar(1 + n * amount);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/* ------------------------------------------------------------------- chapter */

function createChapter(specs, sections) {
  const stopCount = specs.length;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 18, 52);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 200);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(BG, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  stage.appendChild(renderer.domElement);

  /* Light: a warm key from above the joint, a cool fill inside the cavity so
     the fluid reads as a space rather than a void, and a red rim behind. */
  scene.add(new THREE.AmbientLight(0xfff0e6, 0.55));
  const key = new THREE.DirectionalLight(0xfff3e2, 1.35);
  key.position.set(2.4, 7, 5);
  scene.add(key);
  const cavity = new THREE.PointLight(0x9fc4ff, 1.15, 16, 2);
  cavity.position.set(0, -0.2, 1.2);
  scene.add(cavity);
  const rim = new THREE.DirectionalLight(0xff7a5a, 0.65);
  rim.position.set(-4, 1, -5);
  scene.add(rim);

  /* The bones. Two condyles facing each other across the cavity; each carries
     its own cartilage cap, so narrowing closes the gap with the cartilage. */
  const boneMap = boneTexture();
  const boneMaterial = new THREE.MeshStandardMaterial({
    map: boneMap,
    color: 0xe6d6bd,
    roughness: 0.82,
    metalness: 0.02,
  });

  const cartilageUniforms = { uErosion: { value: 0 } };
  const cartilageMaterial = makeErodible(
    new THREE.MeshStandardMaterial({
      color: 0xcfe6f2,
      roughness: 0.34,
      metalness: 0.04,
      emissive: 0x101c26,
      emissiveIntensity: 0.3,
    }),
    cartilageUniforms,
    { scale: 9.0, rim: [1.0, 0.55, 0.42], rimPower: 0.45, rimWidth: 0.03, centreWear: true },
  );

  const femur = new THREE.Group();
  const femurBone = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), boneMaterial);
  femurBone.scale.set(1.9, 0.85, 1.5);
  femur.add(femurBone);
  const femurCartilage = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 48, 0, Math.PI * 2, Math.PI * 0.76, Math.PI * 0.24),
    cartilageMaterial,
  );
  femurCartilage.scale.set(1.925, 0.875, 1.525);
  femur.add(femurCartilage);
  femur.position.y = 2.55;
  scene.add(femur);

  const tibia = new THREE.Group();
  const tibiaBone = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), boneMaterial);
  tibiaBone.scale.set(1.9, 0.72, 1.5);
  tibia.add(tibiaBone);
  const tibiaCartilage = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 48, 0, Math.PI * 2, 0, Math.PI * 0.24),
    cartilageMaterial,
  );
  tibiaCartilage.scale.set(1.925, 0.745, 1.525);
  tibia.add(tibiaCartilage);
  tibia.position.y = -2.95;
  scene.add(tibia);

  const FEMUR_Y = femur.position.y;
  const TIBIA_Y = tibia.position.y;

  /* The synovial membrane: the lining that wraps the cavity, and the first
     thing that flares. Its glow sprites are the heat of the inflammation. */
  /* The lining is the wall of the capsule, cut open towards the reader: a
     shell that wraps the back and both sides of the cavity and stops short of
     the front, so the camera looks into the joint rather than through a ring. */
  const membraneGeometry = new THREE.TorusGeometry(2.9, 0.16, 16, 200, Math.PI * 1.2);
  // Turn the arc's opening towards the reader, then lay the ring flat, so the
  // lining wraps the back and both sides of the joint and the camera looks in
  // through the gap instead of through a bar across the frame.
  membraneGeometry.rotateZ(Math.PI * 0.9);
  membraneGeometry.rotateX(Math.PI / 2);
  const membrane = new THREE.Mesh(
    membraneGeometry,
    new THREE.MeshStandardMaterial({
      color: 0x4a1a1b,
      roughness: 0.62,
      emissive: 0x3d0f0c,
      emissiveIntensity: 0.35,
      side: THREE.DoubleSide,
    }),
  );
  membrane.scale.set(1.02, 1, 0.94);
  membrane.position.y = -0.25;
  scene.add(membrane);

  const heatTexture = glowTexture('rgba(255,140,90,0.85)', 'rgba(255,70,40,0.22)');
  const heat = [];
  for (let i = 0; i < 14; i += 1) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: heatTexture,
      color: 0xff6a44,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    }));
    const angle = (i / 14) * Math.PI * 2;
    sprite.position.set(Math.cos(angle) * 3.15, -0.25 + Math.sin(i * 1.7) * 0.5, Math.sin(angle) * 2.9);
    sprite.scale.setScalar(1.0 + (i % 3) * 0.3);
    scene.add(sprite);
    heat.push(sprite);
  }

  /* The pannus: the thickened lining, growing into the cavity over the last
     beats. Four lumps around the rim, each built once and scaled up. */
  const pannusMaterial = new THREE.MeshStandardMaterial({
    color: 0x9c453a,
    roughness: 0.65,
    emissive: 0x3a0f0b,
    emissiveIntensity: 0.35,
  });
  const pannus = [];
  const PANNUS_SPEC = [
    { pos: [1.78, -0.35, 0.9], scale: 0.5, seed: 1.3 },
    { pos: [0.95, -0.15, -1.4], scale: 0.42, seed: 2.7 },
    { pos: [-1.72, -0.45, 0.6], scale: 0.46, seed: 4.1 },
    { pos: [0.2, 0.1, 1.55], scale: 0.38, seed: 5.9 },
    { pos: [1.35, 0.45, -1.0], scale: 0.32, seed: 7.2 },
  ];
  for (const spec of PANNUS_SPEC) {
    const mesh = new THREE.Mesh(lumpyGeometry(1, 6, 0.3, spec.seed), pannusMaterial);
    mesh.position.set(...spec.pos);
    mesh.userData.target = spec.scale;
    mesh.scale.setScalar(0.001);
    scene.add(mesh);
    pannus.push(mesh);
  }

  /* The cells of the immune response, drifting in the fluid. Each one keeps a
     slow orbit of its own so the cavity is never still. */
  const cellMap = cellTexture();
  const cells = [];
  const CELL_COUNT = 26;
  for (let i = 0; i < CELL_COUNT; i += 1) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: cellMap,
      color: i % 4 === 0 ? 0xc9b6ff : 0xa8bcff,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    }));
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.5 + Math.random() * 1.35;
    sprite.position.set(
      Math.cos(angle) * radius,
      -1.85 + Math.random() * 3.1,
      Math.sin(angle) * radius * 0.8,
    );
    const size = 0.24 + Math.random() * 0.2;
    sprite.scale.setScalar(size);
    sprite.userData = {
      base: sprite.position.clone(),
      size,
      phase: Math.random() * Math.PI * 2,
      speed: 0.14 + Math.random() * 0.22,
      drift: 0.1 + Math.random() * 0.18,
    };
    scene.add(sprite);
    cells.push(sprite);
  }

  /* Autoantibodies: the Y, small and many, thickening around the cells as the
     response matures. */
  const antibodyMap = antibodyTexture();
  const antibodies = [];
  const ANTIBODY_COUNT = 58;
  for (let i = 0; i < ANTIBODY_COUNT; i += 1) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: antibodyMap,
      color: 0xbfeaff,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    }));
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.3 + Math.random() * 1.5;
    sprite.position.set(
      Math.cos(angle) * radius,
      -1.9 + Math.random() * 3.2,
      Math.sin(angle) * radius * 0.85,
    );
    const size = 0.16 + Math.random() * 0.12;
    sprite.scale.setScalar(size);
    sprite.userData = {
      base: sprite.position.clone(),
      size,
      phase: Math.random() * Math.PI * 2,
      spin: 0.1 + Math.random() * 0.3,
    };
    scene.add(sprite);
    antibodies.push(sprite);
  }

  /* Cytokines: the burst that follows. Points, not sprites: there are many,
     they stream, and they wrap inside the cavity so the flow never empties. */
  const CYTOKINE_COUNT = 340;
  const cytokinePositions = new Float32Array(CYTOKINE_COUNT * 3);
  const cytokineVelocity = new Float32Array(CYTOKINE_COUNT * 3);
  for (let i = 0; i < CYTOKINE_COUNT; i += 1) {
    cytokinePositions[i * 3] = (Math.random() - 0.5) * 3.4;
    cytokinePositions[i * 3 + 1] = -1.9 + Math.random() * 3.2;
    cytokinePositions[i * 3 + 2] = (Math.random() - 0.5) * 2.6;
    cytokineVelocity[i * 3] = (Math.random() - 0.5) * 0.16;
    cytokineVelocity[i * 3 + 1] = (Math.random() - 0.5) * 0.12;
    cytokineVelocity[i * 3 + 2] = (Math.random() - 0.5) * 0.14;
  }
  const cytokineGeometry = new THREE.BufferGeometry();
  cytokineGeometry.setAttribute('position', new THREE.BufferAttribute(cytokinePositions, 3));
  const cytokineMaterial = new THREE.PointsMaterial({
    map: glowTexture('rgba(255,236,190,0.95)', 'rgba(255,190,90,0.35)'),
    color: 0xffd27a,
    size: 0.1,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const cytokines = new THREE.Points(cytokineGeometry, cytokineMaterial);
  scene.add(cytokines);

  /* MMPs: the enzymes that sit on the cartilage and eat it. */
  const mmpMap = glowTexture('rgba(190,255,235,0.95)', 'rgba(90,230,200,0.3)');
  const mmps = [];
  for (let i = 0; i < 46; i += 1) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: mmpMap,
      color: 0x7de3c1,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    }));
    // Two bands: the femoral and the tibial cartilage face.
    const upper = i % 2 === 0;
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * 1.5;
    sprite.position.set(
      Math.cos(angle) * radius,
      upper ? 1.62 + Math.random() * 0.2 : -2.15 - Math.random() * 0.2,
      Math.sin(angle) * radius * 0.85,
    );
    sprite.scale.setScalar(0.05 + Math.random() * 0.035);
    sprite.userData = { phase: Math.random() * Math.PI * 2, base: sprite.position.clone() };
    scene.add(sprite);
    mmps.push(sprite);
  }

  /* Osteoclasts at the bone surface, and the resorption pit they open. */
  const osteoclastMaterial = new THREE.MeshStandardMaterial({
    color: 0xe08a6e,
    roughness: 0.5,
    emissive: 0x5c1d12,
    emissiveIntensity: 0.6,
  });
  const osteoclasts = [];
  const OSTEOCLAST_SPEC = [
    { pos: [0.85, -2.18, 0.25], scale: 0.3, seed: 1.1 },
    { pos: [1.15, -2.32, -0.35], scale: 0.25, seed: 2.3 },
    { pos: [-0.95, -2.12, 0.4], scale: 0.27, seed: 3.7 },
    { pos: [-0.55, -2.28, -0.5], scale: 0.21, seed: 4.9 },
  ];
  for (const spec of OSTEOCLAST_SPEC) {
    const mesh = new THREE.Mesh(lumpyGeometry(1, 4, 0.32, spec.seed), osteoclastMaterial);
    mesh.position.set(...spec.pos);
    mesh.userData.target = spec.scale;
    mesh.scale.setScalar(0.001);
    scene.add(mesh);
    osteoclasts.push(mesh);
  }

  const crater = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({
      color: 0x2b0a08,
      roughness: 0.9,
      emissive: 0x400f08,
      emissiveIntensity: 0.5,
      side: THREE.DoubleSide,
    }),
  );
  crater.position.set(0.95, -2.24, -0.05);
  crater.scale.set(1, 0.55, 1);
  scene.add(crater);

  /* RANKL: the signal travelling from the lining to the osteoclasts. */
  const ranklMap = glowTexture('rgba(255,225,160,0.95)', 'rgba(255,170,80,0.3)');
  const rankl = [];
  for (let i = 0; i < 54; i += 1) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: ranklMap,
      color: 0xffcf87,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    }));
    const side = i % 2 === 0 ? 1 : -1;
    sprite.position.set(side * (0.5 + Math.random() * 0.9), -0.6 - Math.random() * 1.1, (Math.random() - 0.5) * 1.2);
    sprite.scale.setScalar(0.075 + Math.random() * 0.05);
    sprite.userData = {
      start: sprite.position.clone(),
      phase: Math.random() * Math.PI * 2,
      speed: 0.35 + Math.random() * 0.4,
    };
    scene.add(sprite);
    rankl.push(sprite);
  }

  /* Synovial fluid: a few wide, faint puffs so the cavity has depth. */
  const fluidMap = glowTexture('rgba(190,210,255,0.5)', 'rgba(120,150,230,0.14)');
  for (let i = 0; i < 7; i += 1) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: fluidMap,
      color: 0x9db4e8,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.1,
    }));
    sprite.position.set((Math.random() - 0.5) * 2.4, -1.6 + Math.random() * 2.8, (Math.random() - 0.5) * 1.6);
    sprite.scale.setScalar(3.4 + Math.random() * 2.2);
    scene.add(sprite);
  }

  /* Dust: the smallest particles, the only thing that moves with no cause. */
  const DUST = 700;
  const dustPositions = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i += 1) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 7;
    dustPositions[i * 3 + 1] = -2.6 + Math.random() * 6.2;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 5;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
    color: 0xffd9c4,
    size: 0.02,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  }));
  scene.add(dust);


  /* ------------------------------------------------------------- on-screen labels
     The terms sit next to the thing they name, as in the reference. Each one
     belongs to a beat, appears with it and fades as the next one arrives, so
     the frame never carries more than one beat's worth of labels. */
  const LABELS = [
    { text: 'Anti-CCP', beat: 1, anchor: () => antibodies[2].position },
    { text: 'Synovial inflammation', beat: 2, anchor: () => new THREE.Vector3(2.05, -0.15, 0.9) },
    { text: 'ACPA / Rheumatoid factor', beat: 2, anchor: () => cells[1].position },
    { text: 'TNF-α', beat: 3, anchor: () => new THREE.Vector3(0.95, 0.35, 0.5) },
    { text: 'IL-1', beat: 3, anchor: () => new THREE.Vector3(-0.75, -0.55, 0.6) },
    { text: 'IL-6', beat: 3, anchor: () => new THREE.Vector3(0.15, -1.15, 0.75) },
    { text: 'Synovial hyperplasia', beat: 4, anchor: () => pannus[0].position },
    { text: 'MMPs', beat: 5, anchor: () => mmps[0].position },
    { text: 'Cartilage degradation', beat: 5, anchor: () => new THREE.Vector3(1.05, -1.95, 0.5) },
    { text: 'RANKL', beat: 6, anchor: () => rankl[0].position },
    { text: 'Osteoclasts', beat: 6, anchor: () => osteoclasts[0].position },
    { text: 'Joint space narrowing', beat: 7, anchor: () => new THREE.Vector3(0.15, -0.25, 0.2) },
  ];
  for (const label of LABELS) {
    const node = document.createElement('span');
    node.className = 'med-label';
    node.textContent = label.text;
    stage.append(node);
    label.node = node;
  }

  /* ------------------------------------------------------------------ camera
     One keyframe per slide: the scroll picks the segment, and position and
     look-at are interpolated along a curve so the camera keeps travelling
     between slides instead of cutting. */
  const CAM_POS = [
    [0.0, 0.35, 11.4],
    [0.7, 0.75, 6.6],
    [-1.45, 0.1, 4.3],
    [0.35, 0.35, 3.2],
    [1.55, -0.15, 3.6],
    [0.35, -1.5, 3.4],
    [-0.95, -2.0, 3.3],
    [0.0, -0.45, 5.6],
    [0.9, 0.05, 6.9],
    [1.7, -1.0, 5.3],
    [0.9, -0.4, 5.9],
  ];
  const CAM_LOOK = [
    [0.0, -0.2, 0],
    [0.35, 0.25, 0],
    [-1.05, -0.05, -0.15],
    [0.3, 0.15, 0],
    [1.05, -0.3, 0],
    [0.2, -1.9, 0],
    [-0.6, -2.2, 0],
    [0.0, -0.3, 0],
    [0.3, -0.4, 0],
    [1.1, -1.85, 0],
    [0.35, -0.65, 0],
  ];
  const posCurve = new THREE.CatmullRomCurve3(CAM_POS.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.35);
  const lookCurve = new THREE.CatmullRomCurve3(CAM_LOOK.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.35);

  /* The stop points as a rail of dots: which one the reader is resting on, and
     a way to jump straight to any of them. No words, so the section stays free
     of copy until his own slides arrive. */
  const rail = document.createElement('div');
  rail.className = 'med-rail';
  rail.setAttribute('role', 'group');
  rail.setAttribute('aria-label', 'Stop points');
  const railDots = [];
  for (let i = 0; i < CAM_POS.length; i += 1) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'med-rail__dot';
    dot.setAttribute('aria-label', `Stop ${i + 1} of ${CAM_POS.length}`);
    dot.addEventListener('click', () => scrollToStop(i));
    rail.append(dot);
    railDots.push(dot);
  }
  stage.append(rail);

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let motion = motionQuery.matches ? 0.3 : 1;
  motionQuery.addEventListener?.('change', (event) => {
    motion = event.matches ? 0.3 : 1;
  });

  const look = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const baseColor = new THREE.Color(BG);
  const inflamedColor = new THREE.Color(BG_INFLAMED);
  const mixedColor = new THREE.Color();

  let beat = 0;
  let narrow = false;

  /* Scroll position in stop points: 0 at the first, 1 at the second, and so
     on. Each slide is exactly one viewport tall, so a stop lands where the
     reader's scroll comes to rest. */
  function slideUnits() {
    let units = 0;
    for (let i = 0; i < sections.length; i += 1) {
      const rect = sections[i].getBoundingClientRect();
      if (rect.top > 0) break;
      if (rect.bottom > 0) {
        units = i + Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
        break;
      }
      units = i + 1;
    }
    return Math.min(stopCount - 1, units);
  }

  /* The beat holds still through most of a slide and only changes in the last
     part of it: every stop point settles, stays put while the reader reads it,
     and then hands over. No continuous drift between beats. Each stop point
     names the beat it holds, so his slides can rest on the state that fits
     them instead of on the next one in the sequence. */
  function beatAt(units) {
    const index = Math.floor(units);
    const local = units - index;
    const from = specs[index]?.hold ?? index;
    const to = specs[Math.min(stopCount - 1, index + 1)]?.hold ?? from;
    return from + (to - from) * smoothstep(0.62, 1, local);
  }

  /** Where the disease stands, as one number per mechanism. */
  function stateAt(b) {
    return {
      antibodies: smoothstep(0.55, 1.1, b),
      inflammation: smoothstep(1.45, 2.35, b),
      cytokines: smoothstep(2.4, 3.35, b),
      hyperplasia: smoothstep(3.45, 4.95, b),
      erosion: smoothstep(4.3, 5.5, b),
      resorption: smoothstep(5.5, 6.7, b),
      narrowing: smoothstep(6.45, 7.4, b),
    };
  }

  let withCopy = false;

  function updateCamera() {
    const u = Math.min(1, Math.max(0, beat / (CAM_POS.length - 1)));
    camera.position.copy(posCurve.getPoint(u));
    look.copy(lookCurve.getPoint(u));
    if (narrow) {
      // A phone is tall and thin: step back so the joint still fits, and keep
      // it centred because the copy sits over it.
      camera.position.z += 2.6;
    } else {
      // Look a little left of the joint so it lands in the right of the frame
      // and the left column stays clear for the words. A slide with copy needs
      // more of the frame, so the joint steps further right.
      look.x -= (withCopy ? 0.16 : 0.085) * camera.position.z;
    }
    camera.lookAt(look);
  }

  function updateScene(time, delta, state, flare = 0) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.1);
    /* A flare is the disease coming back: the same inflammation, but restless.
       It marks the stop where the talk turns to the weeks without medicine. */
    const activity = 1 + flare * 0.5 * (0.5 + 0.5 * Math.sin(time * 1.7));

    // Bones close on each other as the joint space narrows.
    femur.position.y = FEMUR_Y - state.narrowing * 0.8;
    tibia.position.y = TIBIA_Y + state.narrowing * 0.8;

    // The lining: hotter, and a little thicker, as it inflames.
    membrane.material.emissiveIntensity = (0.14 + state.inflammation * 0.6) * activity;
    membrane.material.emissive.setRGB(0.16 + state.inflammation * 0.5, 0.05 + state.inflammation * 0.1, 0.04 + state.inflammation * 0.04);
    membrane.scale.set(1.02 + state.inflammation * 0.05, 1, 0.94 + state.inflammation * 0.04);
    for (const sprite of heat) {
      sprite.material.opacity = state.inflammation * activity * (0.16 + 0.1 * pulse) * (0.7 + 0.3 * Math.sin(time * 0.7 + sprite.position.x));
    }

    // The pannus grows from the rim into the cavity.
    for (let i = 0; i < pannus.length; i += 1) {
      const target = pannus[i].userData.target * state.hyperplasia;
      pannus[i].scale.setScalar(Math.max(0.001, target));
    }

    // Cartilage is eaten away, and the bone surface under the osteoclasts goes
    // with it.
    cartilageUniforms.uErosion.value = state.erosion * 0.34;
    for (const mesh of osteoclasts) {
      mesh.scale.setScalar(Math.max(0.001, mesh.userData.target * state.resorption));
    }
    crater.scale.set(Math.max(0.001, 1.15 * state.resorption), Math.max(0.001, 0.6 * state.resorption), Math.max(0.001, 1.15 * state.resorption));
    crater.visible = state.resorption > 0.01;

    // Cells: slow orbits, brighter as the response builds.
    for (const sprite of cells) {
      const d = sprite.userData;
      sprite.position.set(
        d.base.x + Math.sin(time * d.speed + d.phase) * d.drift,
        d.base.y + Math.cos(time * d.speed * 0.8 + d.phase) * d.drift * 0.8,
        d.base.z + Math.sin(time * d.speed * 0.6 + d.phase * 1.7) * d.drift,
      );
      sprite.material.opacity = (0.25 + state.inflammation * 0.6) * (0.8 + 0.2 * Math.sin(time * 1.3 + d.phase));
    }

    // Antibodies drift and turn, gathering around the cells.
    for (const sprite of antibodies) {
      const d = sprite.userData;
      sprite.position.set(
        d.base.x + Math.sin(time * d.spin + d.phase) * 0.14,
        d.base.y + Math.cos(time * d.spin * 0.9 + d.phase) * 0.12,
        d.base.z + Math.sin(time * d.spin * 0.7 + d.phase * 1.3) * 0.12,
      );
      sprite.material.rotation = Math.sin(time * d.spin * 0.5 + d.phase) * 0.6;
      sprite.material.opacity = state.antibodies * (0.55 + 0.35 * Math.sin(time * 1.6 + d.phase));
    }

    // Cytokines stream through the cavity and wrap around its walls.
    cytokineMaterial.opacity = state.cytokines * 0.85 * activity;
    if (state.cytokines > 0.001) {
      const position = cytokineGeometry.attributes.position;
      const array = position.array;
      for (let i = 0; i < CYTOKINE_COUNT; i += 1) {
        const i3 = i * 3;
        array[i3] += cytokineVelocity[i3] * delta * motion;
        array[i3 + 1] += cytokineVelocity[i3 + 1] * delta * motion;
        array[i3 + 2] += cytokineVelocity[i3 + 2] * delta * motion;
        if (array[i3] > 1.75) array[i3] = -1.75;
        else if (array[i3] < -1.75) array[i3] = 1.75;
        if (array[i3 + 1] > 1.35) array[i3 + 1] = -1.95;
        else if (array[i3 + 1] < -1.95) array[i3 + 1] = 1.35;
        if (array[i3 + 2] > 1.3) array[i3 + 2] = -1.3;
        else if (array[i3 + 2] < -1.3) array[i3 + 2] = 1.3;
      }
      position.needsUpdate = true;
    }

    // Enzymes on the cartilage, and the signal reaching the osteoclasts.
    for (const sprite of mmps) {
      const d = sprite.userData;
      sprite.position.y = d.base.y + Math.sin(time * 1.1 + d.phase) * 0.05;
      sprite.material.opacity = state.erosion * (0.26 + 0.2 * Math.sin(time * 1.8 + d.phase));
    }
    for (const sprite of rankl) {
      const d = sprite.userData;
      const travel = (time * d.speed + d.phase) % 1;
      sprite.position.set(
        d.start.x,
        lerp(d.start.y, -2.1, travel),
        d.start.z + Math.sin(travel * Math.PI) * 0.25,
      );
      sprite.material.opacity = state.resorption * Math.sin(travel * Math.PI) * 0.9;
    }

    // The room itself warms up.
    mixedColor.copy(baseColor).lerp(inflamedColor, state.inflammation * 0.85);
    scene.fog.color.copy(mixedColor);
    renderer.setClearColor(mixedColor, 1);
    dust.rotation.y += delta * 0.01 * motion;
    dust.material.opacity = 0.3 + state.inflammation * 0.18;
  }

  function updateLabels(withCopy) {
    const width = stage.clientWidth || window.innerWidth;
    const height = stage.clientHeight || window.innerHeight;
    for (const label of LABELS) {
      if (withCopy) {
        label.node.style.opacity = '0';
        continue;
      }
      const appear = smoothstep(label.beat - 0.55, label.beat + 0.1, beat);
      const fade = 1 - smoothstep(label.beat + 1.5, label.beat + 2.1, beat);
      const visible = appear * fade;
      if (visible < 0.02 || narrow) {
        label.node.style.opacity = '0';
        continue;
      }
      projected.copy(label.anchor()).project(camera);
      if (projected.z > 1) {
        label.node.style.opacity = '0';
        continue;
      }
      const x = (projected.x * 0.5 + 0.5) * width;
      const y = (-projected.y * 0.5 + 0.5) * height;
      // Never let a label wander into the column the words occupy.
      const clear = x > width * 0.44;
      label.node.style.opacity = clear ? String(visible) : '0';
      label.node.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }

  function resize() {
    const width = stage.clientWidth || window.innerWidth;
    const height = stage.clientHeight || window.innerHeight;
    camera.aspect = width / height;
    narrow = camera.aspect < 0.95;
    camera.fov = narrow ? 60 : 45;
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

    const units = slideUnits();
    beat = beatAt(units);
    const spec = specs[Math.min(stopCount - 1, Math.round(units))];
    withCopy = Boolean(spec?.title);
    document.body.classList.toggle('is-med-copy', withCopy);
    const state = stateAt(beat);
    updateCamera();
    updateScene(time, delta, state, spec?.flare ? 1 : 0);
    updateLabels(Boolean(spec?.title));
    const current = Math.round(beat);
    for (let i = 0; i < railDots.length; i += 1) {
      railDots[i].classList.toggle('is-current', i === current);
    }
    renderer.render(scene, camera);
  }

  function setActive(active) {
    document.body.classList.toggle('is-med-active', active);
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

  resize();
  sync();

  return { sync, resize };
}

/* Moving between stop points. The chapter eases to the nearest one once the
   reader stops, so a beat never rests half-way between two slides, and the
   rail jumps straight to one. */
let scrollAnimation = 0;

function animateScrollTo(target) {
  cancelAnimationFrame(scrollAnimation);
  const start = window.scrollY;
  const distance = target - start;
  if (Math.abs(distance) < 2) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.scrollTo({ top: target, behavior: 'instant' });
    return;
  }
  const duration = 420;
  const began = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - began) / duration);
    const eased = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
    window.scrollTo({ top: start + distance * eased, behavior: 'instant' });
    if (p < 1) scrollAnimation = requestAnimationFrame(step);
  };
  scrollAnimation = requestAnimationFrame(step);
}

function stopTop(index) {
  const vh = window.innerHeight;
  const section = root.querySelectorAll('.med-slide')[index];
  if (!section) return window.scrollY;
  const rect = section.getBoundingClientRect();
  // A slide taller than the screen comes to rest with its middle on screen.
  return Math.max(0, rect.top + window.scrollY - Math.max(0, (rect.height - vh) / 2));
}

function scrollToStop(index) {
  animateScrollTo(stopTop(index));
}

/* The chapter builds itself only when the reader gets near it: four WebGL
   contexts alive at once is more than a phone needs to carry, and the inward
   journey above has to keep its frame rate. */
function initMed() {
  if (!root || !stage) return;
  const sections = renderMedSlides(document.querySelector('#med-slides'));

  let chapter = null;
  function ensure() {
    if (chapter) return chapter;
    try {
      chapter = createChapter(MED_SLIDES, sections);
    } catch (error) {
      // The journey, the Bee and the Philosophy chapters must survive anything
      // that goes wrong in this one.
      console.error('[med] chapter failed to start', error);
      chapter = { sync() {}, resize() {} };
    }
    return chapter;
  }

  function sync() {
    const rect = root.getBoundingClientRect();
    // Start building a screen early, so the first frame of the chapter is not
    // spent compiling shaders in front of the reader.
    if (rect.top < window.innerHeight * 1.6 && rect.bottom > -window.innerHeight * 0.6) ensure();
    chapter?.sync();
  }

  /* A stop point is only obvious if the page actually comes to rest on it:
     once the reader stops scrolling inside the chapter, a slide that is under
     two thirds of the way in eases to its nearest stop. */
  let snapTimer = 0;
  function snapToNearestStop() {
    const rect = root.getBoundingClientRect();
    const vh = window.innerHeight;
    if (rect.top > 2 || rect.bottom < vh - 2) return;
    const units = -rect.top / vh;
    const nearest = Math.round(units);
    const delta = units - nearest;
    if (nearest < 0 || nearest > sections.length - 1) return;
    if (Math.abs(delta) < 0.05 || Math.abs(delta) > 0.62) return;
    scrollToStop(nearest);
  }

  let scrollTick = false;
  window.addEventListener('scroll', () => {
    clearTimeout(snapTimer);
    snapTimer = setTimeout(snapToNearestStop, 280);
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => {
      sync();
      scrollTick = false;
    });
  }, { passive: true });

  // The reader taking over cancels any move the chapter started.
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
    window.addEventListener(type, () => {
      cancelAnimationFrame(scrollAnimation);
      clearTimeout(snapTimer);
    }, { passive: true });
  }

  window.addEventListener('resize', () => {
    chapter?.resize();
    sync();
  });

  sync();
  // main.js sets the scroll track's height after this module runs, so the
  // layout at the first frame is not the final one: check again once it is.
  requestAnimationFrame(() => sync());
  window.addEventListener('load', sync, { once: true });
}

try {
  initMed();
} catch (error) {
  console.error('[med] chapter failed to start', error);
}
