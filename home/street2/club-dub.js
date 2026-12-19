// "Down the Steps" — an original 72 BPM one-drop. Times in the charts are
// sixteenths; triples are [entrance, MIDI note, length]. Leave space on 3
// for the kick and cross-stick, and let the tape answer the melodica.
const step = 60 / 72 / 4;
const hz = note => 440 * 2 ** ((note - 69) / 12);
const am = [60,64,67,71], dm = [57,60,64,65];
const changes = [am, am, dm, dm, am, [59,62,64,67], [57,60,64,69], [59,62,64,68]];
const bass = [
  [[0,33,4],[5,33,2],[9,40,2],[12,43,1],[14,40,2]],
  [[1,33,5],[7,36,1],[10,33,2],[13,36,1],[14,37,2]],
  [[0,38,4],[6,33,2],[9,38,3],[14,41,2]],
  [[0,38,3],[4,38,2],[7,33,1],[10,36,2],[13,35,2]],
  [[0,33,5],[6,40,1],[9,45,2],[12,40,2],[15,33,1]],
  [[0,31,4],[5,31,2],[10,38,2],[13,35,1],[14,31,2]],
  [[0,29,5],[6,36,2],[9,41,3],[14,36,2]],
  [[0,28,3],[4,35,2],[7,40,1],[10,35,2],[13,31,1],[14,32,2]]
];
const reed = [
  [[10,76,2],[13,79,1],[14,76,2]], [[1,72,4],[7,71,1],[9,69,4]],
  [], [[4,69,2],[6,72,3],[10,74,4]],
  [[1,76,5]], [[9,71,2],[12,74,1],[14,71,2]],
  [[0,69,4],[6,67,2],[9,64,3]], [[4,68,2],[7,71,3]]
];

