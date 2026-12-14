import { renderPhilosophySlides } from './philosophySlides.js';
import templeEntrance from './assets/philosophy/temple-1.webp';
import templeAisle from './assets/philosophy/temple-2.webp';
import templeThreshold from './assets/philosophy/temple-3.webp';
import './philosophy.css';

const root = document.querySelector('#philosophy-experience');
const stage = document.querySelector('#philosophy-stage');

/* Three photographs of the same temple, taken one after another as you walk
   in: the aisle from the entrance, the columns closer, then the threshold of
   the inner chamber. Scrolling moves between them and each one grows a little
   as it passes, so the chapter walks deeper instead of cutting. Nothing here
   is drawn or modelled: it is the building, photographed. */
const STOPS = [
  { src: templeEntrance, focus: '50% 58%' },
  { src: templeAisle, focus: '50% 52%' },
  { src: templeThreshold, focus: '50% 50%' },
];

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const smooth = (t) => t * t * (3 - 2 * t);

function initPhilosophy() {
  if (!root || !stage) return;

  renderPhilosophySlides(document.querySelector('#philosophy-slides'));

  /* --------------------------------------------------------------- the walk */
  const walk = document.createElement('div');
  walk.className = 'philosophy-walk';

  const layers = STOPS.map((stop) => {
    const layer = document.createElement('div');
    layer.className = 'philosophy-walk__layer';
    layer.style.backgroundImage = `url("${stop.src}")`;
    layer.style.backgroundPosition = stop.focus;
    walk.appendChild(layer);
    return layer;
  });

  // Warm grade and a soft vignette, so the photographs sit in the same light
  // as the words and the edges of the frame fall away.
  const grade = document.createElement('div');
  grade.className = 'philosophy-walk__grade';
  walk.appendChild(grade);

  stage.appendChild(walk);

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let motion = motionQuery.matches ? 0 : 1;
  motionQuery.addEventListener?.('change', (event) => {
    motion = event.matches ? 0 : 1;
    apply();
  });

  /** How far the chapter has been scrolled: 0 at the top, 1 at its end. */
  function chapterProgress() {
    const span = root.offsetHeight - window.innerHeight;
    if (span <= 0) return 0;
    return clamp01(-root.getBoundingClientRect().top / span);
  }

  /* One pass of the scroll-dependent state: cross-fade between the stops and
     let each photograph push forward as it passes the camera. */
  function apply() {
    const progress = chapterProgress();
    const span = STOPS.length - 1;
    const at = progress * span;

    layers.forEach((layer, index) => {
      const distance = at - index;
      const opacity = smooth(clamp01(1 - Math.abs(distance)));
      // Coming up: a little further back. Passed: closer, as if walked past.
      const local = Math.min(1, Math.max(-1, distance));
      const scale = 1.09 + local * 0.05 * motion;
      const shift = local * -1.2 * motion;
      layer.style.opacity = opacity.toFixed(3);
      layer.style.transform = `translate3d(0, ${shift.toFixed(2)}%, 0) scale(${scale.toFixed(4)})`;
      layer.style.visibility = opacity < 0.002 ? 'hidden' : 'visible';
    });
  }

  /* -------------------------------------------------------------------- loop */
  let frame = 0;
  let isActive = false;
  let ticking = false;

  function render() {
    if (!isActive) return;
    frame = requestAnimationFrame(render);
    if (ticking) return;
    ticking = true;
    apply();
    ticking = false;
  }

  function setActive(active) {
    document.body.classList.toggle('is-philosophy-active', active);
    if (active && !isActive) {
      isActive = true;
      apply();
      render();
    } else if (!active && isActive) {
      isActive = false;
      cancelAnimationFrame(frame);
    }
  }

  function sync() {
    const rect = root.getBoundingClientRect();
    setActive(rect.top < window.innerHeight * 0.75 && rect.bottom > window.innerHeight * 0.25);
    apply();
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

  window.addEventListener('resize', sync);

  document.querySelector('#back-to-start')?.addEventListener('click', (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  sync();
  // main.js sets the scroll track's height after this module runs, so the
  // layout at the first frame is not the final one: check again once it is.
  requestAnimationFrame(sync);
  window.addEventListener('load', sync, { once: true });
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(frame);
    isActive = false;
  }, { once: true });
}

try {
  initPhilosophy();
} catch (error) {
  // The journey, the Bee and the medical chapter above must survive anything
  // that goes wrong in this one.
  console.error('[philosophy] chapter failed to start', error);
}
