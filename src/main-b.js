import './med.js';
import './bee.js';
import './philosophy.js';
import './styles.css';
import * as THREE from 'three';
import WebGL from 'three/addons/capabilities/WebGL.js';
import { gsap } from 'gsap';
import { SceneManager } from './core/SceneManager.js';
import { ScrollDirector } from './core/ScrollDirector.js';
import { ScrollSnap } from './core/scrollSnap.js';
import { INTRO_DONE, startIntro } from './intro.js';
import { initClosing } from './closing.js';
import { createQuality, detectTier } from './core/quality.js';
import { ResolutionGovernor } from './core/resolution.js';
import { JOURNEY, SCROLL_VH_PER_UNIT } from './core/journey.js';
import { DebugHud } from './ui/DebugHud.js';
import { AudioEngine } from './audio/AudioEngine.js';
import { SoundToggle } from './ui/SoundToggle.js';
import { ScaleIndicator } from './ui/ScaleIndicator.js';
import { showFallback } from './ui/Fallback.js';
import { Hotspots } from './ui/Hotspots.js';
import { buildStoryline, journeyProgressAt, phaseAt, rewindAt } from './core/storyline.js';
import { SCENES, UI } from './content/story.js';
import { MED_SLIDES } from './content/med-slides.js';
import { JourneyCopy } from './journeyCopy.js';
import { smoothstep } from './utils/math.js';

