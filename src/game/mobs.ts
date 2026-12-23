import * as THREE from 'three';
import { BlockId } from './types';
import { BLOCK_DEFS } from './blocks';
import { VoxelWorld } from './world';

export type MobKind = 'sheep' | 'pig' | 'slime' | 'crawler';

export interface MobEntity {
  id: number;
  kind: MobKind;
  group: THREE.Group;
  legs: THREE.Mesh[];
  head?: THREE.Object3D;
  bodyMaterials: THREE.MeshStandardMaterial[];
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  walkPhase: number;
  wanderTimer: number;
  wanderYaw: number;
  hp: number;
  maxHp: number;
  hurtTimer: number;
  fuseTimer: number; // for night crawler telegraph
  hopTimer: number;
  onGround: boolean;
  hostile: boolean;
}

let nextMobId = 1;

function makePart(
  w: number,
  h: number,
  d: number,
  color: number,
  roughness = 0.85,
  metalness = 0.02,
  emissive = 0x000000,
  opacity = 1
): { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial } {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    transparent: opacity < 1,
    opacity,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh, mat };
}

export function createMobMesh(kind: MobKind): {
  group: THREE.Group;
  legs: THREE.Mesh[];
  head?: THREE.Object3D;
  bodyMaterials: THREE.MeshStandardMaterial[];
} {
  const group = new THREE.Group();
  const legs: THREE.Mesh[] = [];
  const bodyMaterials: THREE.MeshStandardMaterial[] = [];

  if (kind === 'sheep') {
    // Grounded bottom-center pivot: legs height = 0.42
    const woolColor = Math.random() > 0.15 ? 0xf2eee5 : 0xdccfc0;
    const body = makePart(0.68, 0.56, 0.96, woolColor, 0.96);
    body.mesh.position.set(0, 0.68, 0);
    group.add(body.mesh);
    bodyMaterials.push(body.mat);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.82, 0.52);
    const skull = makePart(0.4, 0.36, 0.46, 0x3b3531, 0.88);
    skull.mesh.position.set(0, 0, 0.14);
    headGroup.add(skull.mesh);
    bodyMaterials.push(skull.mat);
    const fleeceCap = makePart(0.44, 0.16, 0.32, woolColor, 0.96);
    fleeceCap.mesh.position.set(0, 0.18, 0.08);
    headGroup.add(fleeceCap.mesh);
    bodyMaterials.push(fleeceCap.mat);
    // Eyes
    const eyeL = makePart(0.06, 0.06, 0.04, 0x111111, 0.3);
    eyeL.mesh.position.set(-0.12, 0.05, 0.37);
    const eyeR = makePart(0.06, 0.06, 0.04, 0x111111, 0.3);
    eyeR.mesh.position.set(0.12, 0.05, 0.37);
    headGroup.add(eyeL.mesh, eyeR.mesh);
    group.add(headGroup);

    for (const [lx, lz] of [
      [-0.2, 0.3],
      [0.2, 0.3],
      [-0.2, -0.3],
      [0.2, -0.3],
    ]) {
      const leg = makePart(0.18, 0.42, 0.18, 0x3f3732, 0.9);
      leg.mesh.position.set(lx, 0.21, lz);
      group.add(leg.mesh);
      legs.push(leg.mesh);
      bodyMaterials.push(leg.mat);
    }
    return { group, legs, head: headGroup, bodyMaterials };
  }

  if (kind === 'pig') {
    const body = makePart(0.64, 0.5, 0.9, 0xe89ea0, 0.82);
    body.mesh.position.set(0, 0.56, 0);
    group.add(body.mesh);
    bodyMaterials.push(body.mat);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.68, 0.48);
    const head = makePart(0.46, 0.44, 0.42, 0xf0a8aa, 0.8);
    head.mesh.position.set(0, 0, 0.14);
    headGroup.add(head.mesh);
    bodyMaterials.push(head.mat);
    const snout = makePart(0.24, 0.16, 0.1, 0xd87b7f, 0.72);
    snout.mesh.position.set(0, -0.06, 0.36);
    headGroup.add(snout.mesh);
    const eyeL = makePart(0.06, 0.06, 0.04, 0x1a1515, 0.25);
    eyeL.mesh.position.set(-0.15, 0.06, 0.35);
    const eyeR = makePart(0.06, 0.06, 0.04, 0x1a1515, 0.25);
    eyeR.mesh.position.set(0.15, 0.06, 0.35);
    headGroup.add(eyeL.mesh, eyeR.mesh);
    group.add(headGroup);

    for (const [lx, lz] of [
      [-0.2, 0.28],
      [0.2, 0.28],
      [-0.2, -0.28],
      [0.2, -0.28],
    ]) {
      const leg = makePart(0.18, 0.32, 0.18, 0xd88e90, 0.85);
      leg.mesh.position.set(lx, 0.16, lz);
      group.add(leg.mesh);
      legs.push(leg.mesh);
      bodyMaterials.push(leg.mat);
    }
    return { group, legs, head: headGroup, bodyMaterials };
  }

  if (kind === 'slime') {
    const outer = makePart(0.76, 0.76, 0.76, 0x52d46e, 0.28, 0.08, 0x0d2a12, 0.72);
    outer.mesh.position.set(0, 0.38, 0);
    group.add(outer.mesh);
    bodyMaterials.push(outer.mat);
    const core = makePart(0.46, 0.46, 0.46, 0x2d9c45, 0.55);
    core.mesh.position.set(0, 0.38, 0);
    group.add(core.mesh);
    bodyMaterials.push(core.mat);
    const eyeL = makePart(0.12, 0.12, 0.08, 0x152b18, 0.2);
    eyeL.mesh.position.set(-0.18, 0.46, 0.28);
    const eyeR = makePart(0.12, 0.12, 0.08, 0x152b18, 0.2);
    eyeR.mesh.position.set(0.18, 0.46, 0.28);
    group.add(eyeL.mesh, eyeR.mesh);
    return { group, legs, bodyMaterials };
  }

  // Night Crawler (hostile green moss-stone stalker with glowing eyes & swell telegraph)
  const torso = makePart(0.56, 0.92, 0.34, 0x428f3d, 0.86);
  torso.mesh.position.set(0, 0.88, 0);
  group.add(torso.mesh);
  bodyMaterials.push(torso.mat);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0);
  const head = makePart(0.54, 0.54, 0.54, 0x4ea348, 0.84);
  headGroup.add(head.mesh);
  bodyMaterials.push(head.mat);
  const eyeL = makePart(0.12, 0.12, 0.06, 0x121810, 0.2, 0, 0x6dff57);
  eyeL.mesh.position.set(-0.14, 0.06, 0.26);
  const eyeR = makePart(0.12, 0.12, 0.06, 0x121810, 0.2, 0, 0x6dff57);
  eyeR.mesh.position.set(0.14, 0.06, 0.26);
  const mouth = makePart(0.24, 0.16, 0.06, 0x161f14, 0.5);
  mouth.mesh.position.set(0, -0.1, 0.26);
  headGroup.add(eyeL.mesh, eyeR.mesh, mouth.mesh);
  group.add(headGroup);

  for (const [lx, lz] of [
    [-0.18, 0.2],
    [0.18, 0.2],
    [-0.18, -0.2],
    [0.18, -0.2],
  ]) {
    const leg = makePart(0.22, 0.46, 0.22, 0x357630, 0.9);
    leg.mesh.position.set(lx, 0.23, lz);
    group.add(leg.mesh);
    legs.push(leg.mesh);
    bodyMaterials.push(leg.mat);
  }
  return { group, legs, head: headGroup, bodyMaterials };
}

