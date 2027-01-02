/** The longest side, in pixels, of each kind of picture. Big enough for an iPad, and small enough for home internet. */
export const LONGEST = { photo: 1200, symbol: 500 } as const;

const TOO_BIG = 1_000_000; // bytes

/** The same shape, with its longest side no longer than `longest`. Small pictures aren't made bigger. */
export function sizeWithin(width: number, height: number, longest: number): [width: number, height: number] {
  const scale = Math.min(1, longest / Math.max(width, height));
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
}

/** "4.2 MB" or "210 KB". */
export const sizeInWords = (bytes: number) =>
  bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`;

/**
 * Draws the picture again, smaller, and gives the new one as a JPEG. Only the picture is drawn, so where it was taken
 * and everything else the phone wrote inside the file is left behind. The original never leaves this computer.
 * Gives undefined if the browser can't open the file.
 */
export async function shrink(file: Blob, kind: keyof typeof LONGEST): Promise<Blob | undefined> {
  const address = URL.createObjectURL(file);
  try {
    const picture = new Image();
    picture.src = address;
    await picture.decode();
    const longest = LONGEST[kind];
    // A drawing, such as an SVG, may have no size of its own.
    const [width, height] = sizeWithin(picture.naturalWidth || longest, picture.naturalHeight || longest, longest);
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const pen = canvas.getContext('2d')!;
    pen.fillStyle = '#fff'; // a JPEG can't be see-through, and would be black instead
    pen.fillRect(0, 0, width, height);
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(picture, 0, 0, width, height);
    for (const quality of [0.85, 0.7, 0.5]) {
      const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality));
      if (small && small.size <= TOO_BIG) return small;
    }
    return undefined;
  } catch {
    return undefined;
  } finally {
    URL.revokeObjectURL(address);
  }
}
