export function makeAmbience() {
  let context;
  let level;
  let outdoor;
  let indoor;
  let enabled = false;
  let inside = false;
  let quiet = false;
  let retreatLevel;
  let playingVideo = false;
  const recordings = new Map();
  const banks = [];
  let lastX, lastZ, lastYaw;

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
    retreatLevel=gain(0,context.destination);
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
    // Back-room drum machine: kick sweep, noise snare and gated hats under the synth.
    const beat = .38;
    const drums = context.createBuffer(1, Math.round(context.sampleRate * beat * 16), context.sampleRate);
    const track = drums.getChannelData(0);
    let hiss = 0;
    for(let i=0;i<track.length;i++){
      const time=i/context.sampleRate, count=Math.floor(time/beat), t=time%beat, hat=time%(beat/2);
      const white=Math.random()*2-1, high=white-hiss; hiss=white;
      const kick=count%2===0 ? Math.sin(2*Math.PI*(48*t+3.6*(1-Math.exp(-t*32))))*Math.exp(-t*20) : 0;
      const snare=count%4===2 ? .40*white*Math.exp(-t*22) : 0;
      const bass=[98,98,82.41,87.31][Math.floor(count/4)];
      track[i]=.37*kick+snare+.08*high*Math.exp(-hat*74)+.23*Math.sin(2*Math.PI*bass*t)*Math.min(1,t/.012)*Math.exp(-t*8);
    }
    loop(drums, gain(.14, indoor));
    // Different-length attract loops drift across the stereo field as the player turns.
    for(const [x,z,period,base,steps] of [
      [-4.4,-2.1,8.9,330,[0,7,12,19]], [4.4,-4.6,11.7,247,[12,7,3,0]],
      [-4.4,-6.4,14.3,196,[0,12,7,15,12]],
    ]){
      const buffer=context.createBuffer(1,Math.ceil(22050*period),22050);
      const data=buffer.getChannelData(0);
      steps.forEach((pitch,n)=>{
        const hz=base*2**(pitch/12), start=Math.floor((1.2+n*.125)*22050);
        for(let k=0;k<4100;k++){
          const t=k/22050, phase=t*hz*2*Math.PI;
          data[start+k]+=.45*Math.min(1,t/.007)*Math.exp(-t*25)*(Math.sin(phase)+.25*Math.sin(3*phase));
        }
      });
      const pan=context.createStereoPanner(); pan.connect(indoor);
      const volume=gain(.045,pan);loop(buffer,volume);
      banks.push({x,z,pan,volume});
    }
    for (const [frequency, volume] of [[130.81, .009], [196, .0045], [261.63, .0025]]) {
      const oscillator = context.createOscillator();
      oscillator.frequency.value = frequency;
      oscillator.connect(gain(volume, indoor));
      oscillator.start();
    }
  }

  function loop(buffer, output) {
    const source=context.createBufferSource();
    source.buffer=buffer;source.loop=true;source.connect(output);source.start();
  }

  // CC0 field recordings, trimmed and crossfaded for looping:
  // sonicalypse — https://freesound.org/people/sonicalypse/sounds/733004/
  // SoundsLikeYukon — https://freesound.org/people/SoundsLikeYukon/sounds/758708/
  async function loadRecording(name, volume) {
    if (recordings.has(name)) return;
    const channel = gain(volume, retreatLevel);
    recordings.set(name, channel);
    try {
      const response = await fetch(new URL('./audio/' + name + '.mp3', import.meta.url));
      if (!response.ok) throw new Error('Recording unavailable: ' + name);
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      loop(buffer, channel);
    } catch (error) {
      channel.disconnect();
      recordings.delete(name);
      console.warn('Could not load lounge recording', name, error);
    }
  }

  function mixRoom() {
    if (!context) return;
    if (enabled && quiet) {
      loadRecording('evening-creek', .74);
      loadRecording('marsh-lake', .40);
    }
    level.gain.setTargetAtTime(enabled && !quiet ? .48 : 0, context.currentTime, .23);
    retreatLevel.gain.setTargetAtTime(enabled && quiet && !playingVideo ? .78 : 0,
      context.currentTime, playingVideo || !enabled ? .09 : .42);
  }

  function position(x,z,yaw) {
    setLocation(z<1.65);
    if (!enabled || !context || (x === lastX && z === lastZ && yaw === lastYaw)) return;
    lastX = x; lastZ = z; lastYaw = yaw;
    if (quiet) {
      const depth = Math.min(1, Math.max(0, (-z - 10) / 11));
      recordings.get('evening-creek')?.gain.setTargetAtTime(.74 - .46 * depth, context.currentTime, .65);
      recordings.get('marsh-lake')?.gain.setTargetAtTime(.40 + .42 * depth, context.currentTime, .65);
    }
    for(const bank of banks) {
      const dx=bank.x-x, dz=bank.z-z, d=Math.max(.8,Math.hypot(dx,dz));
      const side=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/d;
      bank.pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,side))*.85,context.currentTime,.14);
      bank.volume.gain.setTargetAtTime(.20/(1+d*.52),context.currentTime,.18);
    }
  }

  function coinSound(cashier) {
    if(!enabled || !context) return;
    const strikes=cashier ? [[0,890],[.10,1330],[.19,1046],[.29,1568]] : [[0,1740],[.048,2300],[.13,205],[.22,988],[.31,1480]];
    ring(strikes);
  }

  function ring(strikes) {
    for(const [delay,hz] of strikes){
      const time=context.currentTime+delay;
      const tone=context.createOscillator(), env=context.createGain();
      tone.type=hz<300?'triangle':'sine';tone.frequency.setValueAtTime(hz,time);
      tone.frequency.exponentialRampToValueAtTime(hz*.89,time+.13);
      env.gain.setValueAtTime(.001,time); env.gain.exponentialRampToValueAtTime(.15,time+.005);
      env.gain.exponentialRampToValueAtTime(.001,time+.18);
      tone.connect(env);env.connect(level);tone.start(time);tone.stop(time+.20);
      tone.onended=()=>{tone.disconnect();env.disconnect();};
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
      mixRoom();
      inside = !nextInside;
      setLocation(nextInside);
      return enabled;
    },
    setQuiet(next) {
      if (quiet === next) return;
      quiet=next;
      mixRoom();
    },
    podAudio(playing) {
      if (playing === playingVideo) return;
      playingVideo = playing;
      mixRoom();
    },
    position, coinSound,
    tokenTap(index) {
      if(enabled && context) ring([[0,1510+index*53],[.028,2140+index*41]]);
    },
  };
}
