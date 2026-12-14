import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gsap } from 'gsap';
import beeModelUrl from './assets/bee/demon_bee_full_texture.glb?url';
import './bee.css';

const root = document.querySelector('#bee-experience');
const stage = document.querySelector('#container3D');
if (root && stage) {
  const camera = new THREE.PerspectiveCamera(10, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 13;
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  stage.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 1.3));
  const topLight = new THREE.DirectionalLight(0xffffff, 1);
  topLight.position.set(500, 500, 500);
  scene.add(topLight);

  let bee = null;
  let mixer = null;
  let lastSection = '';
  const positions = [
    { id: 'bee-banner', position: { x: 0, y: -1, z: 0 }, rotation: { x: 0, y: 1.5, z: 0 } },
    { id: 'bee-intro', position: { x: 1, y: -1, z: -5 }, rotation: { x: 0.5, y: -0.5, z: 0 } },
    { id: 'bee-description', position: { x: -1, y: -1, z: -5 }, rotation: { x: 0, y: 0.5, z: 0 } },
    { id: 'bee-contact', position: { x: 0.8, y: -1, z: 0 }, rotation: { x: 0.3, y: -0.5, z: 0 } },
  ];

  const loader = new GLTFLoader();
  loader.load(beeModelUrl, (gltf) => {
    bee = gltf.scene;
    scene.add(bee);
    if (gltf.animations?.length) {
      mixer = new THREE.AnimationMixer(bee);
      mixer.clipAction(gltf.animations[0]).play();
    }
    updateBeePosition(true);
  }, undefined, (error) => console.error('[bee] Could not load 3D model:', error));

  function updateBeePosition(immediate = false) {
    if (!bee) return;
    const active = positions.find((item) => {
      const el = document.getElementById(item.id);
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return rect.top <= window.innerHeight * 0.55 && rect.bottom > window.innerHeight * 0.25;
    });
    if (!active || active.id === lastSection) return;
    lastSection = active.id;
    gsap.to(bee.position, { ...active.position, duration: immediate ? 0 : 2.2, ease: 'power2.out', overwrite: true });
    gsap.to(bee.rotation, { ...active.rotation, duration: immediate ? 0 : 2.2, ease: 'power2.out', overwrite: true });
  }

  const clock = new THREE.Clock();
  let frame = 0;
  let isActive = false;
  function render() {
    if (!isActive) return;
    frame = requestAnimationFrame(render);
    const delta = Math.min(clock.getDelta(), 0.05);
    if (mixer) mixer.update(delta);
    renderer.render(scene, camera);
  }
  function setActive(active) {
    document.body.classList.toggle('is-bee-active', active);
    if (active && !isActive) {
      isActive = true;
      clock.getDelta();
      render();
    } else if (!active && isActive) {
      isActive = false;
      cancelAnimationFrame(frame);
    }
  }

  let scrollTick = false;
  window.addEventListener('scroll', () => {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => {
      updateBeePosition();
      const rect = root.getBoundingClientRect();
      const active = rect.top < window.innerHeight * 0.75;
      setActive(active);
      scrollTick = false;
    });
  }, { passive: true });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  document.querySelector('#back-to-start')?.addEventListener('click', (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Start hidden until the reader reaches the second chapter.
  setActive(false);
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(frame);
    renderer.dispose();
  }, { once: true });
}
