import './closing.css';

/**
 * The close of the site: one full-screen thank you after the temple.
 *
 * The type and the warm glow arrive once the section is actually on screen,
 * so the page ends on a beat rather than on a page that was already finished
 * when it was reached. Nothing is fetched, and the stylesheet leaves it still
 * when the reader has reduced motion on.
 *
 * The check is a plain measurement rather than an IntersectionObserver: the
 * page is scrolled by Lenis on the window, so scroll events are the one signal
 * that is certain to fire here. A short interval covers the first arrival in
 * case a single event lands before the new position has been laid out.
 */
export function initClosing() {
  const section = document.querySelector('#closing');
  if (!section) return;

  const body = document.body;
  let revealed = false;
  let timer = 0;

  function check() {
    const rect = section.getBoundingClientRect();
    const viewport = window.innerHeight || document.documentElement.clientHeight;
    const visible = Math.min(rect.bottom, viewport) - Math.max(rect.top, 0);
    const onScreen = rect.height > 0 && visible > rect.height * 0.34;

    // Once the beat has played it stays played; the body flag follows the
    // section, so the journey's scale ladder comes back if the reader scrolls
    // up out of the close.
    if (onScreen && !revealed) {
      revealed = true;
      section.classList.add('is-in');
      window.clearInterval(timer);
    }
    body.classList.toggle('is-closing', onScreen);
  }

  window.addEventListener('scroll', check, { passive: true });
  window.addEventListener('resize', check);
  timer = window.setInterval(check, 400);
  check();
}
