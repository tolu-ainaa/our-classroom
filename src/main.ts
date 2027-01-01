import {
  CircleGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { places } from './content/content.ts';
import { distanceToFit } from './framing.ts';
import { ROOMS } from './rooms.ts';

// A plain list of the words, until the picture board arrives in commit 4.
document.querySelector('#places')!.append(
  ...places.map(({ name, pupilWords }) => {
    const title = document.createElement('strong');
    title.textContent = name;
    const item = document.createElement('li');
    item.append(title, pupilWords);
    return item;
  }),
);

// A placeholder: the classroom floor at its real size. The real room arrives in commits 6 to 9.
const canvas = document.querySelector<HTMLCanvasElement>('#room')!;
const renderer = new WebGLRenderer({ canvas, antialias: true });

const scene = new Scene();
scene.background = new Color('#fbf6ea');

const { width, depth } = ROOMS.classroom;
const floor = new Mesh(new PlaneGeometry(width, depth), new MeshBasicMaterial({ color: '#ead9be' }));
floor.rotation.x = -Math.PI / 2; // planes start upright, so lay it flat
scene.add(floor);

// The camera looks from the front of the room, so a positive x is on the left of the picture.
const rugs = [
  { colour: '#f4a9c4', x: 2.6, z: -2 }, // art corner
  { colour: '#a9d47c', x: -2.6, z: -2 }, // sports corner
  { colour: '#bdb7f2', x: 0.6, z: 2.2 }, // calm corner
];
for (const { colour, x, z } of rugs) {
  const rug = new Mesh(new CircleGeometry(1.1, 48), new MeshBasicMaterial({ color: colour }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(x, 0.01, z); // just above the floor, so the two don't flicker
  scene.add(rug);
}

const camera = new PerspectiveCamera(40, 1, 0.1, 100);
const viewDirection = new Vector3(0, 1.2, -1).normalize();

function draw() {
  const { clientWidth, clientHeight } = canvas;
  if (clientWidth === 0 || clientHeight === 0) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // sharper than this costs battery for little gain
  renderer.setSize(clientWidth, clientHeight, false);
  camera.aspect = clientWidth / clientHeight;
  // The near edge of the floor looks biggest, so leave a third more room than its real size.
  camera.position.copy(viewDirection).multiplyScalar(distanceToFit(width * 1.35, depth * 1.2, camera.fov, camera.aspect));
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}

// Nothing moves yet, so it only draws when the canvas changes size.
new ResizeObserver(draw).observe(canvas);
