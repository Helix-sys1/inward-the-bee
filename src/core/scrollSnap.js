/**
 * Settles the reader on the nearest stop of a chapter.
 *
 * Each chapter after the journey is a stack of full-height slides: the camera
 * holds a beat at every one of them. Between two stops the frame sits half-way
 * through a beat, which reads as the page hanging. Once the scroll goes quiet,
 * this eases to the nearest stop instead of leaving it there.
 *
 * It never touches the journey itself: only scroll positions inside one of the
 * given chapters are snapped.
 */
export class ScrollSnap {
  /**
   * @param {{ lenis: { scrollTo: (target: number, options?: object) => void },
   *   chapters: string[],
   *   stopSelector: string,
   *   reducedMotion?: () => boolean,
   *   settle?: number,
   *   duration?: number }} options
   */
  constructor({ lenis, chapters, stopSelector, reducedMotion = () => false, settle = 170, duration = 0.6 }) {
    this.lenis = lenis;
    this.stopSelector = stopSelector;
    this.reducedMotion = reducedMotion;
    this.settleDelay = settle;
    this.duration = duration;
    this.timer = null;
    this.chapters = chapters.map((selector) => ({ selector, top: 0, bottom: 0, stops: [] }));
    this.measure();

    const remeasure = () => this.measure();
    window.addEventListener('resize', remeasure);
    window.addEventListener('load', remeasure);
    document.fonts?.ready.then(remeasure).catch(() => {});

    window.addEventListener(
      'scroll',
      () => {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.settle(), this.settleDelay);
      },
      { passive: true },
    );
  }

  /** Stop positions in document coordinates, per chapter. */
  measure() {
    const height = window.innerHeight;
    for (const chapter of this.chapters) {
      const root = document.querySelector(chapter.selector);
      chapter.stops = [];
      if (!root) {
        chapter.top = 0;
        chapter.bottom = 0;
        continue;
      }
      const rect = root.getBoundingClientRect();
      chapter.top = rect.top + window.scrollY;
      chapter.bottom = rect.bottom + window.scrollY;
      for (const stop of root.querySelectorAll(this.stopSelector ?? '.med-slide, .bee-slide, .philosophy-slide')) {
        const box = stop.getBoundingClientRect();
        const top = box.top + window.scrollY;
        chapter.stops.push(top + box.height / 2 - height / 2);
      }
    }
  }

  settle() {
    if (this.reducedMotion()) return;
    // Never pull against a scroll that is still moving: Lenis is mid-inertia,
    // and a snap started now would yank the reader back.
    if (this.lenis.isScrolling || Math.abs(this.lenis.velocity ?? 0) > 0.4) return;
    // At the very end of the page the reader is heading for the footer, not
    // for the last stop: never pull them back up.
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8) return;
    const middle = window.scrollY + window.innerHeight / 2;
    const chapter = this.chapters.find((entry) => entry.stops.length && middle >= entry.top && middle <= entry.bottom);
    if (!chapter) return;
    let best = null;
    let bestDistance = Infinity;
    for (const stop of chapter.stops) {
      const distance = Math.abs(stop - window.scrollY);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = stop;
      }
    }
    // Close enough to be a stop already, or too far to be a nudge: leave it.
    if (best === null || bestDistance < 3 || bestDistance > window.innerHeight * 0.6) return;
    this.lenis.scrollTo(best, { duration: this.duration });
  }

  destroy() {
    clearTimeout(this.timer);
  }
}
