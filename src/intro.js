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
/* The clip is a 1920x1080 file with a 2.36:1 picture inside its own black
   bars: rows 134 to 946 are picture. Covering the viewport means scaling until
   that picture, not the whole frame, fills the window, then cropping the
   overflow. */
const CLIP = { width: 1920, height: 1080, pictureTop: 134, pictureBottom: 945 };

/* The burned-in subtitle lines are centred and never wider than about 790px of
   the 1920, so the whole line stays on screen as long as the visible window is
   at least this wide. On a tall phone that is the limit on the crop: past it
   the picture keeps its whole subtitle and gives up height instead. */
const SUBTITLE_WIDTH = 1620;

/* Where the faces sit. The people stay on the middle of the picture, so the
   crop is centred there. */
const SUBJECT_Y = 539;

export function startIntro({ src = './intro.mp4', loadTimeout = 9000 } = {}) {
  const overlay = document.createElement('div');
  overlay.className = 'intro';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Opening film');

  const video = document.createElement('video');
  video.className = 'intro__video';
  video.src = src;
  video.playsInline = true;
  // Muted and preloading from the first frame: a browser will buffer a muted
  // video without a gesture, so by the time the reader taps, the film is
  // already in memory and the tap starts it instead of a download. The tap
  // unmutes it.
  video.preload = 'auto';
  video.muted = true;
  video.defaultMuted = true;
  video.controls = false;
  video.disableRemotePlayback = true;
  video.setAttribute('playsinline', '');
  video.setAttribute('preload', 'auto');
  video.setAttribute('muted', '');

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
    // The scale that fills the window, and the largest scale that still shows
    // the whole subtitle line: the smaller of the two wins, so a narrow phone
    // crops the sides less and keeps the words.
    const cover = Math.max(vw / CLIP.width, vh / pictureHeight);
    const subtitleSafe = vw / SUBTITLE_WIDTH;
    const scale = Math.min(cover, subtitleSafe);
    const halfWidth = vw / scale / 2;
    const halfHeight = vh / scale / 2;
    const pictureMidX = CLIP.width / 2;
    const pictureMidY = (CLIP.pictureTop + CLIP.pictureBottom) / 2;
    const cx = halfWidth >= CLIP.width / 2
      ? pictureMidX
      : Math.min(Math.max(pictureMidX, halfWidth), CLIP.width - halfWidth);
    const cy = halfHeight >= pictureHeight / 2
      ? pictureMidY
      : Math.min(Math.max(SUBJECT_Y, CLIP.pictureTop + halfHeight), CLIP.pictureBottom - halfHeight);
    video.style.width = `${CLIP.width * scale}px`;
    video.style.height = `${CLIP.height * scale}px`;
    video.style.left = `${vw / 2 - cx * scale}px`;
    video.style.top = `${vh / 2 - cy * scale}px`;
  };
  layout();
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', layout);

  overlay.append(video, play, skip);
  video.load();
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
    // The film was buffered muted; the tap is the gesture that allows sound.
    video.muted = false;
    video.defaultMuted = false;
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
