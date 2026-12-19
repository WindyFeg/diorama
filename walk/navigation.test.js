import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import regions from '../textures/sam.json' with { type: 'json' };
import { town } from './canal.js';
import { Navigation, storey, bridgeHeight } from './navigation.js';

const nav = new Navigation();
const { root, boats } = town(nav);
const spawn = () => new Vector3(-2.84,0,7.29);

function reach(p,x,z,y=0) {
  nav.move(p,x-p.x,z-p.z);
  assert.ok(p.distanceTo(new Vector3(x,y,z)) < .001, `Blocked at ${p.toArray()} heading to ${x},${y},${z}`);
}

test('only the cast shadow and corner sparkle are outside the 3D model', () => {
  const used = new Set();
  root.traverse(({userData}) => {
    if (userData.samBounds) used.add(userData.samBounds);
    for (const part of userData.samFragments ?? []) used.add(part);
  });
  assert.deepEqual(regions.filter(r => !used.has(r)),[[736,575,93,52],[898,641,38,40]]);
});

test('workshop → west alley → merchant house → canal', () => {
  const p = spawn();
  reach(p,-2.84,-1.57);
  reach(p,-10.33,-1.57);
  reach(p,-10.33,-6.535);
  reach(p,-2.84,-6.535);
});

test('west quay → bridge → east porch → tea house → rear alley', () => {
  const p = spawn();
  reach(p,-2.84,-5.83);
  reach(p,.2,-5.83,bridgeHeight(.2));
  reach(p,3.03,-5.83);
  reach(p,3.03,-3.51);
  reach(p,6.55,-3.51);
  reach(p,6.55,-9.76);
});

test('stair landing → upstairs room → gallery and back down', () => {
  const p = spawn();
  reach(p,-2.84,7.86);
  reach(p,-8.81,7.86,storey);
  reach(p,-8.81,4,storey);
  reach(p,-3.5,4,storey);
  reach(p,-8.81,4,storey);
  reach(p,-8.81,7.86,storey);
  reach(p,-2.84,7.86);
});

test('merchant house stairs and upper room in both directions', () => {
  const p = spawn();
  reach(p,-2.84,-6.535);
  reach(p,-5.45,-6.535);
  reach(p,-5.45,-8.25);
  reach(p,-9.08,-8.25,storey);
  reach(p,-9.08,-6.535,storey);
  reach(p,-6.92,-6.535,storey);
  reach(p,-9.08,-6.535,storey);
  reach(p,-9.08,-8.25,storey);
  reach(p,-5.45,-8.25);
  reach(p,-5.45,-6.535);
  reach(p,-2.84,-6.535);
});

test('tea house stairs lead to the gallery directly above the porch', () => {
  const p = spawn();
  reach(p,-2.84,-5.83);
  reach(p,3.03,-5.83);
  reach(p,3.03,-3.51);
  reach(p,6.55,-3.51);
  reach(p,6.55,-5.57);
  reach(p,7.81,-5.57);
  reach(p,7.81,-4.86);
  reach(p,8.9,-4.86);
  reach(p,8.9,-8.43,storey);
  reach(p,6.55,-8.43,storey);
  reach(p,6.55,-3.76,storey);
  nav.move(p,0,2);
  assert.ok(p.z < -3.55 && p.y === storey);
  reach(p,6.55,-8.43,storey);
  reach(p,8.9,-8.43,storey);
  reach(p,8.9,-4.86);
});

test('solid wall, open door, water and island perimeter', () => {
  const p = spawn();
  nav.move(p,16,0);
  assert.ok(p.x < -2);
  nav.move(p,0,18);
  assert.ok(p.z < 9.45);
  reach(p,-2.84,5);
  nav.move(p,-16,0);
  assert.ok(p.x > -4.2);
  reach(p,-2.84,4);
  reach(p,-6.9,4);
  assert.equal(boats.length,3);
  for (const boat of boats) assert.equal(nav.floor(boat.position.x,boat.position.z,0),null);
});
