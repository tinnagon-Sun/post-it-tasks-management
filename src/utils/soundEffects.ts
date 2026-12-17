let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {
      // ignore autoplay restriction errors
    });
  }
  return sharedAudioCtx;
}

/**
 * Plays a short (~220ms) crisp paper-peeling sound when pulling a post-it off the board.
 */
export function playPaperPeelSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const duration = 0.22;
    const sampleRate = ctx.sampleRate;
    const frameCount = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < frameCount; i += 1) {
      const white = Math.random() * 2 - 1;
      // Slight pink/textured shaping for realistic paper friction
      lastOut = (lastOut + 0.08 * white) / 1.08;
      const t = i / frameCount;
      // Envelope: quick lift, crisp peel peak around 35%, smooth release
      const env = t < 0.12 ? t / 0.12 : Math.pow(1 - (t - 0.12) / 0.88, 1.5);
      data[i] = (white * 0.55 + lastOut * 1.4) * env;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.setValueAtTime(750, ctx.currentTime);

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.Q.setValueAtTime(1.5, ctx.currentTime);
    bandpass.frequency.setValueAtTime(1150, ctx.currentTime);
    bandpass.frequency.exponentialRampToValueAtTime(2900, ctx.currentTime + 0.11);
    bandpass.frequency.exponentialRampToValueAtTime(1350, ctx.currentTime + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.24, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    source.connect(highpass);
    highpass.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(ctx.destination);

    source.start(ctx.currentTime);
    source.stop(ctx.currentTime + duration);
  } catch {
    // ignore Web Audio errors
  }
}

/**
 * Plays a short (~420ms) bright ascending reward chime when completing a task.
 */
export function playTaskRewardSound(delayMs = 0): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const baseTime = ctx.currentTime + delayMs / 1000;
    const notes = [
      { freq: 659.25, offset: 0, dur: 0.16, vol: 0.12 }, // E5
      { freq: 880.0, offset: 0.08, dur: 0.18, vol: 0.13 }, // A5
      { freq: 1318.51, offset: 0.16, dur: 0.28, vol: 0.15 }, // E6
    ];

    for (const note of notes) {
      const start = baseTime + note.offset;
      const osc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, start);

      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(note.freq * 2, start);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.18, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(note.vol, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.dur);

      osc.connect(gain);
      subOsc.connect(subGain);
      subGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      subOsc.start(start);
      osc.stop(start + note.dur + 0.02);
      subOsc.stop(start + note.dur + 0.02);
    }
  } catch {
    // ignore Web Audio errors
  }
}
