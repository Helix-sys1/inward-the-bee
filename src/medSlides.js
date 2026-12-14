import { renderNarrationLayer } from './medNarration.js';
import {
  MED_MODEL_CREDIT,
  MED_REFERENCES,
  MED_SLIDES,
  MED_TRANSITION,
  SHOW_REFERENCE_LIST,
  SHOW_SLIDE_REFERENCES,
} from './content/med-slides.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Turns the slide data into the DOM the Medicine chapter stops on: one
 * <section class="med-section med-slide"> per entry in MED_SLIDES, in order.
 * med.js holds the camera and the joint on the matching beat, so nothing here
 * knows about the 3D.
 *
 * A slide with no words is a stop point with nothing in it yet: the section
 * still exists at its place on the scroll, and its `.med-slide__inner` is the
 * slot Housam's copy drops into.
 *
 * @param {HTMLElement | null} host
 * @param {Array<object>} slides
 * @returns {HTMLElement[]}
 */
export function renderMedSlides(host, slides = MED_SLIDES) {
  if (!host) return [];
  host.textContent = '';

  const sections = slides.map((slide, index) => {
    const section = element('section', 'med-section med-slide');
    section.id = `med-slide-${slide.id || index + 1}`;
    section.setAttribute('aria-label', `Slide ${index + 1} of ${slides.length}`);

    const inner = element('div', 'med-slide__inner');
    inner.dataset.slot = slide.id || String(index + 1);

    if (slide.eyebrow) inner.append(element('p', 'med-slide__eyebrow', slide.eyebrow));
    if (slide.title) inner.append(element('h2', 'med-slide__title', slide.title));
    if (slide.subtitle) inner.append(element('p', 'med-slide__subtitle', slide.subtitle));

    for (const paragraph of slide.body ?? []) {
      inner.append(element('p', 'med-slide__text', paragraph));
    }

    if (slide.terms?.length) {
      const list = element('ul', 'med-slide__terms');
      for (const term of slide.terms) {
        list.append(element('li', 'med-slide__term', term));
      }
      inner.append(list);
    }

    if (slide.points?.length) {
      const list = element('ul', 'med-slide__points');
      for (const point of slide.points) {
        const item = document.createElement('li');
        if (typeof point === 'string') {
          item.append(element('span', 'med-slide__point-text', point));
        } else {
          item.append(element('span', 'med-slide__point-label', point.label));
          item.append(element('span', 'med-slide__point-text', point.text));
        }
        list.append(item);
      }
      inner.append(list);
    }

    if (slide.after) inner.append(element('p', 'med-slide__text med-slide__after', slide.after));

    // The line read aloud while the camera holds on this beat goes in its own
    // fixed layer, below the joint (see medNarration.js), not in the copy
    // column that sits over the anatomy on a phone.

    // The slide's own reference, small and quiet, under the copy.
    if (SHOW_SLIDE_REFERENCES && slide.refs?.length) {
      const block = element('div', 'med-slide__refs');
      for (const reference of slide.refs) block.append(element('p', 'med-slide__ref', reference));
      inner.append(block);
    }

    if (slide.source) inner.append(element('p', 'med-slide__source', slide.source));

    // The end of the chapter: the hand-off to the next speaker, then the
    // references as one small block.
    if (slide.final) {
      if (MED_TRANSITION) inner.append(element('p', 'med-slide__handoff', MED_TRANSITION));
      if (SHOW_REFERENCE_LIST && MED_REFERENCES?.length) {
        const block = element('div', 'med-slide__references');
        block.append(element('p', 'med-slide__references-title', 'References'));
        const list = document.createElement('ol');
        for (const reference of MED_REFERENCES) {
          list.append(element('li', 'med-slide__reference', reference));
        }
        block.append(list);
        inner.append(block);
      }
      if (MED_MODEL_CREDIT) inner.append(element('p', 'med-slide__credit', MED_MODEL_CREDIT));
    }

    if (inner.childElementCount) {
      inner.classList.add('has-copy');
      section.classList.add('has-copy');
    }

    section.append(inner);
    host.append(section);
    return section;
  });

  // One line at a time, in its own layer at the bottom of the frame.
  renderNarrationLayer(document.body, slides);

  return sections;
}
