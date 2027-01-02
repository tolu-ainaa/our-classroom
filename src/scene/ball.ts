import { BufferAttribute, CircleGeometry, Group, Material, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { BALL_SIZE, SPOTS, placeAt } from '../play/throw.ts';
import type { Journey } from '../play/throw.ts';
import type { Position } from '../rooms.ts';

const MAT = 0.026; // just above the sports mat
const GHOSTS = 7;

/**
 * Makes the classroom's loose basketball movable. The room's own shadows are only drawn once, so
 * the ball has a soft round shadow of its own, which costs almost nothing.
 */
export function makeBall(classroom: Group) {
  const ball = new Group();
  ball.position.set(...SPOTS[0]!);
  classroom.add(ball);
  classroom.updateMatrixWorld(true);
  for (const name of ['sports-ball', 'sports-ball-lines']) {
    const part = classroom.getObjectByName(name);
    if (!part) throw new Error(`The classroom model has no object called "${name}".`);
    ball.attach(part);
    part.castShadow = false;
  }
  const shadow = makeShadow();
  const ghosts = makeGhosts(ball);
  classroom.add(shadow, ghosts);

  const show = (to: Position) => {
    const [x, y, z] = to;
    const [right, forward] = [x - ball.position.x, z - ball.position.z];
    const moved = Math.hypot(right, forward);
    if (moved > 0) ball.rotateOnWorldAxis(new Vector3(forward / moved, 0, -right / moved), moved / BALL_SIZE);
    ball.position.set(x, y, z);
    shadow.position.set(x, MAT, z);
    shadow.scale.setScalar(1 + y * 0.5); // wider and fainter as the ball goes up
    shadow.material.opacity = 0.45 / (1 + y);
  };
  show(SPOTS[0]!);

  return {
    show,
    setShown(shown: boolean) {
      ball.visible = shadow.visible = shown;
    },
    /** Shows the way through the air as a row of faded balls, or hides them. */
    showWay(journey: Journey | undefined) {
      ghosts.visible = journey !== undefined;
      if (!journey) return;
      const flight = journey.legs[0]!.seconds;
      ghosts.children.forEach((ghost, i) => ghost.position.set(...placeAt(journey, ((i + 1) / GHOSTS) * flight)));
    },
  };
}

/** Dark in the middle and clear at the edge. */
function makeShadow() {
  const circle = new CircleGeometry(BALL_SIZE * 1.25, 32);
  const colours = new Float32Array(circle.getAttribute('position').count * 4); // black, and see-through
  colours[3] = 1; // the first point is the middle
  circle.setAttribute('color', new BufferAttribute(colours, 4));
  const shadow = new Mesh(circle, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  return shadow;
}

/** Faded copies of the ball, for people who don't want to see it move. */
function makeGhosts(ball: Group) {
  const ghosts = new Group();
  const faded = new Map<Material, Material>();
  for (let i = 0; i < GHOSTS; i++) {
    const ghost = ball.clone();
    ghost.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      const solid = part.material as Material;
      const see = faded.get(solid) ?? Object.assign(solid.clone(), { transparent: true, opacity: 0.45 });
      faded.set(solid, see);
      part.material = see;
      part.receiveShadow = false;
    });
    ghosts.add(ghost);
  }
  ghosts.visible = false;
  return ghosts;
}
