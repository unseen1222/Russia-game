import * as THREE from 'three';

export class ThirdPersonCamera {
  constructor(camera, target) {
    this.camera = camera;
    this.target = target;
    this.distance = 7;
    this.height = 3.2;
    this.yaw = 0;
    this.pitch = 0.35;
    this.sensitivity = 0.0025;
  }

  update(dt, input) {
    const rot = input.getCameraRotation();
    this.yaw -= rot.dx * this.sensitivity;
    this.pitch += rot.dy * this.sensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -0.2, 1.2);

    const tx = this.target.position.x;
    const ty = this.target.position.y + 1.6;
    const tz = this.target.position.z;

    const desired = new THREE.Vector3(
      tx + Math.sin(this.yaw) * Math.cos(this.pitch) * this.distance,
      ty + Math.sin(this.pitch) * this.distance + this.height * 0.4,
      tz + Math.cos(this.yaw) * Math.cos(this.pitch) * this.distance
    );

    this.camera.position.lerp(desired, Math.min(1, dt * 10));
    this.camera.lookAt(tx, ty, tz);
  }
}
