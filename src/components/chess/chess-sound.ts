"use client";

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = "triangle",
  gainValue = 0.08,
  endFreq?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }
  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

export function playChessSound(
  kind: "move" | "capture" | "check" | "castle" | "promote" | "end",
  muted: boolean
) {
  if (muted) return;
  try {
    switch (kind) {
      case "move":
        playTone(210, 0.065, "triangle", 0.09, 130);
        break;
      case "capture":
        playTone(170, 0.09, "sawtooth", 0.08, 85);
        break;
      case "castle":
        playTone(240, 0.06, "triangle", 0.08, 170);
        setTimeout(() => playTone(280, 0.07, "triangle", 0.07, 190), 85);
        break;
      case "check":
        playTone(580, 0.14, "sine", 0.09, 440);
        break;
      case "promote":
        playTone(440, 0.09, "sine", 0.08);
        setTimeout(() => playTone(660, 0.14, "sine", 0.09), 90);
        break;
      case "end":
        playTone(523, 0.14, "sine", 0.09);
        setTimeout(() => playTone(659, 0.14, "sine", 0.09), 130);
        setTimeout(() => playTone(784, 0.28, "sine", 0.1), 260);
        break;
    }
  } catch {
    // ignore audio errors on restricted devices
  }
}