function boot() {
  document.body.classList.add('copy-in-journey');
  const canvas = document.querySelector('#webgl');
  const track = document.querySelector('#track');
  const hint = document.querySelector('#scroll-hint');

  if (!WebGL.isWebGL2Available()) {
    showFallback('unsupported');
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  } catch (error) {
    console.error('[inward] WebGL renderer failed to start', error);
    showFallback('failed');
    return;
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.info.autoReset = false;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const quality = createQuality(detectTier(), { reducedMotion: motionQuery.matches });
  // The active preset, for styling and for checking which one a device got.
  document.documentElement.dataset.quality = quality.tier;
  const manager = new SceneManager({ renderer, journey: JOURNEY, quality });

  // The page scroll is the journey plus the hold on the DNA, plus one
  // viewport for the sticky canvas. No closing rewind: the page does not
  // travel back out to the skin, it goes straight on into the joint.
  const storyline = buildStoryline(manager.timeline, { hold: 0.4, rewind: 0, rest: 0 });
  track.style.height = `${storyline.total * SCROLL_VH_PER_UNIT + 100}vh`;
  /** Scroll position in timeline units. */
  let storyU = 0;

  /** @type {ResolutionGovernor | null} Set up below, once the canvas size is known. */
  let governor = null;
  const director = new ScrollDirector({
    track,
    reducedMotion: quality.reducedMotion,
    onProgress: (progress) => {
      storyU = progress * storyline.total;
      manager.setProgress(journeyProgressAt(storyline, storyU));
      const phase = phaseAt(storyline, storyU);
      manager.setOutro(phase === 'journey' ? null : { phase, rewind: rewindAt(storyline, storyU) });
      // No resolution changes during the rewind: a resize there would show as a hitch.
      if (governor) governor.paused = phase === 'rewind';
      hint?.classList.toggle('is-hidden', progress > 0.01);
    },
  });

  // Every chapter after the journey holds a beat at each of its stops. Without
  // this the reader can come to rest between two of them, half-way through a
  // beat, which reads as a hang.
  const snap = new ScrollSnap({
    lenis: director.lenis,
    chapters: ['#med-experience', '#bee-experience', '#philosophy-experience'],
    stopSelector: '.med-slide, .bee-slide, .philosophy-slide',
    reducedMotion: () => quality.reducedMotion,
  });

  // The opening film runs before anything else: the page holds still behind
  // it, then hands over at the top of the skin entry.
  // While the film runs, the journey is not just hidden: it does not render.
  // The 3D scene, the caption layers and the hotspot pass all sit out, so the
  // only thing the GPU and the main thread do is decode and show the video.
  let filmPlaying = true;
  director.lenis.stop();
  window.addEventListener(INTRO_DONE, () => {
    filmPlaying = false;
    director.restart();
    director.lenis.start();
    document.body.classList.remove('intro-open');
  });
  startIntro();
  // The close plays his end card with its own sound: the site's soundscape
  // steps aside while it runs, then comes back where the reader left it.
  initClosing({ onSoundChange: (playing) => audio?.setPageVisible(!playing, gsap.ticker.time) });

  // prefers-reduced-motion, followed live if the reader changes it: no scroll
  // smoothing, no zoom blur, gentle crossfades instead of the rushing rewind,
  // slow ambient motion, and no drifting or pulsing overlays (styles.css).
  motionQuery.addEventListener?.('change', (event) => {
    quality.reducedMotion = event.matches;
    quality.motion = event.matches ? 0.3 : 1;
    director.setReducedMotion(event.matches);
  });

  // Size from the canvas's laid-out box, so the drawing buffer always matches
  // what CSS shows (window.innerWidth would include a scrollbar if one existed).
  // Render scale: the preset's pixel ratio (the device's, capped). The
  // governor lowers it in steps while the frame rate is low — to 1× CSS at
  // most, below that only when frames are really slow — and raises it again
  // once it has recovered (see resolution.js). ?scale=fixed keeps it constant.
  governor = new URLSearchParams(window.location.search).get('scale') === 'fixed' ? null : new ResolutionGovernor({ max: quality.pixelRatio });
  const resize = () => {
    manager.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, quality.pixelRatio);
    document.documentElement.dataset.renderScale = quality.pixelRatio.toFixed(2);
  };
  resize();
  new ResizeObserver(resize).observe(canvas);

  // The GPU was reset (driver update, out of memory): say so and offer a reload.
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    showFallback('contextLost');
  });

  const hud = new URLSearchParams(window.location.search).has('debug') ? new DebugHud(document.body, JOURNEY) : null;

  // Sound is opt-in (browsers require a user gesture before audio can play).
  const audio = AudioEngine.isSupported() ? new AudioEngine() : null;
  if (audio) new SoundToggle(document.querySelector('#sound-toggle'), audio, () => gsap.ticker.time);
  document.addEventListener('visibilitychange', () => {
    audio?.setPageVisible(!document.hidden, gsap.ticker.time);
    // A background tab's slow (throttled) frames say nothing about the device.
    governor?.reset();
  });
  const spans = manager.timeline.spans;
  const scale = new ScaleIndicator(document.body, JOURNEY.scenes);

  /* Version B: the medical slides walk through the journey itself, two scenes
     per slide, in order, so the copy arrives as the camera goes deeper. */
  const copySlides = MED_SLIDES.filter((slide) => slide.title);
  // Which two journey scenes each slide covers: skin+dermis, vessel+cell,
  // nucleus+DNA.
  const SCENE_PAIRS = [[0, 1], [2, 3], [4, 5]];
  const captions = new JourneyCopy(
    document.body,
    copySlides.map((slide, index) => {
      const pair = SCENE_PAIRS[index] ?? [index * 2, index * 2 + 1];
      const first = storyline.scenes[pair[0]];
      const last = storyline.scenes[pair[1]] ?? first;
      return {
        id: slide.id,
        title: slide.title,
        paragraphs: slide.body ?? [],
        refs: slide.refs ?? [],
        window: { start: first.caption.start, end: last.caption.end },
      };
    }),
    { reducedMotion: () => quality.reducedMotion },
  );
  const SCENES_WITHOUT_TEXT = Object.fromEntries(
    Object.entries(SCENES).map(([id, scene]) => [id, { ...scene, hotspots: [] }]),
  );

  // Click points stay clear of every other overlay.
  const fixedOverlays = [document.querySelector('.brand'), scale.root, document.querySelector('#sound-toggle')];
  const hotspots = new Hotspots(document.body, {
    storyline,
    content: SCENES_WITHOUT_TEXT,
    ui: UI,
    sceneAt: (index) => manager.sceneAt(index),
    blockers: () => [
      ...fixedOverlays
        .filter((element) => element && !element.hidden && !element.classList.contains('is-faded'))
        .map((element) => element.getBoundingClientRect()),
      ...(hint && !hint.classList.contains('is-hidden') ? [hint.getBoundingClientRect()] : []),
      ...captions.visibleRects(),
    ],
  });

  // Zoom blur while the closing rewind rushes back to the skin, following its speed.
  let rush = 0;
  let lastRewind = 0;
  // Ambient (time-driven) motion runs on its own clock, slowed under reduced motion.
  let sceneTime = 0;

  // Runs after Lenis on the same GSAP ticker, so progress is fresh each frame.
  gsap.ticker.add((time, deltaMs) => {
    // The opening film owns the frame until it is over.
    if (filmPlaying) return;
    const dt = Math.min(deltaMs / 1000, 0.1);
    const renderScale = document.hidden ? null : governor?.update(deltaMs / 1000);
    if (renderScale) {
      quality.pixelRatio = renderScale;
      resize();
    }
    // Pause the first WebGL scene while a chapter with its own 3D stage is on
    // screen. This keeps the independent renderers from competing for the GPU.
    if (
      !document.body.classList.contains('is-med-active') &&
      !document.body.classList.contains('is-bee-active') &&
      !document.body.classList.contains('is-philosophy-active')
    ) {
      renderer.info.reset();
      // Full motion uses the real clock (the vessel's heartbeat stays in step
      // with the audio); reduced motion a slowed one (its pulse is off anyway).
      sceneTime = quality.motion === 1 ? time : sceneTime + dt * quality.motion;
      manager.render(sceneTime, dt * quality.motion);
    }
    const { from, to, mix } = manager.state;
    audio?.update({ fromId: spans[from].id, toId: to !== null ? spans[to].id : null, mix, time });
    scale.update(manager.state.active);
    captions.update(storyU);
    hotspots.update({ u: storyU, state: manager.state, time, width: canvas.clientWidth || window.innerWidth, height: canvas.clientHeight || window.innerHeight });

    const rewind = rewindAt(storyline, storyU);
    const speed = rewind === null ? 0 : Math.abs(rewind - lastRewind) / Math.max(dt, 1e-3);
    lastRewind = rewind ?? lastRewind;
    const rushTarget = !quality.reducedMotion && rewind !== null ? smoothstep(0.1, 1.2, speed) : 0;
    rush += (rushTarget - rush) * Math.min(1, dt * 8);
    manager.setRush(rush < 0.002 ? 0 : rush);
    hud?.update(dt, manager, renderer);
  });

  // Exposed for manual inspection in dev tools only.
  if (import.meta.env.DEV) window.__inward = { manager, director, renderer, audio, storyline, hotspots, quality };
}

boot();
