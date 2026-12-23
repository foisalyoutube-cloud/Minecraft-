import * as THREE from 'three';

interface Particle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
  rotX: number;
  rotY: number;
  gravity: number;
}

const MAX_PARTICLES = 180;
const _dummy = new THREE.Object3D();

export class ParticlePool {
  private mesh: THREE.InstancedMesh;
  private particles: Particle[] = [];
  private cursor = 0;

  constructor(scene: THREE.Scene) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.02,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX_PARTICLES);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        size: 0.1,
        color: new THREE.Color(0xffffff),
        rotX: 0,
        rotY: 0,
        gravity: 16,
      });
      _dummy.position.set(0, -100, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
      this.mesh.setColorAt(i, new THREE.Color(0xffffff));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);
  }

  burst(
    x: number,
    y: number,
    z: number,
    hexColor: number,
    count = 14,
    speed = 3.6,
    sizeBase = 0.11,
    gravity = 17
  ) {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.cursor];
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;
      p.active = true;
      p.pos.set(x + (Math.random() - 0.5) * 0.72, y + (Math.random() - 0.5) * 0.72, z + (Math.random() - 0.5) * 0.72);
      const angle = Math.random() * Math.PI * 2;
      const horiz = (0.35 + Math.random() * 0.85) * speed;
      p.vel.set(Math.cos(angle) * horiz, (0.4 + Math.random() * 0.9) * speed, Math.sin(angle) * horiz);
      p.maxLife = 0.36 + Math.random() * 0.38;
      p.life = p.maxLife;
      p.size = sizeBase * (0.7 + Math.random() * 0.65);
      p.rotX = Math.random() * Math.PI;
      p.rotY = Math.random() * Math.PI;
      p.gravity = gravity;
      p.color.setHex(hexColor);
      // Slight natural tint variation
      const shift = 0.86 + Math.random() * 0.28;
      p.color.multiplyScalar(shift);
      this.mesh.setColorAt(this.cursor === 0 ? MAX_PARTICLES - 1 : this.cursor - 1, p.color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number) {
    let dirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.rotX += dt * 6;
      p.rotY += dt * 4.5;
      const scale = p.size * Math.min(1, (p.life / p.maxLife) * 2.2);
      _dummy.position.copy(p.pos);
      _dummy.rotation.set(p.rotX, p.rotY, 0);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose() {
    this.mesh.parent?.remove(this.mesh);
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
