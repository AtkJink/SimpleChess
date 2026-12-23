window.ChessSound = (() => {
  let ctx = null;
  let enabled = true;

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

  function playTone(freq, endFreq, duration, type = 'sine', volume = 0.14) {
    if (!enabled) return;
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playMove() {
    playTone(220, 120, 0.065, 'triangle', 0.14);
  }

  function playCapture() {
    playTone(310, 95, 0.095, 'triangle', 0.2);
  }

  function playCheck() {
    playTone(540, 660, 0.11, 'sine', 0.12);
  }

  function playGameOver() {
    playTone(440, 330, 0.18, 'sine', 0.15);
    setTimeout(() => playTone(330, 260, 0.24, 'sine', 0.14), 140);
  }

  function setEnabled(val) {
    enabled = Boolean(val);
  }

  function isEnabled() {
    return enabled;
  }

  return { playMove, playCapture, playCheck, playGameOver, setEnabled, isEnabled };
})();
