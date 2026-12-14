import './intro.css';

/** Fired once the overlay is gone and the page is ready to scroll. */
export const INTRO_DONE = 'intro:done';

/**
 * The clip that opens the site.
 *
 * Browsers will not start a video with sound on their own, so this does not
 * try: the clip sits on black behind one clear tap-to-play button, and the
 * first tap starts it with sound. When it ends (or the reader skips it) the
 * overlay fades out, the page is put back at the top of the skin entry and the
 * scroll is handed over.
 *
 * If the clip cannot load or the browser refuses to play it, the overlay gets
 * out of the way and the site is simply there.
 *
 * @param {{ src?: string, loadTimeout?: number }} [options]
 */
export function startIntro({ src = './intro.mp4', loadTimeout = 9000 } = {}) {
  const overlay = document.createElement('div');
  overlay.className = 'intro';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Opening film');

  const video = document.createElement('video');
  video.className = 'intro__video';
  video.src = src;
  video.playsInline = true;
  video.preload = 'auto';
  video.controls = false;
  video.setAttribute('playsinline', '');

  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'intro__play';
  play.innerHTML = '<span class="intro__play-icon" aria-hidden="true"></span><span>Play the opening</span>';

  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'intro__skip';
  skip.textContent = 'Skip';

  overlay.append(video, play, skip);
  document.body.append(overlay);
  document.body.classList.add('intro-open');

  let finished = false;
  let timer = null;

  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    try {
      video.pause();
    } catch {
      /* the clip never started */
    }
    overlay.classList.add('is-leaving');
    // Put the page at the top of the skin entry before it can be seen.
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event(INTRO_DONE));
    const remove = () => {
      overlay.remove();
      video.removeAttribute('src');
      video.load();
    };
    window.setTimeout(remove, 800);
  };

  const fail = () => {
    // No clip, no wall: the site opens on its own.
    finish();
  };

  play.addEventListener('click', () => {
    play.classList.add('is-loading');
    video.muted = false;
    video.volume = 1;
    const started = video.play();
    if (started && typeof started.then === 'function') {
      started.then(() => play.remove()).catch(() => {
        // A refused play is not a broken clip: leave the button up so the next
        // tap (a real one, which the browser accepts) starts it.
        play.classList.remove('is-loading');
      });
    }
  });

  skip.addEventListener('click', finish);
  video.addEventListener('ended', finish);
  video.addEventListener('error', fail);
  window.addEventListener('keydown', (event) => {
    if (finished) return;
    if (event.key === 'Escape') finish();
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      play.click();
    }
  });

  // A clip that never becomes playable must not hold the site hostage.
  timer = window.setTimeout(() => {
    if (video.readyState < 2 && !finished) fail();
  }, loadTimeout);

  video.addEventListener('canplay', () => clearTimeout(timer), { once: true });

  return { finish };
}
