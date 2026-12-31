/**
 * How far back a camera must be for something this wide and tall to fit on the screen.
 * On a tall phone the width decides; on a wide laptop the height does.
 */
export function distanceToFit(width: number, height: number, fovDegrees: number, aspect: number): number {
  const halfView = Math.tan((fovDegrees * Math.PI) / 360);
  return Math.max(height / 2 / halfView, width / 2 / (halfView * aspect));
}
