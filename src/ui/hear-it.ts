import { canSpeak, createSpeaker } from '../sound/speaker.ts';
import { symbolUrl } from '../symbols/symbols.ts';
import { find } from './dom.ts';

/** Sets up the "Hear it" button. `getWords` is asked for the words each time it's pressed. */
export function setUpHearIt(getWords: () => string) {
  const button = find<HTMLButtonElement>('#hear-it');
  const picture = find<HTMLImageElement>('#hear-it img');
  const label = find('#hear-it span');
  const message = find('#hear-it-message');

  const speaker = createSpeaker((state) => {
    const speaking = state === 'speaking';
    picture.src = symbolUrl(speaking ? 'stop' : 'listen');
    button.classList.toggle('playing', speaking);
    label.textContent = speaking ? 'Stop' : 'Hear it';
    message.textContent = state === 'failed' ? "This device can't read aloud." : '';
  });

  const showIfPossible = () => (button.hidden = !canSpeak());
  showIfPossible();
  if (canSpeak()) {
    picture.src = symbolUrl('listen');
    speechSynthesis.addEventListener?.('voiceschanged', showIfPossible); // the list of voices can arrive late
  }

  button.addEventListener('click', () => speaker.toggle(getWords()));

  // Never carry on talking after somebody switches app, locks the phone or leaves.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) speaker.stop();
  });
  window.addEventListener('pagehide', speaker.stop);

  return {
    /** Stops, and clears any message, ready for another place. */
    reset() {
      speaker.stop();
      message.textContent = '';
    },
  };
}
