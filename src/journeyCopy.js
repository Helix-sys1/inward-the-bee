import { windowOpacity } from './core/storyline.js';
import { SHOW_SLIDE_REFERENCES } from './content/med-slides.js';
import './journeyCopy.css';

/**
 * Version B of the medical side: the same slides, walking through the inward
 * journey instead of sitting in the medical chapter. Two scenes per slide, in
 * order, so the copy arrives as the camera goes deeper: skin and dermis, then
 * vessel and cell, then nucleus and DNA.
 *
 * The windows come from the journey's own scene windows, so the copy fades in
 * and out with the scroll exactly where the scenes change.
 *
 * @typedef {{ id: string, title: string, paragraphs: string[], refs: string[], window: { start: number, end: number } }} CopyItem
 */
export class JourneyCopy {
  /**
   * @param {HTMLElement} parent
   * @param {CopyItem[]} items
   * @param {{ reducedMotion?: () => boolean }} [options]
   */
  constructor(parent, items, { reducedMotion = () => false } = {}) {
    this.reducedMotion = reducedMotion;
    this.root = document.createElement('div');
    this.root.className = 'journey-copy-layer';

    this.items = items.map((item) => {
      const element = document.createElement('section');
      element.className = 'journey-copy';
      element.setAttribute('aria-label', item.title);

      element.append(Object.assign(document.createElement('h2'), { className: 'journey-copy__title', textContent: item.title }));
      for (const paragraph of item.paragraphs ?? []) {
        element.append(Object.assign(document.createElement('p'), { className: 'journey-copy__text', textContent: paragraph }));
      }
      if (SHOW_SLIDE_REFERENCES && item.refs?.length) {
        const refs = document.createElement('div');
        refs.className = 'journey-copy__refs';
        for (const reference of item.refs) {
          refs.append(Object.assign(document.createElement('p'), { className: 'journey-copy__ref', textContent: reference }));
        }
        element.append(refs);
      }

      this.root.append(element);
      return { ...item, element, opacity: -1 };
    });

    parent.append(this.root);
  }

  /** @param {number} u scroll position in timeline units */
  update(u) {
    for (const item of this.items) {
      const opacity = Math.round(windowOpacity(item.window, u) * 1000) / 1000;
      if (opacity === item.opacity) continue;
      item.opacity = opacity;
      const style = item.element.style;
      style.opacity = String(opacity);
      style.transform = this.reducedMotion() ? 'none' : `translate3d(0, ${((1 - opacity) * 10).toFixed(2)}px, 0)`;
      style.visibility = opacity > 0.01 ? 'visible' : 'hidden';
    }
  }

  /** Screen rectangles of the copy currently showing. */
  visibleRects() {
    return this.items.filter((item) => item.opacity > 0.02).map((item) => item.element.getBoundingClientRect());
  }
}
