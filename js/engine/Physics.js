import * as THREE from 'three';
export class Physics {
  constructor() { this.colliders = []; this.gravity = -25; }
  addBoxCollider(mesh) { mesh.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(mesh); this.colliders.push({ box, mesh }); return box; }
  addCollider(box) { this.colliders.push({ box }); }
  resolveMovement(position, radius, delta) {
    const nextPos = position.clone().add(delta);
    const sphere = new THREE.Box3(new THREE.Vector3(nextPos.x - radius, nextPos.y - 1, nextPos.z - radius), new THREE.Vector3(nextPos.x + radius, nextPos.y + 1.8, nextPos.z + radius));
    const newPos = nextPos.clone(); let collided = false;
    for (const c of this.colliders) {
      if (sphere.intersectsBox(c.box)) {
        const dxLeft = c.box.max.x - sphere.min.x; const dxRight = sphere.max.x - c.box.min.x;
        const dzFront = c.box.max.z - sphere.min.z; const dzBack = sphere.max.z - c.box.min.z;
        const minX = Math.min(dxLeft, dxRight); const minZ = Math.min(dzFront, dzBack);
        if (minX < minZ) newPos.x += (dxLeft < dxRight ? -dxLeft : dxRight);
        else newPos.z += (dzFront < dzBack ? -dzFront : dzBack);
        collided = true;
      }
    }
    return { position: newPos, collided };
  }
  getGroundHeight(x, z) {
    let h = 0;
    for (const c of this.colliders) {
      if (x >= c.box.min.x && x <= c.box.max.x && z >= c.box.min.z && z <= c.box.max.z) {
        if (c.box.max.y < 3) h = Math.max(h, c.box.max.y);
      }
    }
    return h;
  }
}
