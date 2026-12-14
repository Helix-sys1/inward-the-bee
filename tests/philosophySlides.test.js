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

  it('shows a source line only where one belongs, and no links anywhere', () => {
    const [first, second, third] = PHILOSOPHY_SLIDES;
    expect(first.source).toBe('Source: Cassell, E. J. (1982)');
    expect(second.source).toBe('Source: World Medical Association (2017).');
    expect(third.source).toBeUndefined();
    for (const slide of PHILOSOPHY_SLIDES) {
      expect(text(slide), `${slide.id} has a link`).not.toMatch(/https?:\/\//i);
      expect(slide.source ?? '', `${slide.id} source has a link`).not.toMatch(/https?:\/\//i);
    }
  });
});
