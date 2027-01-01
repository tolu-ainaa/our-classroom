import { Mesh, Vector3 } from 'three';
import type { Object3D } from 'three';
import { ROOMS } from '../rooms.ts';
import type { RoomId } from '../rooms.ts';

/** Says whether somebody can stand at a point on the floor. */
export type IsFree = (x: number, z: number) => boolean;

const CELL = 0.05; // the floor is split into 5 cm squares
const BODY = 0.25; // how close the middle of a person can get to anything
const STEP_OVER = 0.12; // mats and rugs are lower than this, so people walk on them
const HEAD = 1.4; // things higher than this are overhead

/**
 * Works out where there is room to walk from the real shapes in the model, so moving the
 * furniture never needs a second list of where it is.
 */
export function readFloorPlan(room: RoomId, model: Object3D): IsFree {
  const { width, depth } = ROOMS[room];
  const [columns, rows] = [Math.round(width / CELL), Math.round(depth / CELL)];
  const column = (x: number) => Math.floor((x + width / 2) / CELL);
  const row = (z: number) => Math.floor((z + depth / 2) / CELL);
  const blocked = new Uint8Array(columns * rows);

  /** Blocks every square that is less than a body's width from this part of the floor. */
  const block = (x0: number, x1: number, z0: number, z1: number) => {
    for (let r = Math.max(row(z0 - BODY), 0); r <= Math.min(row(z1 + BODY), rows - 1); r++) {
      for (let c = Math.max(column(x0 - BODY), 0); c <= Math.min(column(x1 + BODY), columns - 1); c++) {
        const [x, z] = [(c + 0.5) * CELL - width / 2, (r + 0.5) * CELL - depth / 2];
        const away = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
        if (away < BODY) blocked[r * columns + c] = 1;
      }
    }
  };

  model.updateMatrixWorld(true);
  const corner = new Vector3();
  model.traverse((object) => {
    if (!(object instanceof Mesh) || object.name.startsWith('fibre-')) return; // hanging lights brush past you
    const corners = object.geometry.getAttribute('position');
    const order = object.geometry.index;
    const count = order ? order.count : corners.count;
    for (let i = 0; i < count; i += 3) {
      const [low, high] = [new Vector3(Infinity, Infinity, Infinity), new Vector3(-Infinity, -Infinity, -Infinity)];
      for (let j = i; j < i + 3; j++) {
        corner.fromBufferAttribute(corners, order ? order.getX(j) : j).applyMatrix4(object.matrixWorld);
        low.min(corner);
        high.max(corner);
      }
      if (high.y > STEP_OVER && low.y < HEAD) block(low.x, high.x, low.z, high.z);
    }
  });

  // The model is open at the front, so the room's own size stops people there too.
  return (x, z) =>
    Math.abs(x) <= width / 2 - BODY && Math.abs(z) <= depth / 2 - BODY && !blocked[row(z) * columns + column(x)];
}
