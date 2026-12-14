import { PHILOSOPHY_SLIDES } from './content/philosophy-slides.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Turns the slide data into the DOM the Philosophy chapter scrolls through: one
 * <section class="philosophy-section philosophy-slide"> per entry in
 * PHILOSOPHY_SLIDES, in order. philosophy.js moves the camera by the same
 * index, so nothing here knows about the 3D.
 *
 * @param {HTMLElement | null} host
 * @param {Array<object>} slides
 * @returns {HTMLElement[]}
 */
export function renderPhilosophySlides(host, slides = PHILOSOPHY_SLIDES) {
  if (!host) return [];
  host.textContent = '';

  return slides.map((slide, index) => {
    const section = element('section', 'philosophy-section philosophy-slide');
    section.id = `philosophy-slide-${slide.id || index + 1}`;
    section.setAttribute('aria-label', `${slide.title} (${index + 1} of ${slides.length})`);

    const inner = element('div', 'philosophy-slide__inner');
    if (slide.eyebrow) inner.append(element('p', 'philosophy-slide__eyebrow', slide.eyebrow));
    inner.append(element('h2', 'philosophy-slide__title', slide.title));
    if (slide.subtitle) inner.append(element('p', 'philosophy-slide__subtitle', slide.subtitle));

    for (const paragraph of slide.body ?? []) {
      inner.append(element('p', 'philosophy-slide__text', paragraph));
    }

    if (slide.points?.length) {
      const list = element('ol', 'philosophy-slide__points');
      for (const point of slide.points) {
        const item = document.createElement('li');
        item.append(element('span', 'philosophy-slide__point-label', point.label));
        item.append(element('span', 'philosophy-slide__point-text', point.text));
        list.append(item);
      }
      inner.append(list);
    }

    if (slide.quote) {
      const quote = element('blockquote', 'philosophy-slide__quote');
      quote.append(element('p', 'philosophy-slide__quote-text', slide.quote.text));
      if (slide.quote.source) quote.append(element('cite', 'philosophy-slide__quote-source', slide.quote.source));
      inner.append(quote);
    }

    section.append(inner);
    host.append(section);
    return section;
  });
}
