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
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startTime: number,
  duration: number,
  peakGain: number,
  type: OscillatorType
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/**
 * Plays a gentle, non-jarring synthesized cue for correct or incorrect answers.
 */
export function playAnswerFeedback(isCorrect: boolean): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (isCorrect) {
      // Soft ascending chime (C5 -> E5)
      playTone(ctx, 523.25, now, 0.14, 0.075, 'sine');
      playTone(ctx, 659.25, now + 0.09, 0.2, 0.075, 'sine');
    } else {
      // Soft muted descending cue (E4 -> C4)
      playTone(ctx, 329.63, now, 0.14, 0.065, 'triangle');
      playTone(ctx, 261.63, now + 0.1, 0.22, 0.065, 'sine');
    }
  } catch {
    // Gracefully ignore audio errors in restricted environments
  }
}
