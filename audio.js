const sound = (() => {
  let context, master, bed, foam, noise, muted = false, paused = false, reading = false;
  let nextWash = 0;

  function mix() {
    if (!context) return;
    const now = context.currentTime;
    master.gain.setTargetAtTime(muted || paused ? 0 : 0.72, now, 0.025);
    bed.gain.setTargetAtTime(reading ? 0.19 : 0.8, now, 0.23);
  }

  function start() {
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      context = new Audio();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      bed = context.createGain();
      bed.connect(master);
      noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
      const ocean = context.createBufferSource();
      ocean.buffer = noise;
      ocean.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 590;
      foam = context.createGain();
      foam.gain.value = 0.09;
      ocean.connect(filter).connect(foam).connect(bed);
      ocean.start();
      mix();
    }
    if (context.state !== 'running') context.resume().catch(() => {});
  }

  function note(at, freq, duration, volume, shape, bus, endFreq = freq) {
    const voice = context.createOscillator(), envelope = context.createGain();
    voice.type = shape;
    voice.frequency.setValueAtTime(freq, at);
    voice.frequency.exponentialRampToValueAtTime(endFreq, at + duration);
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.035, duration * 0.16));
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    voice.connect(envelope).connect(bus);
    voice.start(at);
    voice.stop(at + duration + 0.01);
    voice.onended = () => { voice.disconnect(); envelope.disconnect(); };
  }

  function wash(at, duration, volume, frequency, bus) {
    const wave = context.createBufferSource(), band = context.createBiquadFilter();
    wave.buffer = noise;
    band.type = 'bandpass';
    band.frequency.setValueAtTime(frequency, at);
    band.frequency.exponentialRampToValueAtTime(frequency * 0.45, at + duration);
    band.Q.value = 0.62;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(volume, at + duration * 0.17);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    wave.connect(band).connect(envelope).connect(bus);
    wave.start(at, Math.random() * 0.5);
    wave.stop(at + duration);
    wave.onended = () => { wave.disconnect(); band.disconnect(); envelope.disconnect(); };
  }

  function effect(name) {
    if (!context || paused || muted) return;
    const now = context.currentTime;
    switch (name) {
      case 'ice':
        wash(now, 0.93, 0.26, 670, master);
        [1020, 1492, 2186].forEach((n, i) => note(now + i * 0.06, n, 0.43, 0.028, 'sine', master));
        break;
      case 'hit':
        note(now, 128, 0.19, 0.17, 'triangle', master, 63);
        wash(now + 0.04, 0.45, 0.33, 1320, master);
        break;
      case 'dolphin':
        note(now, 810, 0.17, 0.06, 'sine', master, 1410);
        note(now + 0.2, 1320, 0.21, 0.05, 'sine', master, 980);
        break;
      case 'feed':
        wash(now + 0.08, 0.23, 0.12, 1650, master);
        break;
      case 'splash':
        wash(now, 0.52, 0.31, 1780, master);
        break;
    }
  }

  function update() {
    if (!context || paused || muted || context.state !== 'running') return;
    const now = context.currentTime;
    if (nextWash <= now) {
      foam.gain.setTargetAtTime(0.06 + Math.random() * 0.08, now, 0.9);
      wash(now, 1.6, 0.12, 1250 + Math.random() * 440, bed);
      nextWash = now + 2.5 + Math.random() * 2;
    }
  }
  return {start, effect, update,
    setMuted(value) { muted = value; mix(); },
    setPaused(value) { paused = value; mix(); },
    setReading(value) { reading = value; mix(); }
  };
})();
