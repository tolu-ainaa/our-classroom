import { InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PointLight, SphereGeometry } from 'three';
import type { Group } from 'three';
import { BUBBLES, OFF, WATER, bubbleAt, isSettled, run } from '../play/bubbles.ts';
import type { Wanted } from '../play/bubbles.ts';

/** Makes the sensory room's bubble tube work. It starts switched off. */
export function makeTube(sensory: Group) {
  const part = (name: string) => {
    const mesh = sensory.getObjectByName(name);
    if (!(mesh instanceof Mesh) || !(mesh.material instanceof MeshStandardMaterial)) throw new Error(`The sensory room has no "${name}".`);
    return { mesh, material: mesh.material };
  };
  const water = part('bubble-tube-water');

  // The model's bubbles are one solid piece, so swap them for ones that can each move.
  const old = part('bubble-tube-bubbles');
  const bubbles = new InstancedMesh(new SphereGeometry(1, 12, 8), old.material, BUBBLES);
  bubbles.frustumCulled = false; // they move, but always inside the tube
  old.mesh.removeFromParent();

  const [x, y, z] = WATER.foot;
  const glow = new PointLight('#ffffff', 0, 3.5); // colours the seat and the walls nearby
  glow.position.set(x, y + WATER.height * 0.5, z); // inside the water, so the tube itself has no bright spot
  sensory.add(bubbles, glow);

  let now = OFF;
  let wanted: Wanted = { on: false, colour: 0 };
  const place = new Matrix4();
  const show = () => {
    water.material.color.setRGB(...now.light);
    water.material.emissive.setRGB(...now.light);
    water.material.emissiveIntensity = 0.55 + now.power * 0.45;
    water.material.opacity = 0.5 + now.power * 0.2;
    glow.color.setRGB(...now.light);
    glow.intensity = now.power * 2;
    for (let i = 0; i < BUBBLES; i++) {
      const { at, size } = bubbleAt(i, now.risen);
      bubbles.setMatrixAt(i, place.makeScale(size, size, size).setPosition(...at));
    }
    bubbles.instanceMatrix.needsUpdate = true;
  };
  show();

  return {
    ask(next: Wanted) {
      wanted = next;
    },
    /** Moves on by a moment. Gives back true while there is more to come. */
    step(seconds: number, still: boolean): boolean {
      const { risen } = now;
      now = run(now, wanted, seconds);
      if (still) now = { ...now, risen }; // the colour still changes, but the bubbles stay where they are
      show();
      return !isSettled(now, wanted, still);
    },
    /** Switches it off at once, when nobody can see it. */
    reset() {
      wanted = { on: false, colour: 0 };
      now = { ...OFF, risen: now.risen };
      show();
    },
  };
}
