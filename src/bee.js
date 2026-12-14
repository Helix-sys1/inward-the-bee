import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gsap } from 'gsap';
import beeModelUrl from './assets/bee/demon_bee_full_texture.glb?url';
import { renderBeeSlides } from './beeSlides.js';
import './bee.css';

const root = document.querySelector('#bee-experience');
const stage = document.querySelector('#container3D');
if (root && stage) {
  const slides = renderBeeSlides(document.querySelector('#bee-slides'));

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
  let lastIndex = -1;
  // Where the bee sits while each slide is on screen; the list repeats if more
  // slides are added, so appending content never needs a new pose. A phone is
  // too narrow for the bee to sit beside the text, so it moves behind it there.
  const WIDE_POSES = [
    { position: { x: 1.7, y: -0.7, z: -2.5 }, rotation: { x: 0.25, y: -0.6, z: 0 } },
    { position: { x: 1.9, y: -1.1, z: -5 }, rotation: { x: 0.4, y: -0.4, z: 0 } },
    { position: { x: 1.6, y: -0.45, z: -3.5 }, rotation: { x: 0.3, y: 0.55, z: 0 } },
  ];
  const NARROW_POSES = [
    { position: { x: 0.2, y: -0.15, z: -3 }, rotation: { x: 0.3, y: -0.2, z: 0 } },
    { position: { x: -0.2, y: -0.4, z: -4 }, rotation: { x: 0.35, y: 0.3, z: 0 } },
    { position: { x: 0.15, y: -0.25, z: -3.5 }, rotation: { x: 0.25, y: -0.35, z: 0 } },
  ];
  const poses = () => (camera.aspect < 0.9 ? NARROW_POSES : WIDE_POSES);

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

  /** Index of the slide currently in the middle band of the viewport, or -1. */
  function activeSlideIndex() {
    const enter = window.innerHeight * 0.55;
    const leave = window.innerHeight * 0.25;
    let index = -1;
    slides.forEach((section, i) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= enter && rect.bottom > leave) index = i;
    });
    return index;
  }

  function updateBeePosition(immediate = false) {
    if (!bee) return;
    const index = activeSlideIndex();
    if (index < 0 || index === lastIndex) return;
    lastIndex = index;
    const list = poses();
    const pose = list[index % list.length];
    gsap.to(bee.position, { ...pose.position, duration: immediate ? 0 : 2.2, ease: 'power2.out', overwrite: true });
    gsap.to(bee.rotation, { ...pose.rotation, duration: immediate ? 0 : 2.2, ease: 'power2.out', overwrite: true });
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

  /** One pass of the scroll-dependent state, also used on load and on resize. */
  function sync() {
    updateBeePosition();
    // Active only while its own chapter is on screen: the Philosophy chapter
    // that follows has its own stage, and the bee must hand over to it.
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
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    // A change of shape can move the bee to the other pose list.
    lastIndex = -1;
    sync();
  });

  document.querySelector('#back-to-start')?.addEventListener('click', (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Start hidden until the reader reaches the second chapter.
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
