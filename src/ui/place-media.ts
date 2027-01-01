import type { Media } from '../content/check.ts';
import { places } from '../content/content.ts';
import { find } from './dom.ts';

type Place = (typeof places)[number];
type Shown = Media & { file: string };

const LABELS = { photo: 'Photo', video: 'Video' } as const;

/** A video's captions, and the picture to show before it plays, sit beside it with the same name. */
const beside = (video: string, ending: 'jpg' | 'vtt') => video.replace(/\.\w+$/, `.${ending}`);

/** The photo or video to show for a place, if somebody has supplied the file. */
const mediaOf = ({ media }: Place): Shown | undefined => (media?.file ? { ...media, file: media.file } : undefined);

/** The address of a place's photo or video: /#pegs-photo or /#sensory-room-video. */
const idOf = (place: Place) => `${place.id}-${mediaOf(place)?.kind}`;

export function mediaInAddress(hash: string): { id: string; place: Place; label: string } | undefined {
  const place = places.find((place) => mediaOf(place) && `#${idOf(place)}` === hash);
  return place && { id: idOf(place), place, label: LABELS[mediaOf(place)!.kind] };
}

/** Sets up the button on a place's page, and the pop-up it opens with a photo or a video. */
export function setUpPlaceMedia() {
  const popUp = find('#place-media');
  const page = find('#place');
  const frame = find('#media-frame');
  const caption = find('#media-caption');
  const play = find<HTMLButtonElement>('#media-play');
  const button = find<HTMLAnchorElement>('#open-media');
  let video: HTMLVideoElement | undefined;
  let shown: string | undefined;

  const showPlaying = (playing: boolean) => {
    play.textContent = playing ? 'Pause' : 'Play';
    play.classList.toggle('playing', playing);
  };

  const press = () => {
    if (!video) return;
    if (!video.paused) return video.pause();
    if (video.ended) caption.textContent = '';
    video.play().catch((error: Error) => {
      // Closing or pausing before it starts isn't a fault.
      if (error.name !== 'AbortError') caption.textContent = "The video can't play here.";
    });
  };

  const showVideo = ({ file, description }: Shown) => {
    const mine = document.createElement('video');
    // Nothing is downloaded, and nothing plays, until somebody presses Play.
    Object.assign(mine, { preload: 'none', playsInline: true, disablePictureInPicture: true, poster: beside(file, 'jpg'), src: file });
    mine.setAttribute('aria-label', description);

    // The captions go under the video in large words, so they never cover it. Screen readers read them out too.
    const track = Object.assign(document.createElement('track'), { kind: 'captions', srclang: 'en-GB', label: 'English', src: beside(file, 'vtt') });
    mine.append(track);
    track.track.mode = 'hidden'; // we show the words ourselves
    track.track.addEventListener('cuechange', () => {
      const cue = track.track.activeCues?.[0];
      if (cue && mine === video) caption.textContent = (cue as VTTCue).text; // stays until the next one
    });

    const ifOpen = (action: () => void) => () => mine === video && action();
    mine.addEventListener('play', ifOpen(() => showPlaying(true)));
    mine.addEventListener('pause', ifOpen(() => showPlaying(false)));
    mine.addEventListener('ended', ifOpen(() => {
      showPlaying(false);
      caption.textContent = 'The end.';
    }));
    mine.addEventListener('click', press);
    video = mine;
    frame.replaceChildren(mine);
  };

  /** Stops a video, and stops downloading it. */
  const clear = () => {
    const old = video;
    video = undefined;
    old?.pause();
    old?.removeAttribute('src');
    old?.load();
    frame.replaceChildren();
    caption.textContent = '';
    showPlaying(false);
  };

  play.addEventListener('click', press);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video?.pause();
  });
  window.addEventListener('keydown', ({ key }) => {
    if (key === 'Escape' && !popUp.hidden) popUp.querySelector<HTMLElement>('.close')?.click();
  });

  return {
    popUp,
    /** Shows the button for a place's photo or video, or hides it if there isn't one. */
    fillButton(place: Place) {
      const media = mediaOf(place);
      button.hidden = !media;
      if (!media) return;
      button.href = `#${idOf(place)}`;
      button.classList.toggle('video', media.kind === 'video');
      find<HTMLImageElement>('#open-media img').src = media.kind === 'video' ? beside(media.file, 'jpg') : media.file;
      find('#open-media .label').textContent = LABELS[media.kind];
    },
    /** Opens the pop-up over its place, or closes it. While it is open, nothing behind it can be pressed. */
    showPopUp(place: Place | undefined) {
      const media = place && mediaOf(place);
      popUp.hidden = !media;
      page.inert = media !== undefined;
      const id = media && place && idOf(place);
      if (id === shown) return;
      shown = id;
      clear();
      if (!media || !place) return;
      popUp.dataset.place = place.id;
      find<HTMLAnchorElement>('#place-media .close').href = `#${place.id}`;
      find('#media-name').textContent = place.name;
      const isVideo = media.kind === 'video';
      play.hidden = !isVideo;
      caption.hidden = !isVideo;
      if (isVideo) showVideo(media);
      else frame.replaceChildren(Object.assign(new Image(), { src: media.file, alt: media.description }));
    },
  };
}
