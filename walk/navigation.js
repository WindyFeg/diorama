import { Box3, Ray, Vector3, MathUtils } from 'three';

// Metres, Y up. The same limits are used by the modeller and the character.
export const banks = [[-10.8, -1.87, -10.35, 9.45], [2.28, 10.25, -10.35, -1.82]];
export const bridge = { start: -2.18, end: 2.58, z: -5.83, width: 1.88 };
export const stair = { top: -8.48, toe: -3.96, z: 7.86, width: 1.52, count: 18 };
export const storey = 3.33;
export const level = -.39;
const radius = .255;
const within = (v, a, b) => v >= a && v <= b;
export function bridgeHeight(x) {
  return .06 + .49 * Math.sin(Math.PI * (x - bridge.start) / (bridge.end - bridge.start));
}
export function stairHeight(distance, {toe, top, count} = stair) {
  // Follow the centres of the treads without jolting the camera on each riser.
  return storey * MathUtils.clamp((toe - distance) / (toe - top) + .5/count, 0, 1);
}

export class Navigation {
  solids = [];
  cameraBlocks = [];
  upperFloors = [];

  addUpperFloor(house, width, depth, balcony, flight) {
    house.updateWorldMatrix(true, false);
    this.upperFloors.push({local:house.matrixWorld.clone().invert(), width, depth, balcony, flight});
  }

  block(obj, cameraOnly = false) {
    obj.updateWorldMatrix(true, false);
    const bounds = new Box3().setFromObject(obj);
    if (!cameraOnly) this.solids.push(bounds);
    this.cameraBlocks.push(bounds.clone().expandByScalar(.12));
    return obj;
  }

  floor(x, z, y) {
    if (within(x, bridge.start, bridge.end) && Math.abs(z - bridge.z) < bridge.width/2 - radius)
      return bridgeHeight(x);
    if (!banks.some(([l,r,b,f]) => within(x,l+radius,r-radius) && within(z,b+radius,f-radius)))
      return null;
    if (within(x, -9.65, stair.toe) && Math.abs(z - stair.z) <= stair.width/2)
      return stairHeight(x);
    const point = new Vector3();
    for (const {local,width,depth,balcony,flight} of this.upperFloors) {
      point.set(x,0,z).applyMatrix4(local);
      if (Math.abs(point.x) > width/2 || !within(point.z,-depth/2,depth/2+balcony)) continue;
      if (flight && point.x >= flight.edge && within(point.z,flight.top,flight.toe))
        return stairHeight(point.z,flight);
      if (y > storey - .3) return storey;
    }
    return 0;
  }

  canStand(x, z, oldY) {
    const y = this.floor(x, z, oldY);
    if (y === null || Math.abs(oldY - y) > .28) return null;
    for (const {min, max} of this.solids) {
      if (min.y >= y + 1.72 || max.y <= y + .14) continue;
      const dx = Math.max(0, min.x - x, x - max.x);
      const dz = Math.max(0, min.z - z, z - max.z);
      if (dx*dx + dz*dz < radius*radius) return null;
    }
    return y;
  }

  move(pos, dx, dz) {
    const n = Math.ceil(Math.hypot(dx, dz) / .07);
    for (let i = 0; i < n; ++i) {
      const x = pos.x + dx/n, z = pos.z + dz/n;
      const yx = this.canStand(x, pos.z, pos.y);
      if (yx !== null) pos.set(x, yx, pos.z);
      const yz = this.canStand(pos.x, z, pos.y);
      if (yz !== null) pos.set(pos.x, yz, z);
    }
  }

  // Keep the follow camera on the player's side of walls and underneath balconies.
  cameraDistance(origin, direction, distance) {
    const ray = new Ray(origin, direction), hit = new Vector3();
    for (const box of this.cameraBlocks) {
      if (box.containsPoint(origin)) return 0;
      if (ray.intersectBox(box, hit)) distance = Math.min(distance, hit.distanceTo(origin));
    }
    return distance;
  }
}
