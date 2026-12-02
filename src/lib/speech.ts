/**
 * Reads Chinese aloud with the browser's built-in voice (no audio files needed).
 *
 * Browsers often clip the first syllable when:
 *  - speak() runs right after cancel() (a fast second click),
 *  - the voice list hasn't loaded yet, or
 *  - the audio device is waking up on the very first sentence.
 * So we only cancel when something is actually playing, wait a moment after a
 * cancel, pick the Chinese voice explicitly, and warm up the audio once.
 */

/** Speaking speed (1 = the voice's normal speed). Learners need it slower than native speech. */
const RATE = 0.6;

/** Pause after cancel() before speaking again, so the new word isn't clipped. */
const AFTER_CANCEL_MS = 150;
/** Pause after the one-time warm-up, while the audio device wakes up. */
const WARM_UP_MS = 250;
/** Ignore a repeat of the same word within this time (double clicks). */
const REPEAT_GUARD_MS = 350;

let voice: SpeechSynthesisVoice | null = null;
let warmedUp = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let last = { key: '', at: 0 };
// Keep a reference: some browsers stop an utterance early if it gets garbage-collected.
let current: SpeechSynthesisUtterance | null = null;

function pickVoice(): void {
  const voices = window.speechSynthesis.getVoices();
  voice =
    voices.find((v) => v.lang === 'zh-CN' && v.localService) ??
    voices.find((v) => v.lang === 'zh-CN') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('zh')) ??
    null;
}

if (typeof window !== 'undefined' && window.speechSynthesis) {
  pickVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export function speak(text: string): void {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  const synth = window.speechSynthesis;
  try {
    const key = text;
    const now = Date.now();
    if (key === last.key && now - last.at < REPEAT_GUARD_MS) return;
    last = { key, at: now };

    clearTimeout(timer);
    let delay = 0;
    if (synth.speaking || synth.pending) {
      synth.cancel();
      delay = AFTER_CANCEL_MS;
    }
    if (!voice) pickVoice();
    if (!warmedUp) {
      // A silent utterance wakes the audio output so the real word starts cleanly.
      warmedUp = true;
      const silent = new SpeechSynthesisUtterance(' ');
      silent.volume = 0;
      if (voice) silent.voice = voice;
      synth.speak(silent);
      delay = Math.max(delay, WARM_UP_MS);
    }

    timer = setTimeout(() => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN';
      if (voice) u.voice = voice;
      u.rate = RATE;
      u.onend = u.onerror = () => {
        if (current === u) current = null;
      };
      current = u;
      // Chrome can get stuck paused after a cancel; make sure it's playing.
      synth.resume();
      synth.speak(u);
    }, delay);
  } catch {
    /* speech not available */
  }
}
