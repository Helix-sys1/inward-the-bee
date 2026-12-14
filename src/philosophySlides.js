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
 * PHILOSOPHY_SLIDES, in order. philosophy.js moves the camera with the same
 * scroll, so nothing here knows about the 3D.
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
      const list = element('ul', 'philosophy-slide__points');
      // Five dimensions read better as a grid than as a long single column.
      if (slide.points.length > 4) list.classList.add('philosophy-slide__points--two');
      for (const point of slide.points) {
        const item = document.createElement('li');
        if (typeof point === 'string') {
          item.append(element('span', 'philosophy-slide__point-text', point));
        } else {
          item.append(element('span', 'philosophy-slide__point-label', point.label));
          item.append(element('span', 'philosophy-slide__point-text', point.text));
        }
        list.append(item);
      }
      inner.append(list);
    }

    if (slide.after) inner.append(element('p', 'philosophy-slide__text philosophy-slide__after', slide.after));

    // The source line sits in small type at the bottom of the slide; the full
    // reference list stays in the data.
    if (slide.source) inner.append(element('p', 'philosophy-slide__source', slide.source));

    section.append(inner);
    host.append(section);
    return section;
  });
}