export class MobManager {
  mobs: MobEntity[] = [];
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  spawnMob(kind: MobKind, x: number, y: number, z: number): MobEntity {
    const { group, legs, head, bodyMaterials } = createMobMesh(kind);
    group.position.set(x, y, z);
    this.scene.add(group);
    const maxHp = kind === 'crawler' ? 12 : kind === 'slime' ? 8 : 6;
    const mob: MobEntity = {
      id: nextMobId++,
      kind,
      group,
      legs,
      head,
      bodyMaterials,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      yaw: Math.random() * Math.PI * 2,
      walkPhase: Math.random() * 10,
      wanderTimer: 1 + Math.random() * 4,
      wanderYaw: Math.random() * Math.PI * 2,
      hp: maxHp,
      maxHp,
      hurtTimer: 0,
      fuseTimer: 0,
      hopTimer: 0.8 + Math.random() * 1.4,
      onGround: false,
      hostile: kind === 'crawler',
    };
    this.mobs.push(mob);
    return mob;
  }

  seedInitialCreatures(world: VoxelWorld) {
    this.clear();
    const spots: Array<[MobKind, number, number]> = [
      ['sheep', -8, 6],
      ['sheep', -10, 9],
      ['sheep', 11, -7],
      ['pig', 9, 10],
      ['pig', -13, -9],
      ['slime', 17, 6],
    ];
    for (const [kind, sx, sz] of spots) {
      const th = world.getTerrainHeight(sx, sz).height;
      if (th > 19) {
        this.spawnMob(kind, sx + 0.5, th + 1.1, sz + 0.5);
      }
    }
  }

