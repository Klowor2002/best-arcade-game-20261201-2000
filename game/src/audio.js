// audio.js — every sound is synthesised with WebAudio, in code.
//
// There are no audio files: a catch is a short sine chime that climbs
// in pitch with the chain, a graze is a quick metallic tick, a slag hit
// is a sawtooth alarm falling away, a new wave gets a three-note
// fanfare and game over a slow descending pair. The context is created
// lazily on the first user gesture, as browsers require, and every call
// is a no-op until then — screenshot states stay silent and offline.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = 0.22;
    master.connect(context.destination);
    return true;
  }

  function tone({ freq, endFreq = null, type = 'sine', at = 0, dur = 0.12, vol = 1 }) {
    if (!context || muted) return;
    const start = context.currentTime + at;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), start + dur);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  return {
    unlock() {
      ensureContext();
    },
    get muted() {
      return muted;
    },
    toggleMuted() {
      muted = !muted;
      return muted;
    },
    catchChime(chain) {
      if (!ensureContext()) return;
      const step = Math.min(chain, 8);
      const base = 520 * Math.pow(1.09, step);
      tone({ freq: base, type: 'sine', dur: 0.1, vol: 0.8 });
      tone({ freq: base * 1.5, type: 'triangle', at: 0.03, dur: 0.12, vol: 0.5 });
    },
    goldChime(chain) {
      if (!ensureContext()) return;
      const base = 660 * Math.pow(1.07, Math.min(chain, 8));
      tone({ freq: base, type: 'sine', dur: 0.1, vol: 0.8 });
      tone({ freq: base * 2, type: 'sine', at: 0.04, dur: 0.16, vol: 0.55 });
    },
    grazeTick() {
      if (!ensureContext()) return;
      tone({ freq: 1900, endFreq: 1200, type: 'square', dur: 0.05, vol: 0.28 });
    },
    missDrop() {
      if (!ensureContext()) return;
      tone({ freq: 300, endFreq: 130, type: 'triangle', dur: 0.16, vol: 0.4 });
    },
    slagHit() {
      if (!ensureContext()) return;
      tone({ freq: 220, endFreq: 55, type: 'sawtooth', dur: 0.4, vol: 0.9 });
      tone({ freq: 110, endFreq: 40, type: 'square', at: 0.02, dur: 0.36, vol: 0.5 });
    },
    waveFanfare(shower) {
      if (!ensureContext()) return;
      const root = shower ? 392 : 330;
      tone({ freq: root, type: 'triangle', dur: 0.12, vol: 0.6 });
      tone({ freq: root * 1.25, type: 'triangle', at: 0.09, dur: 0.12, vol: 0.6 });
      tone({ freq: root * 1.5, type: 'triangle', at: 0.18, dur: 0.22, vol: 0.7 });
    },
    gameOverSting() {
      if (!ensureContext()) return;
      tone({ freq: 392, type: 'triangle', dur: 0.25, vol: 0.7 });
      tone({ freq: 311, type: 'triangle', at: 0.22, dur: 0.25, vol: 0.7 });
      tone({ freq: 233, type: 'triangle', at: 0.44, dur: 0.5, vol: 0.8 });
    },
  };
}
