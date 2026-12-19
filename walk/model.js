import * as T from 'three';
import regions from '../textures/sam.json' with { type: 'json' };

export const PI = Math.PI;
export const rand = (min, max) => min + (max - min) * T.MathUtils.seededRandom();
export const pick = list => list[Math.floor(rand(0, list.length))];
export const signs = [-1, 1];

// Pixel anchors identify parts of the registered photo, not arbitrary SAM colours.
export function region(x, y) {
  const distance = ([u, v, w, h]) => ((x-u)/w-.5)**2 + ((y-v)/h-.5)**2;
  return regions.reduce((a, b) => distance(a) < distance(b) ? a : b);
}

// SAM often separates a shutter, the frame and the glazing of the same window.
export function fromPhoto(obj, anchor) {
  if (!anchor) return obj;
  const pixels = Array.isArray(anchor[0]) ? anchor : [anchor];
  const [bounds,...fragments] = pixels.map(([x,y]) => region(x,y));
  obj.userData.samBounds = bounds;
  if (fragments.length) obj.userData.samFragments = fragments;
  return obj;
}

export function group(parent, name, x = 0, y = 0, z = 0, yaw = 0, anchor) {
  const obj = new T.Group();
  obj.name = name;
  obj.position.set(x, y, z);
  obj.rotation.y = yaw;
  parent.add(obj);
  return fromPhoto(obj,anchor);
}

function finish(name, color, texture, extras = {}) {
  const m = new T.MeshStandardMaterial({ name, color, roughness: .91, ...extras });
  if (texture) m.userData.finish = texture;
  return m;
}

export const plaster = finish('Limewash', 0xffffff, 'lime');
export const plasterShade = finish('Old limewash', 0xe6dfbe, 'lime');
export const stone = finish('Weathered stone', 0xaca89c, 'mineral');
export const cap = finish('Limestone', 0xd5cdb7, 'mineral');
export const moss = finish('Moss', 0x738040, 'mineral');
export const brick = [0x827764, 0x988774, 0x6c685a, 0x9b937a].map(c => finish('Basalt', c, 'mineral'));
export const paving = [0xc9b08b, 0xa9987d, 0xbfad92, 0xb1a68d].map(c => finish('Paving', c, 'mineral'));
export const timber = finish('Ironwood', 0x66402a, 'grain');
export const dark = finish('Teak', 0x472d22, 'grain');
export const wood = finish('Oiled wood', 0x986039, 'grain');
export const bamboo = finish('Bamboo', 0xe2ab65, 'grain');
export const clay = [0x965f42, 0xad7458, 0x835d48, 0xa47154, 0x865b46].map(c => finish('Fired clay', c, 'mineral'));
export const iron = finish('Wrought iron', 0x373733, null, { metalness: .35, roughness: .55 });
export const brass = finish('Brass', 0xe9a848, null, { metalness: .37, roughness: .37 });
export const leaf = [0x405428, 0x778735, 0x5f772d, 0x96a749, 0x375737];
export const lanternSilk = finish('Amber silk', 0xff7c29, null, { emissive: 0xff6b12, emissiveIntensity: .9 });
export const glass = finish('Paper screens', 0x733d1d, null, { emissive: 0xff8e30, emissiveIntensity: .14 });
export const water = finish('Canal', 0x397b72, null, { transparent: true, opacity: .83, roughness: .15 });

const colors = new Map();
const cube = new T.BoxGeometry();
const sphere = new T.SphereGeometry(1, 12, 8);
const pebble = new T.IcosahedronGeometry(1, 0);
const cylinders = new Map();
const rings = new Map();
const up = new T.Vector3(0, 1, 0);

export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  if (typeof mat === 'number') {
    if (!colors.has(mat)) colors.set(mat, finish('Pigment', mat));
    mat = colors.get(mat);
  }
  const obj = new T.Mesh(geo, mat);
  obj.position.set(x, y, z);
  obj.receiveShadow = obj.castShadow = mat !== water && mat !== lanternSilk;
  parent.add(obj);
  return obj;
}

export function box(parent, mat, x, y, z, w, h, d) {
  const obj = mesh(parent, cube, mat, x, y, z);
  obj.scale.set(w, h, d);
  return obj;
}

export function oval(parent, mat, x, y, z, rx, ry, rz, rough = false) {
  const obj = mesh(parent, rough ? pebble : sphere, mat, x, y, z);
  obj.scale.set(rx, ry, rz);
  return obj;
}

export function cylinder(parent, mat, x, y, z, radius, height, top = 1, sides = 10) {
  const key = `${top}:${sides}`;
  if (!cylinders.has(key)) cylinders.set(key, new T.CylinderGeometry(top, 1, 1, sides));
  const obj = mesh(parent, cylinders.get(key), mat, x, y, z);
  obj.scale.set(radius, height, radius);
  return obj;
}

export function rod(parent, mat, a, b, r, top = 1, sides = 7) {
  const start = new T.Vector3(...a), end = new T.Vector3(...b);
  const c = start.clone().lerp(end, .5);
  const obj = cylinder(parent, mat, c.x, c.y, c.z, r, start.distanceTo(end), top, sides);
  obj.quaternion.setFromUnitVectors(up, end.sub(start).normalize());
  return obj;
}

export function tube(parent, mat, points, radius, steps = 16) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  return mesh(parent, new T.TubeGeometry(path, steps, radius, 6, false), mat);
}

export function ring(parent, mat, x, y, z, radius, width) {
  const key = `${radius}:${width}`;
  if (!rings.has(key)) rings.set(key, new T.TorusGeometry(radius,width,6,24));
  return mesh(parent,rings.get(key),mat,x,y,z);
}

// Keep the editable GLB hierarchy, but draw repeated parts in batches in the viewer.
export function batch(root) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const batches = new Map();
  root.traverse(obj => {
    if (!obj.isMesh) return;
    const key = `${obj.geometry.id}:${obj.material.id}`;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(obj);
  });
  for (const parts of batches.values()) {
    if (parts.length < 2) continue;
    const [one] = parts;
    const instances = new T.InstancedMesh(one.geometry, one.material, parts.length);
    instances.castShadow = one.castShadow;
    instances.receiveShadow = one.receiveShadow;
    parts.forEach((obj, i) => {
      instances.setMatrixAt(i, obj.matrixWorld.premultiply(inverse));
      obj.removeFromParent();
    });
    root.add(instances);
  }
}
