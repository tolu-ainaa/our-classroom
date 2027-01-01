/** "failed" means the device made no sound, so the page should say so. */
export type SpeakerState = 'quiet' | 'speaking' | 'failed';

/** A little slower than normal speech, to give time to follow. 1 is normal. */
const RATE = 0.85;

/** Some devices ignore a request to speak without giving any error, so stop waiting after this long. */
const PATIENCE_MS = 4000;

type Voice = Pick<SpeechSynthesisVoice, 'lang' | 'localService'>;

/**
 * The best English voice: one on the device before one that sends the words over the internet,
 * and British before other English.
 */
export function chooseVoice<V extends Voice>(voices: readonly V[]): V | undefined {
  const score = ({ lang, localService }: Voice) =>
    (localService ? 2 : 0) + (/^en[-_]GB/i.test(lang) ? 1 : 0);
  return voices
    .filter(({ lang }) => /^en\b|^en[-_]/i.test(lang))
    .reduce<V | undefined>((best, voice) => (!best || score(voice) > score(best) ? voice : best), undefined);
}

/** Some browsers list their voices late, so an empty list doesn't mean there are none. */
export function canSpeak(): boolean {
  if (!('speechSynthesis' in window)) return false;
  const voices = speechSynthesis.getVoices();
  return voices.length === 0 || chooseVoice(voices) !== undefined;
}

export function createSpeaker(onChange: (state: SpeakerState) => void) {
  let state: SpeakerState = 'quiet';
  let current: SpeechSynthesisUtterance | undefined; // kept, because some browsers go silent if it's thrown away
  let timer = 0;

  const change = (next: SpeakerState) => {
    window.clearTimeout(timer);
    if (next !== 'speaking') current = undefined;
    if (next === state) return;
    state = next;
    onChange(state);
  };

  const stop = () => {
    const wasSpeaking = current !== undefined;
    change('quiet');
    if (wasSpeaking) speechSynthesis.cancel();
  };

  const speak = (text: string) => {
    stop();
    const speech = new SpeechSynthesisUtterance(text);
    const voice = chooseVoice(speechSynthesis.getVoices());
    if (voice) speech.voice = voice;
    speech.lang = voice?.lang ?? 'en-GB';
    speech.rate = RATE;

    // Messages can arrive late, from words that have already been stopped. Only listen to the newest.
    const ifCurrent = (action: () => void) => () => {
      if (current === speech) action();
    };
    let started = false;
    speech.onstart = ifCurrent(() => {
      started = true;
      window.clearTimeout(timer);
    });
    // Finishing without ever starting means the device said nothing.
    speech.onend = ifCurrent(() => change(started ? 'quiet' : 'failed'));
    speech.onerror = ifCurrent(() => change('failed'));

    current = speech;
    change('speaking');
    timer = window.setTimeout(
      ifCurrent(() => {
        change('failed');
        speechSynthesis.cancel();
      }),
      PATIENCE_MS,
    );
    speechSynthesis.speak(speech);
  };

  return { speak, stop, toggle: (text: string) => (state === 'speaking' ? stop() : speak(text)) };
}
