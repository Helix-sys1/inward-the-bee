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
const CLIP = { width: 720, height: 1280, pictureTop: 243, pictureBottom: 1037 };

/* Where the faces sit in the frame. The clip is one continuous shot of a
   hospital corridor and the people in it stay on the middle of the picture,
   a little above its centre, so a crop centred here keeps every face in
   shot at both a wide window and a phone. */
const SUBJECT_Y = 585;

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

  /* Cover the viewport with the picture, edge to edge.

     The file is 720x1280 and the film inside it is letterboxed by whatever
     recorded it: rows 243 to 1037 are picture, the rest is its own black. So
     the scale is the one that makes that picture, not the whole frame, fill
     the window; whatever spills over the edges is cropped, which is what
     cover means here. The crop window is placed on the subject and clamped so
     it can never reach the baked-in bars. */
  const layout = () => {
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    if (!vw || !vh) return;
    const pictureHeight = CLIP.pictureBottom - CLIP.pictureTop;
    const scale = Math.max(vw / CLIP.width, vh / pictureHeight);
    const halfWidth = vw / scale / 2;
    const halfHeight = vh / scale / 2;
    const cx = Math.min(Math.max(CLIP.width / 2, halfWidth), CLIP.width - halfWidth);
    const cy = Math.min(Math.max(SUBJECT_Y, CLIP.pictureTop + halfHeight), CLIP.pictureBottom - halfHeight);
    video.style.width = `${CLIP.width * scale}px`;
    video.style.height = `${CLIP.height * scale}px`;
    video.style.left = `${vw / 2 - cx * scale}px`;
    video.style.top = `${vh / 2 - cy * scale}px`;
  };
  layout();
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', layout);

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
      window.removeEventListener('resize', layout);
      window.removeEventListener('orientationchange', layout);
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
