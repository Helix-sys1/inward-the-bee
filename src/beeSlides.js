import flowerUrl from './assets/bee/flower.png?url';
import leafUrl from './assets/bee/leaf.png?url';
import leaf1Url from './assets/bee/leaf1.png?url';
import { BEE_SLIDES } from './content/bee-slides.js';

const DECOR = {
  flower: flowerUrl,
  leaf: leafUrl,
  leaf1: leaf1Url,
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Turns the slide data into the DOM the Bee chapter scrolls through: one
 * <section class="bee-section bee-slide"> per entry in BEE_SLIDES, in order.
 * bee.js positions the bee by slide index, so nothing here knows about the 3D.
 *
 * @param {HTMLElement | null} host
 * @param {Array<object>} slides
 * @returns {HTMLElement[]}
 */
export function renderBeeSlides(host, slides = BEE_SLIDES) {
  if (!host) return [];
  host.textContent = '';

  return slides.map((slide, index) => {
    const section = element('section', 'bee-section bee-slide');
    section.id = `bee-slide-${slide.id || index + 1}`;
    section.setAttribute('aria-label', `${slide.title} (${index + 1} of ${slides.length})`);

    const inner = element('div', 'bee-slide__inner');
    if (slide.eyebrow) inner.append(element('p', 'bee-slide__eyebrow', slide.eyebrow));
    inner.append(element('h2', 'bee-slide__title', slide.title));
    if (slide.subtitle) inner.append(element('p', 'bee-slide__subtitle', slide.subtitle));

    for (const paragraph of slide.body ?? []) {
      inner.append(element('p', 'bee-slide__text', paragraph));
    }

    if (slide.points?.length) {
      const list = element('ol', 'bee-slide__points');
      for (const point of slide.points) {
        const item = document.createElement('li');
        item.append(element('span', 'bee-slide__point-label', point.label));
        item.append(element('span', 'bee-slide__point-text', point.text));
        list.append(item);
      }
      inner.append(list);
    }

    if (slide.figure) {
      const figure = element('figure', 'bee-slide__figure');
      figure.append(element('span', 'bee-slide__figure-value', slide.figure.value));
      figure.append(element('figcaption', 'bee-slide__figure-label', slide.figure.label));
      inner.append(figure);
    }

    section.append(inner);

    for (const name of slide.decor ?? []) {
      if (!DECOR[name]) continue;
      const image = new Image();
      image.src = DECOR[name];
      image.alt = '';
      image.decoding = 'async';
      image.className = `bee-decorate bee-decorate--${name}`;
      section.append(image);
    }

    host.append(section);
    return section;
  });
}
