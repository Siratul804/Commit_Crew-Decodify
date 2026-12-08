import { getAudioSettings } from '@/systems/MenuAudio';

/**
 * Tiny synthesised sound effects (Web Audio, no files). Silent when muted,
 * and a no-op anywhere Web Audio is unavailable (tests, old browsers).
 */
export type SfxName =
  | 'jump'
  | 'doubleJump'
  | 'coin'
  | 'stomp'
  | 'hurt'
  | 'pickup'
  | 'complete';

type Note = { f: number; t: number; d: number; type?: OscillatorType; to?: number };

const SOUNDS: Record<SfxName, Note[]> = {
  jump: [{ f: 320, to: 620, t: 0, d: 0.12, type: 'square' }],
  doubleJump: [
    { f: 520, to: 880, t: 0, d: 0.09, type: 'square' },
    { f: 780, to: 1200, t: 0.06, d: 0.1, type: 'triangle' },
  ],
  coin: [
    { f: 988, t: 0, d: 0.06, type: 'square' },
    { f: 1319, t: 0.06, d: 0.12, type: 'square' },
  ],
  stomp: [{ f: 220, to: 70, t: 0, d: 0.14, type: 'square' }],
  hurt: [{ f: 300, to: 90, t: 0, d: 0.28, type: 'sawtooth' }],
  pickup: [
    { f: 660, t: 0, d: 0.08, type: 'triangle' },
    { f: 880, t: 0.08, d: 0.08, type: 'triangle' },
    { f: 1320, t: 0.16, d: 0.18, type: 'triangle' },
  ],
  complete: [
    { f: 523, t: 0, d: 0.12, type: 'square' },
    { f: 659, t: 0.12, d: 0.12, type: 'square' },
    { f: 784, t: 0.24, d: 0.12, type: 'square' },
    { f: 1047, t: 0.36, d: 0.35, type: 'square' },
  ],
};

let ctx: AudioContext | undefined;

function context(): AudioContext | undefined {
  if (typeof window === 'undefined') return undefined;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return undefined;
  ctx ??= new Ctor();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function playSfx(name: SfxName): void {
  const { muted, volume } = getAudioSettings();
  if (muted || volume <= 0) return;
  const ac = context();
  if (!ac) return;
  const now = ac.currentTime;
  for (const n of SOUNDS[name]) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = n.type ?? 'square';
    osc.frequency.setValueAtTime(n.f, now + n.t);
    if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, now + n.t + n.d);
    const peak = 0.12 * volume;
    gain.gain.setValueAtTime(0.0001, now + n.t);
    gain.gain.exponentialRampToValueAtTime(peak, now + n.t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
    osc.connect(gain).connect(ac.destination);
    osc.start(now + n.t);
    osc.stop(now + n.t + n.d + 0.02);
  }
}
