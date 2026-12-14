import { describe, expect, it } from 'vitest';
import { PHILOSOPHY_SLIDES } from '../src/content/philosophy-slides.js';

const text = (slide) => [
  slide.eyebrow,
  slide.title,
  slide.subtitle,
  ...(slide.body ?? []),
  ...(slide.points ?? []).flatMap((point) => [point.label, point.text]),
  slide.quote?.text,
  slide.quote?.source,
].filter(Boolean).join(' ');

describe('philosophy chapter content (src/content/philosophy-slides.js)', () => {
  it('has slides with unique ids and a title each', () => {
    expect(PHILOSOPHY_SLIDES.length).toBeGreaterThan(0);
    const ids = PHILOSOPHY_SLIDES.map((slide) => slide.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const slide of PHILOSOPHY_SLIDES) {
      expect(slide.id, 'slide id').toMatch(/^[a-z0-9-]+$/);
      expect(slide.title.length, `${slide.id} title`).toBeGreaterThan(0);
    }
  });

  it('says something on every slide', () => {
    for (const slide of PHILOSOPHY_SLIDES) {
      const body = (slide.body ?? []).length + (slide.points ?? []).length + (slide.quote ? 1 : 0);
      expect(body, `${slide.id} has no content`).toBeGreaterThan(0);
    }
  });

  it('shows no references anywhere in the chapter', () => {
    for (const slide of PHILOSOPHY_SLIDES) {
      expect(text(slide), `${slide.id} mentions references`).not.toMatch(/\breferences\b|\bdoi\b|et al\.|https?:\/\//i);
    }
  });
});
