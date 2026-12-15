import './closing.css';

/**
 * The close of the site: his end card, after the temple.
 *
 * The film is the last thing on the page. Browsers will not start a video with
 * sound on their own, so this does not try: the clip sits on black behind one
 * clear play button, and the tap starts it with its own audio, untouched. When
 * it ends the page simply stays where it is, on the last frame, with the button
 * back so the reader can watch it again. Nothing navigates and nothing scrolls
 * itself, so the reader is never taken out of the page.
 *
 * The section is revealed once it is actually on screen, so the page ends on a
 * beat rather than on a page that was already finished when it was reached.
 * The check is a plain measurement rather than an IntersectionObserver: the
 * page is scrolled by Lenis on the window, so scroll events are the one signal
 * that is certain to fire here.
 *
 * @param {{ src?: string, onSoundChange?: (playing: boolean) => void }} [options]
 *   onSoundChange lets the page quieten its own soundscape while the clip's
 *   audio is playing, so the clip is heard clearly.
 */
export function initClosing({ src = './closing.mp4', onSoundChange } = {}) {
  const section = document.querySelector('#closing');
  if (!section) return;

  const stage = section.querySelector('#closing-film') ?? section;

  const video = document.createElement('video');
  video.className = 'closing__video';
  video.src = src;
  video.playsInline = true;
  video.controls = false;
  video.disableRemotePlayback = true;
  // Buffered from the start so the tap is instant when the reader reaches the
  // close: there is a whole journey between page load and this section, which
  // is time for the file to arrive. The element keeps the file's own aspect
  // ratio, so a longer merged film can replace this one with no code change.
  video.preload = 'auto';
  video.setAttribute('playsinline', '');
  video.setAttribute('preload', 'auto');
  // Never muted and never started by the page. The clip's own audio is the
  // point, and only a real tap may start it with sound.
  video.setAttribute('aria-label', 'The end: thank you for watching');

  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'closing__play';
  const icon = document.createElement('span');
  icon.className = 'closing__play-icon';
  icon.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.textContent = 'Play the ending';
  play.append(icon, label);

  stage.append(video);
  section.append(play);

  const start = () => {
    play.classList.add('is-loading');
    const started = video.play();
    if (!started || typeof started.then !== 'function') return;
    started.then(() => {
      play.classList.remove('is-loading');
      play.classList.add('is-hidden');
      onSoundChange?.(true);
    }).catch(() => {
      // A refused play is not a broken clip: leave the button up so the next
      // tap, a real one, starts it.
      play.classList.remove('is-loading');
    });
  };

  play.addEventListener('click', () => {
    // Replay from the top rather than leaving the reader on the last frame.
    if (video.ended || (video.duration && video.currentTime >= video.duration - 0.05)) {
      video.currentTime = 0;
    }
    start();
  });

  video.addEventListener('ended', () => {
    label.textContent = 'Play again';
    play.classList.remove('is-hidden');
    onSoundChange?.(false);
  });

  video.addEventListener('error', () => {
    // No film, no dead frame: the section stands empty rather than broken.
    play.classList.add('is-hidden');
    stage.classList.add('is-missing');
  });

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
