// Locally synthesized river wash and distant bamboo chimes.
let audio;

function ambience() {
  const ctx = new AudioContext();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 9, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const stream = ctx.createBufferSource();
  stream.buffer = buffer;
  stream.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.frequency.value = 570;
  const volume = ctx.createGain();
  volume.gain.value = .095;
  stream.connect(filter).connect(volume).connect(ctx.destination);
  stream.start();
  const swell = ctx.createOscillator();
  swell.frequency.value = .14;
  const depth = ctx.createGain();
  depth.gain.value = 185;
  swell.connect(depth).connect(filter.frequency);
  swell.start();

  function chime() {
    if (ctx.state !== 'suspended') {
      const note = ctx.createOscillator();
      const envelope = ctx.createGain();
      const t = ctx.currentTime;
      note.frequency.value = [392, 440, 523, 587, 659, 784][Math.floor(Math.random() * 6)];
      envelope.gain.setValueAtTime(0, t);
      envelope.gain.linearRampToValueAtTime(.018, t + .035);
      envelope.gain.exponentialRampToValueAtTime(.0001, t + 3.3);
      note.connect(envelope).connect(ctx.destination);
      note.start(t);
      note.stop(t + 3.4);
    }
    setTimeout(chime, 650 + Math.random() ** 2 * 5300);
  }
  setTimeout(chime, 250);
  return ctx;
}

export async function toggleSound() {
  const button = this;
  audio ??= ambience();
  if (button.ariaPressed === 'true') await audio.suspend();
  else await audio.resume();
  button.ariaPressed = String(audio.state === 'running');
}
