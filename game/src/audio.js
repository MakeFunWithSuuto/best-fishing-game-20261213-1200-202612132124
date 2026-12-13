// Offline WebAudio procedural soundscape and tactile SFX synthesizer for Saltbell Sound.
// Uses zero external audio files; prioritizes player-action feedback (strike, tension, landing).

export function createAudioEngine() {
  let ctx = null;
  let muted = false;
  let waveGain = null;
  let reelTickCooldown = 0;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      startCoastalAmbience();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function startCoastalAmbience() {
    if (!ctx) return;
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 2.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    waveGain = ctx.createGain();
    waveGain.gain.value = 0.035;

    src.connect(filter);
    filter.connect(waveGain);
    waveGain.connect(ctx.destination);
    src.start();
  }

  function playTone(freqStart, freqEnd, duration, type = 'triangle', volume = 0.14) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoiseBurst(duration, cutoffHz, volume = 0.14) {
    const audio = ensureContext();
    if (!audio) return;
    const len = Math.max(128, Math.floor(audio.sampleRate * duration));
    const buffer = audio.createBuffer(1, len, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = audio.createBufferSource();
    src.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoffHz;
    filter.Q.value = 1.2;
    const gain = audio.createGain();
    gain.gain.value = volume;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    src.start();
  }

  return {
    unlock() {
      ensureContext();
    },
    toggleMute() {
      muted = !muted;
      if (waveGain && ctx) {
        waveGain.gain.setValueAtTime(muted ? 0 : 0.035, ctx.currentTime);
      }
      return muted;
    },
    isMuted() {
      return muted;
    },
    playCast() {
      playNoiseBurst(0.24, 920, 0.12);
      playTone(460, 190, 0.18, 'sine', 0.08);
    },
    playSplash(intensity = 1) {
      playNoiseBurst(0.28 * intensity, 680, 0.16 * Math.min(1.4, intensity));
      playTone(230, 88, 0.18, 'sine', 0.12);
    },
    playNibble() {
      playTone(540, 410, 0.09, 'sine', 0.09);
    },
    playBite() {
      playTone(620, 940, 0.14, 'triangle', 0.16);
      setTimeout(() => playTone(880, 1180, 0.16, 'triangle', 0.14), 70);
    },
    playHookset() {
      playNoiseBurst(0.2, 1200, 0.18);
      playTone(290, 620, 0.14, 'sawtooth', 0.11);
    },
    playReelTick(tension, dt) {
      reelTickCooldown -= dt;
      if (reelTickCooldown > 0) return;
      reelTickCooldown = Math.max(0.045, 0.13 - tension * 0.075);
      const pitch = 520 + tension * 540;
      playTone(pitch, pitch * 0.86, 0.032, 'square', 0.045);
    },
    playSnap() {
      playTone(660, 110, 0.24, 'sawtooth', 0.16);
      playNoiseBurst(0.18, 1600, 0.14);
    },
    playLanded(isTrophy) {
      playTone(523.25, 523.25, 0.18, 'triangle', 0.14);
      setTimeout(() => playTone(659.25, 659.25, 0.2, 'triangle', 0.14), 90);
      setTimeout(() => playTone(783.99, 783.99, 0.26, 'triangle', 0.15), 180);
      if (isTrophy) {
        setTimeout(() => playTone(1046.5, 1046.5, 0.38, 'sine', 0.17), 280);
      }
    },
    playCoin() {
      playTone(987, 1318, 0.14, 'triangle', 0.13);
    },
  };
}
