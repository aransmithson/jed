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

  let level = 0, source, loading = false, offset = 0, startedAt = 0;
  let stopTimer, retryTimer;

  async function startTrack() {
    if (!level || source || loading || retryTimer) return;
    loading = true;
    try {
      const response = await fetch(new URL('./high-smoke.mp3', import.meta.url));
      if (!response.ok) throw new Error('High Smoke: HTTP ' + response.status);
      const bytes = await response.arrayBuffer();
      if (!level) return;
      const buffer = await context.decodeAudioData(bytes);
      if (!level) return;
      const voice = context.createBufferSource();
      voice.buffer = buffer;
      voice.loop = true;
      voice.connect(room);
      startedAt = context.currentTime;
      voice.start(startedAt, offset % buffer.duration);
      source = voice;
    } catch (error) {
      console.warn('Club track unavailable:', error);
      if (level) retryTimer = setTimeout(() => { retryTimer = null; startTrack(); }, 10000);
    } finally {
      loading = false;
    }
  }

  function stopTrack() {
    if (!source || level) return;
    offset = (offset + context.currentTime - startedAt) % source.buffer.duration;
    source.stop();
    source.disconnect();
    source = null;
  }

  function setLevel(amount) {
    if (amount === level) return;
    level = amount;
    const now = context.currentTime;
    volume.gain.setTargetAtTime(.52 * level, now, .15);
    // The bass carries up the stairs before the rest of the mix.
    room.frequency.setTargetAtTime(280 + 18500 * level ** 2, now, .17);
    clearTimeout(stopTimer);
    if (level) startTrack();
    else {
      clearTimeout(retryTimer);
      retryTimer = null;
      // Let the fade finish, then release the decoded song until the next visit.
      stopTimer = setTimeout(stopTrack, 900);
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
    } else if (kind === 'spark') {
      brush(master,t,4600,1.6,.043,2300);
      tone(master,t+.016,null,850,.036,.038,370);
      brush(master,t+.035,3600,.32,.145,1700);
    } else if (kind === 'cough') {
      // A short glottal onset under two bands of breath, followed by a rough tail.
      tone(master,t,null,149,.092,.15,85);
      brush(master,t,1430,2.25,.11,720);
      brush(master,t+.041,690,1.80,.18,460);
      brush(master,t+.13,1940,.52,.12,1250);
    } else if (kind === 'exhale') {
      brush(master,t,1530,.83,.88,630);
    } else if (kind === 'bubbles' || kind === 'draw') {
      brush(master,t+.12,650,.33,.76,2600);
      for (let i=0; i<12; i++) {
        const f = 190 + Math.random()*460;
        tone(master,t+.14+i*.055+Math.random()*.03,null,f,.074,.115,f*1.85);
      }
      if(kind==='bubbles')brush(master,t+.83,1650,.32,.57,640);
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
