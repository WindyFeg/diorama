import { toggleSound } from './sound.js';

export function environmentControls() {
  const pause = document.querySelector('#pause');
  const fullscreen = document.querySelector('#fullscreen');
  const modes = document.querySelectorAll('.modes button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { reduced, paused:reduced, mode:0 };
  modes.forEach((button, i) => button.onclick = () => {
    state.mode = i;
    modes.forEach((b, n) => b.ariaPressed = String(i === n));
  });
  function setPaused(paused) {
    state.paused = paused;
    pause.ariaPressed = String(paused);
    pause.title = paused ? 'Resume motion' : 'Pause motion';
  }
  setPaused(reduced);
  pause.onclick = () => setPaused(!state.paused);
  document.querySelector('#sound').onclick = toggleSound;
  if (!document.fullscreenEnabled) fullscreen.style.display = 'none';
  fullscreen.onclick = () => document.fullscreenElement ?
    document.exitFullscreen() : document.documentElement.requestFullscreen();
  document.onfullscreenchange = () => fullscreen.ariaPressed = String(!!document.fullscreenElement);
  return state;
}
