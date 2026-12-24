import * as THREE from 'three';

export class Physics {
  constructor() {
    this.colliders = [];
    this.gravity = -25;
  }
  addCollider(box) {
    this.colliders.push({ box });
  }
  resolve(pos, radius, delta) {
    const next = pos.clone().add(delta);
    const b = new THREE.Box3(
      new THREE.Vector3(next.x - radius, next.y - 1, next.z - radius),
      new THREE.Vector3(next.x + radius, next.y + 1.8, next.z + radius)
    );
    for (const c of this.colliders) {
      if (b.intersectsBox(c.box)) {
        const dxL = c.box.max.x - b.min.x, dxR = b.max.x - c.box.min.x;
        const dzF = c.box.max.z - b.min.z, dzB = b.max.z - c.box.min.z;
        const mX = Math.min(dxL, dxR), mZ = Math.min(dzF, dzB);
        if (mX < mZ) next.x += (dxL < dxR ? -dxL : dxR);
        else next.z += (dzF < dzB ? -dzF : dzB);
      }
    }
    return { position: next };
  }
  ground(x, z) {
    let h = 0;
    for (const c of this.colliders) {
      if (x >= c.box.min.x && x <= c.box.max.x && z >= c.box.min.z && z <= c.box.max.z && c.box.max.y < 3) {
        h = Math.max(h, c.box.max.y);
      }
    }
    return h;
  }
}
