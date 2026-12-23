window.ChessSound = (() => {
  let ctx = null;

  function getCtx() {
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Chess.com-style dry wooden piece-on-board thock
  function woodTap({ pitch = 170, endPitch = 65, noiseFreq = 950, duration = 0.045, gainVal = 0.28, delay = 0 }) {
    const ac = getCtx();
    if (!ac) return;
    const t = ac.currentTime + delay;

    // 1. Short wooden body thud
    const osc = ac.createOscillator();
    const oscGain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.exponentialRampToValueAtTime(endPitch, t + duration);
    oscGain.gain.setValueAtTime(gainVal, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(oscGain);
    oscGain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + duration);

    // 2. Crisp dry click transient (filtered noise burst)
    const bufferSize = Math.floor(ac.sampleRate * 0.025);
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }

    const noise = ac.createBufferSource();
    noise.buffer = buffer;

    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(noiseFreq, t);
    filter.Q.setValueAtTime(1.8, t);

    const nGain = ac.createGain();
    nGain.gain.setValueAtTime(gainVal * 0.9, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ac.destination);
    noise.start(t);
  }

  function playMove() {
    woodTap({ pitch: 165, endPitch: 62, noiseFreq: 900, duration: 0.042, gainVal: 0.26 });
  }

  function playCapture() {
    woodTap({ pitch: 230, endPitch: 75, noiseFreq: 1450, duration: 0.048, gainVal: 0.34 });
    woodTap({ pitch: 145, endPitch: 55, noiseFreq: 750, duration: 0.038, gainVal: 0.2, delay: 0.018 });
  }

  function playCheck() {
    woodTap({ pitch: 260, endPitch: 90, noiseFreq: 1800, duration: 0.05, gainVal: 0.3 });
    woodTap({ pitch: 520, endPitch: 440, noiseFreq: 2400, duration: 0.07, gainVal: 0.14, delay: 0.025 });
  }

  function playGameOver() {
    woodTap({ pitch: 220, endPitch: 80, noiseFreq: 1100, duration: 0.06, gainVal: 0.28 });
    woodTap({ pitch: 330, endPitch: 290, noiseFreq: 1400, duration: 0.14, gainVal: 0.14, delay: 0.09 });
  }

  return { playMove, playCapture, playCheck, playGameOver };
})();
