// A small, entirely synthesized soundscape. The context is created on user gesture.
export function createSound() {
  const audio = new AudioContext();
  const master = audio.createGain();
  master.gain.value = 0;
  master.connect(audio.destination);

  const noise = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  function noiseLayer(type, frequency, gain) {
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const level = audio.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = type;
    filter.frequency.value = frequency;
    level.gain.value = gain;
    source.connect(filter).connect(level).connect(master);
    source.start();
    return level.gain;
  }

  const wind = noiseLayer('lowpass', 700, 0.18);
  const insects = noiseLayer('bandpass', 3700, 0);
  const reverb = audio.createConvolver();
  const impulse = audio.createBuffer(2, audio.sampleRate * 2, audio.sampleRate);
  for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
    const samples = impulse.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 3;
    }
  }
  reverb.buffer = impulse;
  const wet = audio.createGain();
  wet.gain.value = 0.16;
  reverb.connect(wet).connect(master);

  const random = (min, max) => min + Math.random() * (max - min);
  let enabled = false;
  let timer;
  let suspendTimer;
  let gustAt = 0;
  let insectAt = 0;
  let birdAt = 0;
  let noteAt = 0;

  function bird(time) {
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    const pan = audio.createStereoPanner();
    const duration = random(0.12, 0.28);
    const pitch = random(950, 1700);
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(pitch, time);
    oscillator.frequency.exponentialRampToValueAtTime(pitch * random(0.75, 1.25), time + duration);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(random(0.008, 0.016), time + 0.035);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    pan.pan.value = random(-0.85, 0.85);
    oscillator.connect(envelope).connect(pan).connect(master);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.01);
  }

  function note(time) {
    const pitches = [261.63, 293.66, 349.23, 392, 440, 523.25];
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = pitches[Math.floor(Math.random() * pitches.length)];
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(random(0.008, 0.014), time + 0.025);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + 1.8);
    oscillator.connect(envelope);
    envelope.connect(master);
    envelope.connect(reverb);
    oscillator.start(time);
    oscillator.stop(time + 1.85);
  }

  function schedule() {
    if (!enabled) return;
    const now = audio.currentTime;
    if (now >= gustAt) {
      const duration = random(2.5, 5);
      wind.setTargetAtTime(random(0.12, 0.32), now, duration / 3);
      gustAt = now + duration;
    }
    if (now >= insectAt) {
      const duration = random(0.8, 2.2);
      insects.cancelScheduledValues(now);
      insects.setValueAtTime(0, now);
      insects.linearRampToValueAtTime(random(0.025, 0.05), now + 0.25);
      insects.linearRampToValueAtTime(0, now + duration);
      insectAt = now + duration + random(2, 7);
    }
    if (now >= birdAt) {
      bird(now + 0.05);
      birdAt = now + random(14, 28);
    }
    if (now >= noteAt) {
      note(now + 0.05);
      noteAt = now + random(4, 9);
    }
    timer = setTimeout(schedule, 500);
  }

  return {
    toggle(on) {
      enabled = Boolean(on);
      clearTimeout(timer);
      clearTimeout(suspendTimer);
      const now = audio.currentTime;
      // Firefox has no cancelAndHoldAtTime; pin the current value by hand there.
      if (master.gain.cancelAndHoldAtTime) master.gain.cancelAndHoldAtTime(now);
      else { const v = master.gain.value; master.gain.cancelScheduledValues(now); master.gain.setValueAtTime(v, now); }
      master.gain.linearRampToValueAtTime(enabled ? 1 : 0, now + 1.5);
      if (enabled) {
        audio.resume();
        schedule();
      } else {
        suspendTimer = setTimeout(() => {
          if (!enabled) audio.suspend();
        }, 1600);
      }
    },
  };
}
