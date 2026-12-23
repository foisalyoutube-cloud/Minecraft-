import * as THREE from 'three';
import { BlockId, TileName } from './types';
import { BLOCK_DEFS } from './blocks';
import { fbm2D, hash2, hash3, valueNoise3D } from './noise';
import { AtlasResources } from './textures';

export const CHUNK_SIZE = 16;
export const WORLD_HEIGHT = 64;
export const SEA_LEVEL = 18;
export const RENDER_RADIUS = 4; // 9x9 chunks = 144x144 blocks

interface FaceDef {
  dir: [number, number, number];
  corners: Array<[number, number, number]>;
  uvOrder: Array<[number, number]>; // 0/1 mapping to u0..u1, v0..v1
  shade: number;
  side: 'top' | 'bottom' | 'side' | 'front';
}

const FACES: FaceDef[] = [
  // +Y (top)
  {
    dir: [0, 1, 0],
    corners: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
    uvOrder: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    shade: 1.0,
    side: 'top',
  },
  // -Y (bottom)
  {
    dir: [0, -1, 0],
    corners: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
    uvOrder: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    shade: 0.6,
    side: 'bottom',
  },
  // +X (east)
  {
    dir: [1, 0, 0],
    corners: [
      [1, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
    ],
    uvOrder: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    shade: 0.85,
    side: 'side',
  },
  // -X (west)
  {
    dir: [-1, 0, 0],
    corners: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
    uvOrder: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    shade: 0.85,
    side: 'side',
  },
  // +Z (south / front)
  {
    dir: [0, 0, 1],
    corners: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
    uvOrder: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    shade: 0.78,
    side: 'front',
  },
  // -Z (north)
  {
    dir: [0, 0, -1],
    corners: [
      [1, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
    uvOrder: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    shade: 0.78,
    side: 'side',
  },
];

interface ChunkMeshGroup {
  opaque: THREE.Mesh | null;
  cutout: THREE.Mesh | null;
  water: THREE.Mesh | null;
}

class MeshBuffers {
  pos: number[] = [];
  norm: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  vCount = 0;

  pushQuad(
    wx: number,
    wy: number,
    wz: number,
    corners: Array<[number, number, number]>,
    normal: [number, number, number],
    uvs: Array<[number, number]>,
    aoVals: [number, number, number, number],
    baseTint: [number, number, number] = [1, 1, 1]
  ) {
    const start = this.vCount;
    for (let i = 0; i < 4; i++) {
      const c = corners[i];
      this.pos.push(wx + c[0], wy + c[1], wz + c[2]);
      this.norm.push(normal[0], normal[1], normal[2]);
      this.uv.push(uvs[i][0], uvs[i][1]);
      const ao = aoVals[i];
      this.col.push(ao * baseTint[0], ao * baseTint[1], ao * baseTint[2]);
    }
    // Flip quad diagonal to smooth AO artifacts
    if (aoVals[0] + aoVals[2] > aoVals[1] + aoVals[3]) {
      this.idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
    } else {
      this.idx.push(start + 1, start + 2, start + 3, start + 1, start + 3, start);
    }
    this.vCount += 4;
  }

  toGeometry(): THREE.BufferGeometry | null {
    if (this.vCount === 0) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.norm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

export class VoxelWorld {
  seed: number;
  private atlas: AtlasResources;
  private group: THREE.Group;
  private chunks = new Map<string, Uint8Array>();
  private meshes = new Map<string, ChunkMeshGroup>();
  private dirtyChunks = new Set<string>();
  private mods = new Map<string, BlockId>();
  private torches = new Set<string>();
  private opaqueMat: THREE.MeshStandardMaterial;
  private cutoutMat: THREE.MeshStandardMaterial;
  private waterMat: THREE.MeshStandardMaterial;
  private shadowEnabled: boolean;
  public spawnPoint = new THREE.Vector3(0.5, 24, 0.5);

  constructor(seed: number, atlas: AtlasResources, shadowEnabled: boolean) {
    this.seed = seed;
    this.atlas = atlas;
    this.shadowEnabled = shadowEnabled;
    this.group = new THREE.Group();

    this.opaqueMat = new THREE.MeshStandardMaterial({
      map: atlas.texture,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.02,
    });

    this.cutoutMat = new THREE.MeshStandardMaterial({
      map: atlas.texture,
      vertexColors: true,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0.0,
    });

    this.waterMat = new THREE.MeshStandardMaterial({
      map: atlas.texture,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      roughness: 0.16,
      metalness: 0.15,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }

  getGroup(): THREE.Group {
    return this.group;
  }

  getModsSnapshot(): Array<[string, number]> {
    return Array.from(this.mods.entries()).map(([k, v]) => [k, v as number]);
  }

  loadMods(entries: Array<[string, number]>) {
    this.mods.clear();
    for (const [k, v] of entries) {
      this.mods.set(k, v as BlockId);
    }
  }

  getNearestTorches(x: number, y: number, z: number, maxCount = 4): Array<[number, number, number]> {
    const out: Array<{ pos: [number, number, number]; d2: number }> = [];
    for (const key of this.torches) {
      const [tx, ty, tz] = key.split(',').map(Number);
      const dx = tx + 0.5 - x;
      const dy = ty + 0.7 - y;
      const dz = tz + 0.5 - z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < 34 * 34) {
        out.push({ pos: [tx + 0.5, ty + 0.72, tz + 0.5], d2 });
      }
    }
    out.sort((a, b) => a.d2 - b.d2);
    return out.slice(0, maxCount).map((e) => e.pos);
  }

  private chunkKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  private modKey(x: number, y: number, z: number): string {
    return `${x},${y},${z}`;
  }

  private blockIndex(lx: number, y: number, lz: number): number {
    return (y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;
  }

  // Deterministic terrain height & biome helper
  getTerrainHeight(wx: number, wz: number): { height: number; biome: 'plains' | 'forest' | 'hills' | 'desert' | 'snow' } {
    const cont = fbm2D(wx * 0.011, wz * 0.011, this.seed + 11, 4);
    const detail = fbm2D(wx * 0.042, wz * 0.042, this.seed + 37, 3);
    const temp = fbm2D(wx * 0.008, wz * 0.008, this.seed + 79, 2);

    // Flatten a pleasant meadow clearing around spawn (0,0)
    const distOrigin = Math.hypot(wx, wz);
    const spawnBlend = Math.max(0, Math.min(1, (distOrigin - 9) / 14));

    let rawHeight = 14 + cont * 21 + (detail - 0.5) * 6;
    if (cont > 0.62) {
      rawHeight += Math.pow((cont - 0.62) * 3.1, 1.45) * 14;
    }
    // Gentle lake carving around distance 16-30 on the +X side for pretty views
    const lakeDist = Math.hypot(wx - 22, wz + 14);
    if (lakeDist < 14) {
      rawHeight -= (1 - lakeDist / 14) * 7.5;
    }

    const height = Math.floor(
      Math.max(6, Math.min(WORLD_HEIGHT - 14, 21 * (1 - spawnBlend) + rawHeight * spawnBlend))
    );

    let biome: 'plains' | 'forest' | 'hills' | 'desert' | 'snow' = 'plains';
    if (distOrigin < 16) biome = 'plains';
    else if (height >= 33) biome = 'snow';
    else if (temp > 0.66 && height < 28) biome = 'desert';
    else if (height >= 26) biome = 'hills';
    else if (temp < 0.45) biome = 'forest';

    return { height, biome };
  }

  private ensureChunk(cx: number, cz: number): Uint8Array {
    const key = this.chunkKey(cx, cz);
    const existing = this.chunks.get(key);
    if (existing) return existing;

    const data = new Uint8Array(CHUNK_SIZE * WORLD_HEIGHT * CHUNK_SIZE);
    const x0 = cx * CHUNK_SIZE;
    const z0 = cz * CHUNK_SIZE;

    // 1. Terrain strata + caves + ores + water
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = x0 + lx;
        const wz = z0 + lz;
        const { height, biome } = this.getTerrainHeight(wx, wz);

        for (let y = 0; y < WORLD_HEIGHT; y++) {
          let id = BlockId.Air;
          if (y === 0) {
            id = BlockId.Bedrock;
          } else if (y < height - 3) {
            id = BlockId.Stone;
            // Ore veins
            const oHash = hash3(wx, y, wz, this.seed + 501);
            if (y < 14 && oHash > 0.992) id = BlockId.DiamondOre;
            else if (y < 20 && oHash > 0.988) id = BlockId.EmeraldOre;
            else if (y < 22 && oHash > 0.983) id = BlockId.GoldOre;
            else if (y < 32 && oHash > 0.972) id = BlockId.IronOre;
            else if (oHash > 0.962) id = BlockId.CoalOre;

            // Organic underground caves
            if (y > 3 && y < height - 5) {
              const cave = valueNoise3D(wx * 0.085, y * 0.11, wz * 0.085, this.seed + 303);
              if (cave > 0.72) id = BlockId.Air;
            }
          } else if (y < height) {
            id = biome === 'desert' ? BlockId.Sand : BlockId.Dirt;
          } else if (y === height) {
            if (height <= SEA_LEVEL + 1) {
              id = hash2(wx, wz, this.seed + 19) > 0.8 ? BlockId.Gravel : BlockId.Sand;
            } else if (biome === 'desert') {
              id = BlockId.Sand;
            } else if (biome === 'snow') {
              id = height > 35 ? BlockId.Snow : BlockId.SnowGrass;
            } else if (height > 31) {
              id = BlockId.Stone;
            } else {
              id = BlockId.Grass;
            }
          } else if (y <= SEA_LEVEL) {
            id = BlockId.Water;
          }

          // Sandstone layer directly under desert sand
          if (biome === 'desert' && y === height - 3 && id === BlockId.Sand) {
            id = BlockId.Sandstone;
          }

          if (id !== BlockId.Air) {
            data[this.blockIndex(lx, y, lz)] = id;
          }
        }

        // Surface flora on lush grass
        if (height > SEA_LEVEL + 1 && data[this.blockIndex(lx, height, lz)] === BlockId.Grass) {
          const distCamp = Math.hypot(wx - 4, wz - 3);
          if (distCamp > 4.5) {
            const fRand = hash2(wx, wz, this.seed + 777);
            if (fRand > 0.975) data[this.blockIndex(lx, height + 1, lz)] = BlockId.Poppy;
            else if (fRand > 0.952) data[this.blockIndex(lx, height + 1, lz)] = BlockId.Dandelion;
            else if (fRand > 0.83) data[this.blockIndex(lx, height + 1, lz)] = BlockId.TallGrass;
          }
        }
      }
    }

    // 2. Trees (kept inside chunk margins so trunks/canopies don't split awkwardly across boundaries)
    for (let lx = 2; lx < CHUNK_SIZE - 2; lx++) {
      for (let lz = 2; lz < CHUNK_SIZE - 2; lz++) {
        const wx = x0 + lx;
        const wz = z0 + lz;
        const distOrigin = Math.hypot(wx, wz);
        const distCamp = Math.hypot(wx - 4, wz - 3);
        if (distOrigin < 5 || distCamp < 5.5) continue;

        const { height, biome } = this.getTerrainHeight(wx, wz);
        if (biome === 'desert' || height <= SEA_LEVEL + 1 || height > 30) continue;

        const tThreshold = biome === 'forest' ? 0.93 : biome === 'plains' ? 0.978 : 0.965;
        const r = hash2(wx, wz, this.seed + 919);
        if (r > tThreshold) {
          const isBirch = hash2(wx, wz, this.seed + 920) > 0.72;
          const logId = isBirch ? BlockId.BirchLog : BlockId.OakLog;
          const leafId = isBirch ? BlockId.BirchLeaves : BlockId.OakLeaves;
          const trunkH = 4 + Math.floor(hash2(wx, wz, this.seed + 921) * 3);
          const groundId = data[this.blockIndex(lx, height, lz)];
          if (groundId !== BlockId.Grass && groundId !== BlockId.SnowGrass) continue;

          data[this.blockIndex(lx, height, lz)] = BlockId.Dirt;
          for (let dy = 1; dy <= trunkH; dy++) {
            const ty = height + dy;
            if (ty < WORLD_HEIGHT - 1) data[this.blockIndex(lx, ty, lz)] = logId;
          }
          // Rounded layered canopy
          const topY = height + trunkH;
          for (let dy = -2; dy <= 2; dy++) {
            const ly = topY + dy;
            if (ly <= 1 || ly >= WORLD_HEIGHT) continue;
            const rad = dy === 2 ? 0 : dy === 1 ? 1 : 2;
            for (let ox = -rad; ox <= rad; ox++) {
              for (let oz = -rad; oz <= rad; oz++) {
                if (ox === 0 && oz === 0 && dy <= 0) continue;
                if (rad === 2 && Math.abs(ox) === 2 && Math.abs(oz) === 2 && hash3(wx + ox, ly, wz + oz, this.seed) > 0.35) {
                  continue;
                }
                const tx = lx + ox;
                const tz = lz + oz;
                if (tx < 0 || tx >= CHUNK_SIZE || tz < 0 || tz >= CHUNK_SIZE) continue;
                const idx = this.blockIndex(tx, ly, tz);
                if (data[idx] === BlockId.Air) {
                  data[idx] = leafId;
                }
              }
            }
          }
        }
      }
    }

    // 3. Apply persisted player block edits inside this chunk
    for (const [mk, bid] of this.mods) {
      const parts = mk.split(',');
      const mx = Number(parts[0]);
      const my = Number(parts[1]);
      const mz = Number(parts[2]);
      if (Math.floor(mx / CHUNK_SIZE) === cx && Math.floor(mz / CHUNK_SIZE) === cz && my >= 0 && my < WORLD_HEIGHT) {
        const lx = ((mx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const lz = ((mz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        data[this.blockIndex(lx, my, lz)] = bid;
        if (bid === BlockId.Torch) this.torches.add(mk);
        else this.torches.delete(mk);
      }
    }

    this.chunks.set(key, data);
    return data;
  }

  // Build an inviting starter wooden camp & lookout tower on the spawn meadow
  buildStarterCamp() {
    if (this.mods.size > 0) {
      const sp = this.getTerrainHeight(0, 0).height;
      this.spawnPoint.set(0.5, sp + 2.2, 0.5);
      return;
    }

    const baseX = 4;
    const baseZ = 3;
    const baseY = this.getTerrainHeight(baseX, baseZ).height;
    this.spawnPoint.set(-2.5, this.getTerrainHeight(-2, -2).height + 2.2, -2.5);

    const set = (x: number, y: number, z: number, id: BlockId) => {
      this.setBlockInternal(x, y, z, id, false);
    };

    // Level mossy cobblestone foundation 5x5
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        // Fill dirt underneath if uneven
        for (let dy = -3; dy <= -1; dy++) {
          set(baseX + dx, baseY + dy, baseZ + dz, BlockId.Cobblestone);
        }
        const isEdge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
        set(baseX + dx, baseY, baseZ + dz, isEdge ? BlockId.Cobblestone : BlockId.OakPlanks);
        for (let dy = 1; dy <= 5; dy++) {
          set(baseX + dx, baseY + dy, baseZ + dz, BlockId.Air);
        }
      }
    }

    // Corner oak log pillars
    for (const dx of [-2, 2]) {
      for (const dz of [-2, 2]) {
        for (let dy = 1; dy <= 3; dy++) {
          set(baseX + dx, baseY + dy, baseZ + dz, BlockId.OakLog);
        }
      }
    }

    // Walls with windows and doorway facing spawn (-X)
    for (let i = -1; i <= 1; i++) {
      // Back wall (+X)
      set(baseX + 2, baseY + 1, baseZ + i, BlockId.OakPlanks);
      set(baseX + 2, baseY + 2, baseZ + i, i === 0 ? BlockId.Glass : BlockId.OakPlanks);
      set(baseX + 2, baseY + 3, baseZ + i, BlockId.OakPlanks);
      // North wall (-Z)
      set(baseX + i, baseY + 1, baseZ - 2, BlockId.OakPlanks);
      set(baseX + i, baseY + 2, baseZ - 2, i === 0 ? BlockId.Glass : BlockId.OakPlanks);
      set(baseX + i, baseY + 3, baseZ - 2, BlockId.OakPlanks);
      // South wall (+Z)
      set(baseX + i, baseY + 1, baseZ + 2, BlockId.OakPlanks);
      set(baseX + i, baseY + 2, baseZ + 2, i === 0 ? BlockId.Glass : BlockId.OakPlanks);
      set(baseX + i, baseY + 3, baseZ + 2, BlockId.OakPlanks);
      // Front wall (-X) doorway
      if (i !== 0) {
        set(baseX - 2, baseY + 1, baseZ + i, BlockId.OakPlanks);
        set(baseX - 2, baseY + 2, baseZ + i, BlockId.OakPlanks);
      }
      set(baseX - 2, baseY + 3, baseZ + i, BlockId.OakPlanks);
    }

    // Warm pitched timber roof
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        set(baseX + dx, baseY + 4, baseZ + dz, BlockId.OakPlanks);
      }
    }
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        set(baseX + dx, baseY + 5, baseZ + dz, BlockId.Brick);
      }
    }
    set(baseX, baseY + 6, baseZ, BlockId.Glowstone);

    // Interior essentials: crafting table, furnace, bookshelf, warm torches
    set(baseX + 1, baseY + 1, baseZ - 1, BlockId.CraftingTable);
    set(baseX + 1, baseY + 1, baseZ + 1, BlockId.Furnace);
    set(baseX + 1, baseY + 2, baseZ + 1, BlockId.Bookshelf);
    set(baseX - 3, baseY + 2, baseZ - 1, BlockId.Torch);
    set(baseX - 3, baseY + 2, baseZ + 1, BlockId.Torch);
    set(baseX, baseY + 1, baseZ, BlockId.Torch);

    // Stepping stone path leading from spawn toward the cabin door
    for (let p = 3; p <= 6; p++) {
      const px = baseX - p;
      const pz = baseZ;
      const py = this.getTerrainHeight(px, pz).height;
      set(px, py, pz, BlockId.MossyCobble);
    }
  }

  getBlock(wx: number, wy: number, wz: number): BlockId {
    const x = Math.floor(wx);
    const y = Math.floor(wy);
    const z = Math.floor(wz);
    if (y < 0 || y >= WORLD_HEIGHT) return BlockId.Air;
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const chunk = this.chunks.get(this.chunkKey(cx, cz));
    if (!chunk) return BlockId.Air;
    const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return chunk[this.blockIndex(lx, y, lz)] as BlockId;
  }

  // Returns the highest visible terrain/structure block for top-down minimap rendering
  getTopBlockAt(wx: number, wz: number): { id: BlockId; y: number } {
    const x = Math.floor(wx);
    const z = Math.floor(wz);
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const chunk = this.chunks.get(this.chunkKey(cx, cz));
    if (!chunk) return { id: BlockId.Air, y: 0 };
    const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    for (let y = WORLD_HEIGHT - 1; y >= 0; y--) {
      const id = chunk[this.blockIndex(lx, y, lz)] as BlockId;
      if (
        id !== BlockId.Air &&
        id !== BlockId.TallGrass &&
        id !== BlockId.Poppy &&
        id !== BlockId.Dandelion &&
        id !== BlockId.Torch
      ) {
        return { id, y };
      }
    }
    return { id: BlockId.Air, y: 0 };
  }

  private isSolidForAO(wx: number, wy: number, wz: number): number {
    const id = this.getBlock(wx, wy, wz);
    if (id === BlockId.Air) return 0;
    const def = BLOCK_DEFS[id];
    return !def.transparent ? 1 : 0;
  }

  private setBlockInternal(wx: number, wy: number, wz: number, id: BlockId, recordMod: boolean) {
    const x = Math.floor(wx);
    const y = Math.floor(wy);
    const z = Math.floor(wz);
    if (y < 0 || y >= WORLD_HEIGHT) return;
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const chunk = this.ensureChunk(cx, cz);
    const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    chunk[this.blockIndex(lx, y, lz)] = id;

    const mk = this.modKey(x, y, z);
    if (recordMod) {
      this.mods.set(mk, id);
    }
    if (id === BlockId.Torch) this.torches.add(mk);
    else this.torches.delete(mk);

    this.dirtyChunks.add(this.chunkKey(cx, cz));
    if (lx === 0) this.dirtyChunks.add(this.chunkKey(cx - 1, cz));
    if (lx === CHUNK_SIZE - 1) this.dirtyChunks.add(this.chunkKey(cx + 1, cz));
    if (lz === 0) this.dirtyChunks.add(this.chunkKey(cx, cz - 1));
    if (lz === CHUNK_SIZE - 1) this.dirtyChunks.add(this.chunkKey(cx, cz + 1));
  }

  setBlock(wx: number, wy: number, wz: number, id: BlockId) {
    this.setBlockInternal(wx, wy, wz, id, true);
  }

  // Generate & mesh chunks around player position
  updateChunksAround(px: number, pz: number, maxBuildsPerFrame = 2) {
    const pcx = Math.floor(px / CHUNK_SIZE);
    const pcz = Math.floor(pz / CHUNK_SIZE);

    // Ensure needed chunks exist and queue missing meshes
    const desired = new Set<string>();
    const toGenerate: Array<{ cx: number; cz: number; d2: number }> = [];
    for (let dx = -RENDER_RADIUS; dx <= RENDER_RADIUS; dx++) {
      for (let dz = -RENDER_RADIUS; dz <= RENDER_RADIUS; dz++) {
        const cx = pcx + dx;
        const cz = pcz + dz;
        const k = this.chunkKey(cx, cz);
        desired.add(k);
        if (!this.chunks.has(k)) {
          toGenerate.push({ cx, cz, d2: dx * dx + dz * dz });
        } else if (!this.meshes.has(k)) {
          this.dirtyChunks.add(k);
        }
      }
    }

    toGenerate.sort((a, b) => a.d2 - b.d2);
    for (const c of toGenerate.slice(0, Math.max(2, maxBuildsPerFrame))) {
      this.ensureChunk(c.cx, c.cz);
      const k = this.chunkKey(c.cx, c.cz);
      this.dirtyChunks.add(k);
      // Neighbors might reveal/occlude boundary faces
      if (this.chunks.has(this.chunkKey(c.cx - 1, c.cz))) this.dirtyChunks.add(this.chunkKey(c.cx - 1, c.cz));
      if (this.chunks.has(this.chunkKey(c.cx + 1, c.cz))) this.dirtyChunks.add(this.chunkKey(c.cx + 1, c.cz));
      if (this.chunks.has(this.chunkKey(c.cx, c.cz - 1))) this.dirtyChunks.add(this.chunkKey(c.cx, c.cz - 1));
      if (this.chunks.has(this.chunkKey(c.cx, c.cz + 1))) this.dirtyChunks.add(this.chunkKey(c.cx, c.cz + 1));
    }

    // Rebuild dirty chunk meshes within budget
    let built = 0;
    for (const key of Array.from(this.dirtyChunks)) {
      if (built >= maxBuildsPerFrame) break;
      if (!desired.has(key)) {
        this.dirtyChunks.delete(key);
        continue;
      }
      const [cx, cz] = key.split(',').map(Number);
      this.rebuildChunkMesh(cx, cz);
      this.dirtyChunks.delete(key);
      built++;
    }

    // Unload distant meshes (keep chunk data cached briefly for edits)
    for (const key of Array.from(this.meshes.keys())) {
      if (!desired.has(key)) {
        const [cx, cz] = key.split(',').map(Number);
        if (Math.abs(cx - pcx) > RENDER_RADIUS + 2 || Math.abs(cz - pcz) > RENDER_RADIUS + 2) {
          this.disposeChunkMesh(key);
        }
      }
    }
  }

  // Build full initial world immediately so frame 1 is lush and complete
  buildInitialWorld() {
    for (let dx = -RENDER_RADIUS; dx <= RENDER_RADIUS; dx++) {
      for (let dz = -RENDER_RADIUS; dz <= RENDER_RADIUS; dz++) {
        this.ensureChunk(dx, dz);
      }
    }
    this.buildStarterCamp();
    for (let dx = -RENDER_RADIUS; dx <= RENDER_RADIUS; dx++) {
      for (let dz = -RENDER_RADIUS; dz <= RENDER_RADIUS; dz++) {
        this.rebuildChunkMesh(dx, dz);
      }
    }
    this.dirtyChunks.clear();
  }

  private disposeChunkMesh(key: string) {
    const g = this.meshes.get(key);
    if (!g) return;
    for (const m of [g.opaque, g.cutout, g.water]) {
      if (m) {
        this.group.remove(m);
        m.geometry.dispose();
      }
    }
    this.meshes.delete(key);
  }

  private vertexAO(side1: number, side2: number, corner: number): number {
    if (side1 && side2) return 0.56;
    const occ = side1 + side2 + corner;
    return occ === 0 ? 1.0 : occ === 1 ? 0.84 : occ === 2 ? 0.7 : 0.58;
  }

  private computeFaceAO(
    wx: number,
    wy: number,
    wz: number,
    face: FaceDef
  ): [number, number, number, number] {
    const [nx, ny, nz] = face.dir;
    const out: [number, number, number, number] = [1, 1, 1, 1];
    for (let i = 0; i < 4; i++) {
      const c = face.corners[i];
      // Offset direction within the tangent plane of the face
      const sx = nx === 0 ? (c[0] === 0 ? -1 : 1) : 0;
      const sy = ny === 0 ? (c[1] === 0 ? -1 : 1) : 0;
      const sz = nz === 0 ? (c[2] === 0 ? -1 : 1) : 0;

      const bx = wx + nx;
      const by = wy + ny;
      const bz = wz + nz;

      let s1 = 0;
      let s2 = 0;
      if (nx !== 0) {
        s1 = this.isSolidForAO(bx, by + sy, bz);
        s2 = this.isSolidForAO(bx, by, bz + sz);
      } else if (ny !== 0) {
        s1 = this.isSolidForAO(bx + sx, by, bz);
        s2 = this.isSolidForAO(bx, by, bz + sz);
      } else {
        s1 = this.isSolidForAO(bx + sx, by, bz);
        s2 = this.isSolidForAO(bx, by + sy, bz);
      }
      const corner = this.isSolidForAO(bx + sx, by + sy, bz + sz);
      out[i] = this.vertexAO(s1, s2, corner) * face.shade;
    }
    return out;
  }

  private rebuildChunkMesh(cx: number, cz: number) {
    const key = this.chunkKey(cx, cz);
    const data = this.chunks.get(key);
    if (!data) return;

    this.disposeChunkMesh(key);

    const opaqueBuf = new MeshBuffers();
    const cutoutBuf = new MeshBuffers();
    const waterBuf = new MeshBuffers();

    const x0 = cx * CHUNK_SIZE;
    const z0 = cz * CHUNK_SIZE;

    for (let y = 0; y < WORLD_HEIGHT; y++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const id = data[this.blockIndex(lx, y, lz)] as BlockId;
          if (id === BlockId.Air) continue;
          const def = BLOCK_DEFS[id];
          const wx = x0 + lx;
          const wz = z0 + lz;

          if (def.renderPass === 'cross') {
            const tile = this.atlas.getTileUV(def.tiles.side);
            const uvs: Array<[number, number]> = [
              [tile.u0, tile.v0],
              [tile.u1, tile.v0],
              [tile.u1, tile.v1],
              [tile.u0, tile.v1],
            ];
            const ao: [number, number, number, number] = [0.95, 0.95, 1.0, 1.0];
            cutoutBuf.pushQuad(
              wx,
              y,
              wz,
              [
                [0.15, 0, 0.15],
                [0.85, 0, 0.85],
                [0.85, 0.85, 0.85],
                [0.15, 0.85, 0.15],
              ],
              [0, 1, 0],
              uvs,
              ao
            );
            cutoutBuf.pushQuad(
              wx,
              y,
              wz,
              [
                [0.85, 0, 0.15],
                [0.15, 0, 0.85],
                [0.15, 0.85, 0.85],
                [0.85, 0.85, 0.15],
              ],
              [0, 1, 0],
              uvs,
              ao
            );
            continue;
          }

          if (def.renderPass === 'torch') {
            const tile = this.atlas.getTileUV('torch');
            const uvs: Array<[number, number]> = [
              [tile.u0, tile.v0],
              [tile.u1, tile.v0],
              [tile.u1, tile.v1],
              [tile.u0, tile.v1],
            ];
            const ao: [number, number, number, number] = [1.0, 1.0, 1.0, 1.0];
            cutoutBuf.pushQuad(
              wx,
              y,
              wz,
              [
                [0.2, 0, 0.5],
                [0.8, 0, 0.5],
                [0.8, 0.78, 0.5],
                [0.2, 0.78, 0.5],
              ],
              [0, 1, 0],
              uvs,
              ao,
              [1.2, 1.1, 0.9]
            );
            cutoutBuf.pushQuad(
              wx,
              y,
              wz,
              [
                [0.5, 0, 0.2],
                [0.5, 0, 0.8],
                [0.5, 0.78, 0.8],
                [0.5, 0.78, 0.2],
              ],
              [0, 1, 0],
              uvs,
              ao,
              [1.2, 1.1, 0.9]
            );
            continue;
          }

          const targetBuf =
            def.renderPass === 'water'
              ? waterBuf
              : def.renderPass === 'cutout'
                ? cutoutBuf
                : opaqueBuf;

          for (const face of FACES) {
            const nx = wx + face.dir[0];
            const ny = y + face.dir[1];
            const nz = wz + face.dir[2];
            const neighborId = this.getBlock(nx, ny, nz);
            const neighborDef = BLOCK_DEFS[neighborId];

            if (id === BlockId.Water) {
              if (neighborId === BlockId.Water || (!neighborDef.transparent && neighborId !== BlockId.Air)) continue;
            } else if (id === BlockId.Glass) {
              if (neighborId === BlockId.Glass || (!neighborDef.transparent && neighborId !== BlockId.Air)) continue;
            } else if (def.renderPass === 'cutout') {
              // Show outer leaf faces; cull between same opaque blocks
              if (!neighborDef.transparent && neighborId !== BlockId.Air) continue;
            } else {
              if (neighborId !== BlockId.Air && !neighborDef.transparent) continue;
            }

            let tileName: TileName = def.tiles.side;
            if (face.side === 'top') tileName = def.tiles.top;
            else if (face.side === 'bottom') tileName = def.tiles.bottom;
            else if (face.side === 'front' && def.tiles.front) tileName = def.tiles.front;

            const t = this.atlas.getTileUV(tileName);
            const uvs: Array<[number, number]> = face.uvOrder.map(([u, v]) => [
              u === 0 ? t.u0 : t.u1,
              v === 0 ? t.v0 : t.v1,
            ]);

            const ao: [number, number, number, number] =
              def.renderPass === 'water' || def.emissive
                ? [face.shade, face.shade, face.shade, face.shade]
                : this.computeFaceAO(wx, y, wz, face);

            let corners = face.corners;
            if (id === BlockId.Water && this.getBlock(wx, y + 1, wz) !== BlockId.Water) {
              // Slightly lower water surface so shores read crisply
              corners = face.corners.map((c) => [c[0], c[1] === 1 ? 0.86 : 0, c[2]]) as Array<[number, number, number]>;
            }

            const tint: [number, number, number] =
              id === BlockId.Glowstone ? [1.2, 1.12, 0.85] : [1, 1, 1];
            targetBuf.pushQuad(wx, y, wz, corners, face.dir, uvs, ao, tint);
          }
        }
      }
    }

    const group: ChunkMeshGroup = { opaque: null, cutout: null, water: null };

    const opaqueGeo = opaqueBuf.toGeometry();
    if (opaqueGeo) {
      const mesh = new THREE.Mesh(opaqueGeo, this.opaqueMat);
      mesh.castShadow = this.shadowEnabled;
      mesh.receiveShadow = this.shadowEnabled;
      this.group.add(mesh);
      group.opaque = mesh;
    }

    const cutoutGeo = cutoutBuf.toGeometry();
    if (cutoutGeo) {
      const mesh = new THREE.Mesh(cutoutGeo, this.cutoutMat);
      mesh.castShadow = this.shadowEnabled;
      mesh.receiveShadow = this.shadowEnabled;
      this.group.add(mesh);
      group.cutout = mesh;
    }

    const waterGeo = waterBuf.toGeometry();
    if (waterGeo) {
      const mesh = new THREE.Mesh(waterGeo, this.waterMat);
      mesh.renderOrder = 2;
      this.group.add(mesh);
      group.water = mesh;
    }

    this.meshes.set(key, group);
  }

  // Exact Amanatides & Woo voxel DDA raycast
  raycast(
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    maxDist = 6.2
  ): { x: number; y: number; z: number; nx: number; ny: number; nz: number; block: BlockId; dist: number } | null {
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);

    const stepX = direction.x > 0 ? 1 : direction.x < 0 ? -1 : 0;
    const stepY = direction.y > 0 ? 1 : direction.y < 0 ? -1 : 0;
    const stepZ = direction.z > 0 ? 1 : direction.z < 0 ? -1 : 0;

    const tDeltaX = stepX !== 0 ? Math.abs(1 / direction.x) : Infinity;
    const tDeltaY = stepY !== 0 ? Math.abs(1 / direction.y) : Infinity;
    const tDeltaZ = stepZ !== 0 ? Math.abs(1 / direction.z) : Infinity;

    let tMaxX =
      stepX > 0 ? (x + 1 - origin.x) * tDeltaX : stepX < 0 ? (origin.x - x) * tDeltaX : Infinity;
    let tMaxY =
      stepY > 0 ? (y + 1 - origin.y) * tDeltaY : stepY < 0 ? (origin.y - y) * tDeltaY : Infinity;
    let tMaxZ =
      stepZ > 0 ? (z + 1 - origin.z) * tDeltaZ : stepZ < 0 ? (origin.z - z) * tDeltaZ : Infinity;

    let nx = 0;
    let ny = 0;
    let nz = 0;
    let t = 0;

    while (t <= maxDist) {
      const id = this.getBlock(x, y, z);
      if (id !== BlockId.Air && id !== BlockId.Water) {
        return { x, y, z, nx, ny, nz, block: id, dist: t };
      }
      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          x += stepX;
          t = tMaxX;
          tMaxX += tDeltaX;
          nx = -stepX;
          ny = 0;
          nz = 0;
        } else {
          z += stepZ;
          t = tMaxZ;
          tMaxZ += tDeltaZ;
          nx = 0;
          ny = 0;
          nz = -stepZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          y += stepY;
          t = tMaxY;
          tMaxY += tDeltaY;
          nx = 0;
          ny = -stepY;
          nz = 0;
        } else {
          z += stepZ;
          t = tMaxZ;
          tMaxZ += tDeltaZ;
          nx = 0;
          ny = 0;
          nz = -stepZ;
        }
      }
    }
    return null;
  }

  getWaterMaterial(): THREE.MeshStandardMaterial {
    return this.waterMat;
  }

  dispose() {
    for (const key of Array.from(this.meshes.keys())) {
      this.disposeChunkMesh(key);
    }
    this.opaqueMat.dispose();
    this.cutoutMat.dispose();
    this.waterMat.dispose();
  }
}
