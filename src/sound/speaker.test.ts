import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { canSpeak, chooseVoice, createSpeaker } from './speaker.ts';

const voice = (lang: string, localService: boolean) => ({ lang, localService });

test('chooses a British voice on the device first', () => {
  const best = voice('en-GB', true);
  expect(chooseVoice([voice('fr-FR', true), voice('en-GB', false), voice('en-US', true), best])).toBe(best);
});

test('prefers any English voice on the device to one over the internet', () => {
  const best = voice('en_US', true); // some Android phones write it with an underscore
  expect(chooseVoice([voice('en-GB', false), best])).toBe(best);
});

test('never reads English words in another language', () => {
  expect(chooseVoice([voice('fr-FR', true), voice('enm', true)])).toBeUndefined();
});

/** A pretend browser voice that records what it was asked to say. */
class FakeSpeech {
  onstart?: () => void;
  onend?: () => void;
  onerror?: () => void;
  text: string;
  constructor(text: string) {
    this.text = text;
  }
}
let said: FakeSpeech[];
let voices: ReturnType<typeof voice>[];
const cancel = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  said = [];
  voices = [];
  cancel.mockClear();
  const speechSynthesis = { getVoices: () => voices, speak: (speech: FakeSpeech) => said.push(speech), cancel };
  vi.stubGlobal('speechSynthesis', speechSynthesis);
  vi.stubGlobal('SpeechSynthesisUtterance', FakeSpeech);
  vi.stubGlobal('window', { speechSynthesis, setTimeout, clearTimeout });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('says nothing until asked, then goes quiet at the end', () => {
  const onChange = vi.fn();
  const speaker = createSpeaker(onChange);
  expect(said).toEqual([]);
  speaker.toggle('Toilet.');
  expect(said[0]!.text).toBe('Toilet.');
  said[0]!.onstart!();
  said[0]!.onend!();
  expect(onChange.mock.calls).toEqual([['speaking'], ['quiet']]);
});

test('a second press stops it at once', () => {
  const onChange = vi.fn();
  const speaker = createSpeaker(onChange);
  speaker.toggle('Toilet.');
  speaker.toggle('Toilet.');
  expect(cancel).toHaveBeenCalledOnce();
  expect(onChange).toHaveBeenLastCalledWith('quiet');
  expect(said).toHaveLength(1);
});

test('a late message from stopped words is ignored', () => {
  const onChange = vi.fn();
  const speaker = createSpeaker(onChange);
  speaker.speak('Toilet.');
  speaker.stop();
  speaker.speak('My table.');
  onChange.mockClear();
  said[0]!.onerror!(); // browsers report "interrupted" for the first words
  expect(onChange).not.toHaveBeenCalled();
});

test('a device that stays silent is reported, not waited for forever', () => {
  const onChange = vi.fn();
  createSpeaker(onChange).speak('Toilet.');
  vi.advanceTimersByTime(4000);
  expect(onChange).toHaveBeenLastCalledWith('failed');
});

test('finishing without starting counts as silent', () => {
  const onChange = vi.fn();
  createSpeaker(onChange).speak('Toilet.');
  said[0]!.onend!();
  expect(onChange).toHaveBeenLastCalledWith('failed');
});

test('long words are not cut off once they have started', () => {
  const onChange = vi.fn();
  createSpeaker(onChange).speak('Toilet.');
  said[0]!.onstart!();
  vi.advanceTimersByTime(60_000);
  expect(onChange).toHaveBeenLastCalledWith('speaking');
});

test('stopping when nothing is being said does nothing', () => {
  createSpeaker(vi.fn()).stop();
  expect(cancel).not.toHaveBeenCalled();
});

test('can speak while voices are still loading, but not with only foreign ones', () => {
  expect(canSpeak()).toBe(true);
  voices = [voice('fr-FR', true)];
  expect(canSpeak()).toBe(false);
});
