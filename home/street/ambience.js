export function makeAmbience() {
  let context;
  let level;
  let outdoor;
  let indoor;
  let enabled = false;
  let inside = false;

  function noise(seconds) {
    const frames = Math.ceil(context.sampleRate * seconds);
    const buffer = context.createBuffer(2, frames, context.sampleRate);
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      const samples = buffer.getChannelData(channel);
      for (let i = 0; i < frames; i++) samples[i] = Math.random() * 2 - 1;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    return source;
  }

  function gain(volume, output) {
    const node = context.createGain();
    node.gain.value = volume;
    node.connect(output);
    return node;
  }

  function filtered(source, frequency, volume, output) {
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    source.connect(filter);
    filter.connect(gain(volume, output));
    source.start();
  }

  function initialise() {
    context = new AudioContext();
    level = gain(0, context.destination);
    outdoor = gain(1, level);
    indoor = gain(0, level);
    filtered(noise(5), 900, .19, outdoor);
    filtered(noise(8), 92, .23, outdoor);
    filtered(noise(4), 180, .11, indoor);
    // A quiet two-bar attract-mode arpeggio, baked once rather than scheduled on timers.
    const step = .19;
    const notes = [50, 57, 62, 65, 69, 65, 62, 57, 46, 53, 58, 62, 65, 62, 58, 53];
    const pulse = context.createBuffer(1, Math.ceil(notes.length * step * context.sampleRate), context.sampleRate);
    const samples = pulse.getChannelData(0);
    notes.forEach((note, i) => {
      const hz = 440 * 2 ** ((note - 69) / 12);
      const start = Math.round(i * step * context.sampleRate);
      const end = Math.min(samples.length, start + Math.floor(.17 * context.sampleRate));
      for (let n = start; n < end; n++) {
        const t = (n - start) / context.sampleRate;
        const env = Math.min(1, t / .007) * Math.exp(-t * 33);
        const phase = t * hz * Math.PI * 2;
        samples[n] = env * (Math.sin(phase) + .22 * Math.sin(phase * 3));
      }
    });
    const synth = context.createBufferSource();
    synth.buffer = pulse;
    synth.loop = true;
    synth.connect(gain(.054, indoor));
    synth.start();
    for (const [frequency, volume] of [[130.81, .009], [196, .0045], [261.63, .0025]]) {
      const oscillator = context.createOscillator();
      oscillator.frequency.value = frequency;
      oscillator.connect(gain(volume, indoor));
      oscillator.start();
    }
  }

  function setLocation(next) {
    if (next === inside && context) return;
    inside = next;
    if (!context) return;
    outdoor.gain.setTargetAtTime(inside ? .15 : 1, context.currentTime, .24);
    indoor.gain.setTargetAtTime(inside ? 1 : 0, context.currentTime, .24);
  }

  return {
    async toggle(nextInside) {
      if (!context) initialise();
      await context.resume();
      enabled = !enabled;
      const now = context.currentTime;
      level.gain.setTargetAtTime(enabled ? .48 : 0, now, .12);
      inside = !nextInside;
      setLocation(nextInside);
      return enabled;
    },
    setLocation,
  };
}