  private findSolidBelow(world: VoxelWorld, x: number, y: number, z: number): boolean {
    const b = world.getBlock(x, y, z);
    return b !== BlockId.Air && BLOCK_DEFS[b].solid;
  }

  update(
    dt: number,
    world: VoxelWorld,
    playerPos: THREE.Vector3,
    isNight: boolean,
    isSurvival: boolean,
    callbacks: {
      onPlayerHurt: (dmg: number, dirX: number, dirZ: number) => void;
      onCrawlerExplode: (pos: THREE.Vector3) => void;
      onCrawlerSizzle: () => void;
    }
  ) {
    // Spawn hostile night crawlers in Survival at night
    if (isSurvival && isNight) {
      const hostiles = this.mobs.filter((m) => m.hostile).length;
      if (hostiles < 3 && Math.random() < dt * 0.28) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 16 + Math.random() * 14;
        const sx = Math.floor(playerPos.x + Math.cos(ang) * dist);
        const sz = Math.floor(playerPos.z + Math.sin(ang) * dist);
        const th = world.getTerrainHeight(sx, sz).height;
        if (th > 18) {
          this.spawnMob('crawler', sx + 0.5, th + 1.1, sz + 0.5);
        }
      }
    }

    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];

      // Despawn crawlers far away in daylight
      if (m.hostile && (!isNight || !isSurvival) && m.pos.distanceTo(playerPos) > 10) {
        this.removeMob(i);
        continue;
      }

      if (m.hurtTimer > 0) {
        m.hurtTimer = Math.max(0, m.hurtTimer - dt);
        const flash = m.hurtTimer > 0;
        for (const mat of m.bodyMaterials) {
          mat.emissive.setHex(flash ? 0x661616 : m.kind === 'crawler' && m.fuseTimer > 0 ? 0x444422 : 0x000000);
        }
      }

      const toPlayerX = playerPos.x - m.pos.x;
      const toPlayerZ = playerPos.z - m.pos.z;
      const distPlayer = Math.hypot(toPlayerX, toPlayerZ);

      let moveSpeed = 0;
      if (m.hostile && isSurvival && distPlayer < 18) {
        m.yaw = Math.atan2(toPlayerX, toPlayerZ);
        if (distPlayer < 3.1) {
          if (m.fuseTimer === 0) callbacks.onCrawlerSizzle();
          m.fuseTimer += dt;
          // Swell & flash windup telegraph
          const swell = 1 + Math.sin(m.fuseTimer * 24) * 0.08 + m.fuseTimer * 0.22;
          m.group.scale.set(swell, 1 + m.fuseTimer * 0.06, swell);
          const flashBright = Math.floor(m.fuseTimer * 10) % 2 === 0;
          for (const mat of m.bodyMaterials) {
            mat.emissive.setHex(flashBright ? 0x88aa44 : 0x111111);
          }
          if (m.fuseTimer >= 1.15) {
            callbacks.onCrawlerExplode(m.pos.clone());
            if (distPlayer < 5.5) {
              const dmg = Math.max(2, Math.round((1 - distPlayer / 5.5) * 9));
              callbacks.onPlayerHurt(dmg, toPlayerX / Math.max(0.1, distPlayer), toPlayerZ / Math.max(0.1, distPlayer));
            }
            this.removeMob(i);
            continue;
          }
        } else {
          m.fuseTimer = Math.max(0, m.fuseTimer - dt * 1.4);
          m.group.scale.set(1, 1, 1);
          moveSpeed = 2.6;
        }
      } else {
        m.fuseTimer = 0;
        m.group.scale.set(1, 1, 1);
        m.wanderTimer -= dt;
        if (m.wanderTimer <= 0) {
          m.wanderTimer = 2 + Math.random() * 4;
          if (Math.random() < 0.65) {
            m.wanderYaw = Math.random() * Math.PI * 2;
          } else {
            m.wanderYaw = -999; // idle pause
          }
        }
        if (m.wanderYaw > -100) {
          let diff = m.wanderYaw - m.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          m.yaw += diff * Math.min(1, dt * 3);
          moveSpeed = m.kind === 'slime' ? 1.5 : 1.15;
        }
      }

      // Gravity & horizontal movement
      m.vel.y -= 20 * dt;
      if (m.kind === 'slime') {
        m.hopTimer -= dt;
        if (m.onGround && m.hopTimer <= 0) {
          m.vel.y = 6.2;
          m.hopTimer = 1.2 + Math.random() * 1.1;
          m.onGround = false;
        }
      }

      const dirX = Math.sin(m.yaw);
      const dirZ = Math.cos(m.yaw);
      m.vel.x += (dirX * moveSpeed - m.vel.x) * Math.min(1, dt * 6);
      m.vel.z += (dirZ * moveSpeed - m.vel.z) * Math.min(1, dt * 6);

      // Step up 1-block ledges
      const nx = m.pos.x + m.vel.x * dt;
      const nz = m.pos.z + m.vel.z * dt;
      const footY = Math.floor(m.pos.y + 0.05);
      if (this.findSolidBelow(world, nx, footY, nz)) {
        if (!this.findSolidBelow(world, nx, footY + 1, nz) && m.onGround) {
          m.vel.y = 6.4;
          m.onGround = false;
        } else {
          m.vel.x *= -0.4;
          m.vel.z *= -0.4;
          m.wanderYaw = m.yaw + Math.PI * 0.7;
        }
      } else {
        m.pos.x = nx;
        m.pos.z = nz;
      }

      // Vertical floor resolve
      const ny = m.pos.y + m.vel.y * dt;
      if (m.vel.y <= 0 && this.findSolidBelow(world, m.pos.x, Math.floor(ny), m.pos.z)) {
        m.pos.y = Math.floor(ny) + 1;
        m.vel.y = 0;
        m.onGround = true;
      } else {
        m.pos.y = Math.max(2, ny);
        m.onGround = false;
      }

      // Keep inside active play neighborhood
      if (Math.hypot(m.pos.x, m.pos.z) > 64) {
        m.wanderYaw = Math.atan2(-m.pos.x, -m.pos.z);
      }

      // Update mesh transform & limb swing
      m.group.position.copy(m.pos);
      m.group.rotation.y = m.yaw;

      const hSpeed = Math.hypot(m.vel.x, m.vel.z);
      if (hSpeed > 0.2 && m.legs.length === 4) {
        m.walkPhase += dt * hSpeed * 4.2;
        const swing = Math.sin(m.walkPhase) * 0.45;
        m.legs[0].rotation.x = swing;
        m.legs[1].rotation.x = -swing;
        m.legs[2].rotation.x = -swing;
        m.legs[3].rotation.x = swing;
      } else {
        m.legs.forEach((l) => {
          l.rotation.x *= 0.85;
        });
      }

      if (m.kind === 'slime') {
        const stretch = m.onGround ? 1 : Math.min(1.22, 1 + Math.abs(m.vel.y) * 0.04);
        m.group.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
      }
      if (m.head && m.kind !== 'crawler') {
        m.head.rotation.x = Math.sin(performance.now() * 0.001 + m.id) * 0.1;
      }
    }
  }

  raycastHit(origin: THREE.Vector3, dir: THREE.Vector3, maxDist = 4.2): MobEntity | null {
    let best: MobEntity | null = null;
    let bestD = maxDist;
    const toMob = new THREE.Vector3();
    for (const m of this.mobs) {
      toMob.set(m.pos.x, m.pos.y + 0.7, m.pos.z).sub(origin);
      const proj = toMob.dot(dir);
      if (proj < 0 || proj > bestD) continue;
      const perpSq = toMob.lengthSq() - proj * proj;
      if (perpSq < 0.72 * 0.72) {
        best = m;
        bestD = proj;
      }
    }
    return best;
  }

  damageMob(mob: MobEntity, dmg: number, knockX: number, knockZ: number): boolean {
    mob.hp -= dmg;
    mob.hurtTimer = 0.22;
    mob.vel.x += knockX * 6;
    mob.vel.z += knockZ * 6;
    mob.vel.y = 4.2;
    if (mob.hp <= 0) {
      const idx = this.mobs.indexOf(mob);
      if (idx >= 0) this.removeMob(idx);
      return true;
    }
    return false;
  }

  removeMob(index: number) {
    const m = this.mobs[index];
    this.scene.remove(m.group);
    m.group.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        if (o.material instanceof THREE.Material) o.material.dispose();
      }
    });
    this.mobs.splice(index, 1);
  }

  clear() {
    while (this.mobs.length > 0) this.removeMob(this.mobs.length - 1);
  }

  dispose() {
    this.clear();
  }
}