export function makeClubDub(context, master, noise) {
  function gain(value, bus) {
    const node = context.createGain();
    node.gain.value = value;
    node.connect(bus);
    return node;
  }
  const volume = gain(0, master);
  const room = context.createBiquadFilter();
  room.type = 'lowpass'; room.Q.value = .1; room.connect(volume);
  function pan(side) {
    const node = context.createStereoPanner();
    node.pan.value = side;
    node.connect(room);
    return node;
  }
  // Three progressively darker, alternating tape heads. No feedback loop
  // or running oscillator is left processing after the player leaves.
  const send = context.createGain();
  let previous = send;
  for (const side of [.52,-.46,.34]) {
    const delay = context.createDelay(1), tape = context.createBiquadFilter();
    delay.delayTime.value = step * 3;
    tape.frequency.value = 2050;
    previous.connect(delay); delay.connect(tape);
    previous = gain(.47, pan(side));
    tape.connect(previous);
  }
  const upstroke = pan(-.27), keys = pan(.27), lead = pan(-.08), stick = pan(.08);
  lead.connect(send);
  stick.connect(gain(.39, send));
  const thrown = gain(1, upstroke);
  thrown.connect(send);

  function wave(...partials) {
    return context.createPeriodicWave(new Float32Array(partials.length + 1), new Float32Array([0,...partials]));
  }
  const string = wave(1,.42,.21,.09,.05,.03);
  const pick = wave(1,.77,.45,.24,.31,.1,.11,.08,.02,.04);
  const organ = wave(1,.64,.04,.31,.02,.09);
  const melodica = wave(1,.55,.29,.18,.13,.06,.04);

  function envelope(bus, t, level, length, attack, hold) {
    const amp = gain(0, bus);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(level, t + attack);
    if (hold) amp.gain.linearRampToValueAtTime(level * .72, t + hold);
    amp.gain.exponentialRampToValueAtTime(.00001, t + length);
    return amp;
  }
  function tone(bus, t, shape, pitch, level, length, end = pitch, attack = .003, hold = 0) {
    const voice = context.createOscillator();
    if (shape) voice.setPeriodicWave(shape);
    voice.frequency.setValueAtTime(pitch, t);
    if (end !== pitch) voice.frequency.exponentialRampToValueAtTime(end, t + Math.min(.083, length * .65));
    const amp = envelope(bus, t, level, length, attack, hold);
    voice.connect(amp);
    voice.onended = () => { voice.disconnect(); amp.disconnect(); };
    voice.start(t); voice.stop(t + length);
    return voice;
  }
  function brush(bus, t, pitch, level, length, end = pitch) {
    const source = context.createBufferSource(), band = context.createBiquadFilter();
    source.buffer = noise;
    band.type = 'bandpass'; band.Q.value = .89;
    band.frequency.setValueAtTime(pitch, t);
    band.frequency.exponentialRampToValueAtTime(end, t + length);
    const amp = envelope(bus, t, level, length, .003, length * .16);
    source.connect(band); band.connect(amp);
    source.onended = () => { source.disconnect(); band.disconnect(); amp.disconnect(); };
    source.start(t, Math.random() * 3, length);
  }
  function rim(t, strength) {
    tone(stick,t,null,448,.078*strength,.18,411);
    tone(stick,t,null,944,.045*strength,.125,905);
    brush(stick,t,2350,.83*strength,.15);
  }

  function groove(index, t) {
    const i = index % 16, bar = Math.floor(index / 16) % 32, part = bar % 8;
    const stripped = bar >= 24 && bar < 28;
    const tag = part === 7;
    const touch = .91 + Math.random() * .16;
    if (i === 8 || (tag && i === 14)) {
      tone(room,t,null,122,i === 8 ? .21 : .115,.55,49);
      brush(room,t,1100,.27,.065);
    }
    if (i === 8) rim(t+.014, touch);
    if (tag && (i === 11 || i === 13)) rim(t, i === 11 ? .31 : .56);
    if (!stripped || i % 4 === 2) {
      const open = i === 14 && part % 2 === 1;
      brush(room,t,open ? 6700 : 8100,(i % 4 === 2 ? .58 : i % 2 ? .13 : .34)*touch,open ? .32 : .105);
    }
    for (const [at, note, slots] of bass[part]) {
      if (i !== at || (bar === 31 && i >= 7)) continue;
      const f = hz(note), length = slots * step;
      tone(room,t+.012,string,f*1.036,.208*touch,length,f,.009,length-.112);
    }
    const chop = i % 4 === 2;
    const bubble = (i % 4 === 1 || i === 7 || i === 15) && bar >= 2 && !stripped;
    if ((chop || bubble) && (!stripped || i === 6) && !(tag && i > 8)) {
      const bus = bubble ? keys : i === 6 && (stripped || part === 3) ? thrown : upstroke;
      changes[part].forEach((note,k) => {
        const f = hz(bubble ? note-12 : note);
        if (bubble) tone(bus,t,organ,f,.016*touch,.15,f,.009,.035);
        else tone(bus,t+.012+.005*k,pick,f*1.007,.037*touch,.23,f,.002,.054);
      });
      if (chop) brush(bus,t+.01,3900,.29,.087);
    }
    if (bar < 8 || (bar >= 16 && bar < 24)) {
      for (const [at, note, slots] of reed[part]) {
        if (i !== at) continue;
        const f = hz(note), length = slots * step;
        const voice = tone(lead,t,melodica,f*.974,.067*touch,length,f,.043,length-.117);
        voice.detune.setValueAtTime(0,t+.1);
        for (let n=2; n*.1<length; n++) voice.detune.linearRampToValueAtTime(n%2 ? 7 : -7,t+n*.1);
      }
    } else if (!stripped && part % 2 === 1 && (i === 5 || i === 12 || i === 14)) {
      // A hand-drum answer in the instrumental break.
      const pitch = i === 14 ? 162 : 217;
      tone(keys,t,string,pitch*1.14,.066*touch,.32,pitch);
      brush(keys,t,1350,.45,.083);
    }
  }

  // Schedule against the audio clock, never against rendering FPS. A long
  // stall skips missed beats instead of playing a backlog all at once.
  let next = 0, index = 0, timer, level = 0;
  function queue() {
    const now = context.currentTime;
    if (next < now) {
      const skipped = Math.ceil((now - next) / step);
      index += skipped; next += skipped * step;
    }
    while (next < now + .55) {
      groove(index, next + (index % 2 ? .023 : 0));
      index++; next += step;
    }
  }
  function setLevel(amount) {
    if (amount === level) return;
    level = amount;
    const now = context.currentTime;
    volume.gain.setTargetAtTime(amount, now, .15);
    // Bass carries up the stairs before the treble comes into focus.
    room.frequency.setTargetAtTime(280 + 11200 * amount ** 2, now, .17);
    if (amount && !timer) {
      next = Math.max(next, now + .025);
      queue();
      timer = setInterval(queue, 110);
    } else if (!amount) {
      clearInterval(timer); timer = null;
    }
  }

  function sound(kind) {
    const t = context.currentTime + .008;
    if (kind === 'switch') {
      brush(master,t,3700,1.45,.052);
      tone(master,t+.024,null,366,.094,.16,151);
      brush(master,t+.027,1100,1.3,.09);
    } else if (kind === 'grind') {
      for (let i=0; i<3; i++) {
        const at = t + i*.21;
        brush(master,at,790,1.02,.24,2700);
        for (let j=0; j<5; j++) brush(master,at+j*.032,2100+Math.random()*1700,.68,.042);
      }
    } else if (kind === 'pack') {
      brush(master,t,3500,.75,.21,800);
      brush(master,t+.11,2200,.74,.15);
      tone(master,t+.15,null,370,.078,.15,220);
    } else if (kind === 'bubbles') {
      brush(master,t+.12,650,.33,.76,2600);
      for (let i=0; i<12; i++) {
        const f = 190 + Math.random()*460;
        tone(master,t+.14+i*.055+Math.random()*.03,null,f,.074,.115,f*1.85);
      }
      brush(master,t+.83,1650,.32,.57,640);
    } else if (kind === 'coins') {
      for (const [delay, f] of [[0,1850],[.073,2440],[.17,2050]]) {
        brush(master,t+delay,3300,.87,.064);
        tone(master,t+delay,null,f,.045,.31);
        tone(master,t+delay,null,f*1.59,.028,.19);
      }
    }
  }
  return { setLevel, sound };
}
