import './closing.css';

/**
 * The close of the site: one full-screen thank you after the temple.
 *
 * The type and the warm glow arrive once the section is actually on screen,
 * so the page ends on a beat rather than on a page that was already finished
 * when it was reached. Nothing is fetched and nothing moves unless the reader
 * has motion turned on (the stylesheet handles reduced motion).
 */
export function initClosing() {
  const section = document.querySelector('#closing');
  if (!section) return;

  if (!('IntersectionObserver' in window)) {
    section.classList.add('is-in');
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        section.classList.add('is-in');
        observer.disconnect();
      }
    },
    { threshold: 0.5 },
  );
  observer.observe(section);
}
