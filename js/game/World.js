import * as THREE from 'three';

export class World {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    this.lights = {};
    this.timeOfDay = 0.4;
    this.weather = 'clear';
    this.buildTerrain();
    this.setupLighting();
    this.setupSky();
  }

  buildTerrain() {
    const size = 200;
    const seg = 80;
    const geo = new THREE.PlaneGeometry(size, size, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const positions = geo.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      const dist = Math.hypot(x, z);
      const hill = Math.max(0, (dist - 40) * 0.04);
      const noise = Math.sin(x * 0.15) * Math.cos(z * 0.13) * hill;
      positions.setY(i, noise);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: 0x3f5a2a, roughness: 0.95 });
    const ground = new THREE.Mesh(geo, mat);
    ground.receiveShadow = true;
    ground.name = 'ground';
    this.scene.add(ground);

    // Трава — инстансированные кустики
    const bushGeo = new THREE.IcosahedronGeometry(0.4, 0);
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x2d4a1a, roughness: 1 });
    for (let i = 0; i < 300; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 15 + Math.random() * 75;
      const bush = new THREE.Mesh(bushGeo, bushMat);
      bush.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
      const s = 0.5 + Math.random() * 1.3;
      bush.scale.set(s, s * 0.6, s);
      bush.castShadow = true;
      this.scene.add(bush);
    }

    // Камни
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x6a6a6a, roughness: 1, flatShading: true });
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 20 + Math.random() * 60;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 + Math.random() * 0.8, 0), rockMat);
      rock.position.set(Math.cos(a) * r, 0.3, Math.sin(a) * r);
      rock.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      rock.castShadow = true;
      this.scene.add(rock);
    }

    this.buildTrees();
  }

  buildTrees() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1e3a12, roughness: 0.9 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x1a4a2a, roughness: 0.9 });

    const makeTree = (x, z, type = 'pine') => {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3, 6), trunkMat);
      trunk.position.y = 1.5;
      trunk.castShadow = true;
      g.add(trunk);

      if (type === 'pine') {
        for (let i = 0; i < 4; i++) {
          const leaves = new THREE.Mesh(new THREE.ConeGeometry(1.5 - i * 0.3, 1.6, 7), pineMat);
          leaves.position.y = 2.5 + i * 1.0;
          leaves.castShadow = true;
          g.add(leaves);
        }
      } else {
        const leaves = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 6), leafMat);
        leaves.position.y = 3.8;
        leaves.castShadow = true;
        g.add(leaves);
      }

      g.position.set(x, 0, z);
      this.scene.add(g);

      const box = new THREE.Box3(
        new THREE.Vector3(x - 0.4, 0, z - 0.4),
        new THREE.Vector3(x + 0.4, 3, z + 0.4)
      );
      this.physics.addCollider(box);
    };

    for (let i = 0; i < 80; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 32 + Math.random() * 55;
      makeTree(Math.cos(a) * r, Math.sin(a) * r, Math.random() < 0.7 ? 'pine' : 'oak');
    }
  }

  setupSky() {
    const skyGeo = new THREE.SphereGeometry(400, 32, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        topColor: { value: new THREE.Color(0x3a6ea5) },
        bottomColor: { value: new THREE.Color(0xcfe0ec) },
        offset: { value: 20 },
        exponent: { value: 0.7 }
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPos.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + offset).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
        }
      `
    });
    this.sky = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.sky);
  }

  setupLighting() {
    this.lights.ambient = new THREE.AmbientLight(0x8b9bb0, 0.5);
    this.scene.add(this.lights.ambient);

    this.lights.sun = new THREE.DirectionalLight(0xfff2d0, 2.2);
    this.lights.sun.position.set(40, 60, 30);
    this.lights.sun.castShadow = true;
    this.lights.sun.shadow.mapSize.set(2048, 2048);
    const d = 80;
    this.lights.sun.shadow.camera.left = -d;
    this.lights.sun.shadow.camera.right = d;
    this.lights.sun.shadow.camera.top = d;
    this.lights.sun.shadow.camera.bottom = -d;
    this.lights.sun.shadow.camera.far = 250;
    this.lights.sun.shadow.bias = -0.0005;
    this.scene.add(this.lights.sun);
    this.scene.add(this.lights.sun.target);

    this.lights.hemi = new THREE.HemisphereLight(0xb0c8ff, 0x4a3a20, 0.6);
    this.scene.add(this.lights.hemi);
  }

  update(dt, elapsed) {
    this.timeOfDay = (0.25 + elapsed * 0.002) % 1;
    const angle = this.timeOfDay * Math.PI * 2 - Math.PI / 2;
    const sunY = Math.sin(angle) * 80;
    const sunX = Math.cos(angle) * 60;
    this.lights.sun.position.set(sunX, sunY + 10, 30);
    this.lights.sun.target.position.set(0, 0, 0);

    const dayFactor = THREE.MathUtils.clamp(sunY / 60, 0, 1);
    this.lights.sun.intensity = 0.3 + dayFactor * 2.2;
    this.lights.ambient.intensity = 0.2 + dayFactor * 0.5;
    this.lights.hemi.intensity = 0.2 + dayFactor * 0.6;

    const sunset = Math.max(0, 1 - Math.abs(sunY) / 40);
    this.lights.sun.color.setRGB(1, 0.85 - sunset * 0.15, 0.7 - sunset * 0.3);

    if (this.scene.fog) {
      const fogColor = new THREE.Color(0x9ba7b0).lerp(new THREE.Color(0x1a2030), 1 - dayFactor);
      this.scene.fog.color.copy(fogColor);
    }

    if (this.sky) {
      const topDay = new THREE.Color(0x3a6ea5);
      const topNight = new THREE.Color(0x0a1020);
      const botDay = new THREE.Color(0xcfe0ec);
      const botNight = new THREE.Color(0x1a2230);
      this.sky.material.uniforms.topColor.value.copy(topNight).lerp(topDay, dayFactor);
      this.sky.material.uniforms.bottomColor.value.copy(botNight).lerp(botDay, dayFactor);
    }
  }
}
