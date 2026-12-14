import './medNarration.css';

/** How long the last stop's own line holds before the closing line takes over. */
const CLOSING_AFTER = 4200;

/**
 * The spoken lines for the joint sequence, in their own fixed layer.
 *
 * Each stop of the sequence is its own full-height section in the page flow
 * (`#med-slide-<id>`), so the line that belongs on screen is the one for the
 * section under the middle of the viewport. Only that line is shown, and only
 * while the sequence is on screen; the lines fade into each other rather than
 * cutting.
 *
 * Nothing here knows about the 3D: it reads the sections med.js already lays
 * out.
 *
 * @param {HTMLElement} host
 * @param {Array<{ id?: string, narration?: string, closing?: string }>} slides
 * @returns {{ update: () => void } | null}
 */
export function renderNarrationLayer(host, slides) {
  const entries = (slides ?? []).filter((slide) => slide.id && (slide.narration || slide.closing));
  if (!host || !entries.length) return null;
  if (host.querySelector('.med-narration-layer')) return null;

  const layer = document.createElement('div');
  layer.className = 'med-narration-layer';
  layer.setAttribute('aria-live', 'polite');

  const items = entries.map((entry) => {
    const item = document.createElement('div');
    item.className = 'med-narration';
    item.dataset.stop = entry.id;
    if (entry.narration) {
      const line = document.createElement('p');
      line.className = 'med-narration__line';
      line.textContent = entry.narration;
      item.append(line);
    }
    if (entry.closing) {
      const line = document.createElement('p');
      line.className = 'med-narration__closing';
      line.textContent = entry.closing;
      item.append(line);
    }
    layer.append(item);
    return { id: entry.id, element: item, section: null, hasBoth: Boolean(entry.narration && entry.closing) };
  });

  host.append(layer);

  let current = null;
  let queued = false;
  let swap = null;

  const pick = () => {
    const height = window.innerHeight;
    const middle = height / 2;
    let best = null;
    let bestDistance = Infinity;
    for (const item of items) {
      item.section ??= document.getElementById(`med-slide-${item.id}`);
      const section = item.section;
      if (!section) continue;
      const rect = section.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= height) continue;
      // A section straddling the middle of the screen owns the line.
      if (rect.top <= middle && rect.bottom >= middle) return item;
      const distance = Math.min(Math.abs(rect.top - middle), Math.abs(rect.bottom - middle));
      if (distance < bestDistance) {
        bestDistance = distance;
        best = item;
      }
    }
    return best;
  };

  const update = () => {
    queued = false;
    const next = pick();
    const id = next?.id ?? null;
    if (id === current) return;
    current = id;
    clearTimeout(swap);
    for (const item of items) {
      item.element.classList.toggle('is-current', item.id === current);
      item.element.classList.remove('is-closing');
    }
    layer.classList.toggle('is-shown', current !== null);
    // One line at a time: on the last stop the closing line takes over from
    // the line before it instead of standing next to it.
    const active = items.find((item) => item.id === current);
    if (active?.hasBoth) {
      swap = window.setTimeout(() => active.element.classList.add('is-closing'), CLOSING_AFTER);
    }
  };

  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  // The sections are laid out once the chapter's own module has run.
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
  update();

  return { update: schedule };
}
