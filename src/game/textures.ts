import * as THREE from 'three';
import { AnyItemId, BlockId, ItemId, TileName } from './types';
import { BLOCK_DEFS, ITEM_DEFS, isBlockId } from './blocks';

export const TILE_PX = 16;
export const ATLAS_COLS = 16;
export const ATLAS_ROWS = 16;

// Automatically register every unique tile referenced by BLOCK_DEFS
const tileSet = new Set<string>();
Object.values(BLOCK_DEFS).forEach((def) => {
  tileSet.add(def.tiles.top);
  tileSet.add(def.tiles.bottom);
  tileSet.add(def.tiles.side);
  if (def.tiles.front) tileSet.add(def.tiles.front);
});
const TILE_ORDER: string[] = Array.from(tileSet);

const TILE_INDEX: Record<string, number> = {};
TILE_ORDER.forEach((name, idx) => {
  TILE_INDEX[name] = idx;
});

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function shadeHex(hex: number, delta: number): string {
  const r = clampByte(((hex >> 16) & 255) + delta);
  const g = clampByte(((hex >> 8) & 255) + delta);
  const b = clampByte((hex & 255) + delta);
  return `rgb(${r},${g},${b})`;
}

function px(ctx: CanvasRenderingContext2D, ox: number, oy: number, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(ox + x, oy + y, 1, 1);
}

function fillNoisy(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  base: number,
  variance: number,
  seed: number,
  accent?: { color: string; chance: number }
) {
  const r = seededRand(seed);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (accent && r() < accent.chance) {
        px(ctx, ox, oy, x, y, accent.color);
      } else {
        px(ctx, ox, oy, x, y, shadeHex(base, (r() - 0.5) * 2 * variance));
      }
    }
  }
}

function paintPlanks(ctx: CanvasRenderingContext2D, ox: number, oy: number, base: number, seam: number, seed: number) {
  const r = seededRand(seed);
  for (let y = 0; y < 16; y++) {
    const isSeam = y === 3 || y === 7 || y === 11 || y === 15;
    const tone = [0, 8, -7, 4][Math.floor(y / 4)];
    for (let x = 0; x < 16; x++) {
      if (isSeam) {
        px(ctx, ox, oy, x, y, shadeHex(seam, (r() - 0.5) * 8));
      } else if ((y < 4 && x === 6) || (y >= 4 && y < 8 && x === 12) || (y >= 8 && y < 12 && x === 3)) {
        px(ctx, ox, oy, x, y, shadeHex(seam, 8));
      } else {
        px(ctx, ox, oy, x, y, shadeHex(base, tone + (r() - 0.5) * 14));
      }
    }
  }
}

function paintLogSide(ctx: CanvasRenderingContext2D, ox: number, oy: number, base: number, dark: number, seed: number) {
  const r = seededRand(seed);
  for (let x = 0; x < 16; x++) {
    const stripe = x % 3 === 0 ? -14 : x % 3 === 1 ? 8 : 0;
    for (let y = 0; y < 16; y++) {
      px(ctx, ox, oy, x, y, shadeHex(x % 4 === 0 ? dark : base, stripe + (r() - 0.5) * 14));
    }
  }
}

function paintLogTop(ctx: CanvasRenderingContext2D, ox: number, oy: number, bark: number, inner: number) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const ring = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      if (ring > 6.6) px(ctx, ox, oy, x, y, shadeHex(bark, -10));
      else if (ring > 4.6) px(ctx, ox, oy, x, y, shadeHex(inner, 6));
      else if (ring > 3.2) px(ctx, ox, oy, x, y, shadeHex(inner, -12));
      else if (ring > 1.8) px(ctx, ox, oy, x, y, shadeHex(inner, 10));
      else px(ctx, ox, oy, x, y, shadeHex(inner, -14));
    }
  }
}

function paintLeaves(ctx: CanvasRenderingContext2D, ox: number, oy: number, base: number, seed: number) {
  const r = seededRand(seed);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (r() < 0.21) continue;
      px(ctx, ox, oy, x, y, shadeHex(base, (r() - 0.5) * 40));
    }
  }
}

function paintBricks(ctx: CanvasRenderingContext2D, ox: number, oy: number, brickHex: number, mortarHex: number, seed: number) {
  fillNoisy(ctx, ox, oy, mortarHex, 6, seed);
  for (let row = 0; row < 4; row++) {
    const y0 = row * 4;
    const offset = row % 2 === 1 ? 4 : 0;
    for (let b = -1; b < 3; b++) {
      const x0 = b * 8 + offset;
      for (let dy = 0; dy < 3; dy++) {
        for (let dx = 0; dx < 7; dx++) {
          const x = (x0 + dx + 16) % 16;
          const delta = ((row * 5 + b * 7) % 15) - 7 + (dy === 0 ? 11 : dy === 2 ? -11 : 0);
          px(ctx, ox, oy, x, y0 + dy, shadeHex(brickHex, delta));
        }
      }
    }
  }
}

function paintMineralBlock(ctx: CanvasRenderingContext2D, ox: number, oy: number, base: number, hi: number, lo: number, seed: number) {
  fillNoisy(ctx, ox, oy, base, 9, seed);
  for (let i = 0; i < 16; i++) {
    px(ctx, ox, oy, i, 0, shadeHex(hi, 12));
    px(ctx, ox, oy, 0, i, shadeHex(hi, 8));
    px(ctx, ox, oy, i, 15, shadeHex(lo, -14));
    px(ctx, ox, oy, 15, i, shadeHex(lo, -12));
  }
  for (let i = 2; i < 14; i++) {
    px(ctx, ox, oy, i, 2, shadeHex(hi, 6));
    px(ctx, ox, oy, 2, i, shadeHex(hi, 4));
  }
  px(ctx, ox, oy, 3, 3, shadeHex(hi, 24));
  px(ctx, ox, oy, 4, 3, shadeHex(hi, 18));
}

function paintOre(ctx: CanvasRenderingContext2D, ox: number, oy: number, bright: string, dark: string) {
  fillNoisy(ctx, ox, oy, 0x888b8e, 14, 110);
  const clusters = [
    [3, 3], [4, 3], [4, 4],
    [10, 4], [11, 4], [11, 5],
    [5, 10], [6, 10], [6, 11],
    [12, 11], [11, 12], [12, 12],
  ];
  clusters.forEach(([cx, cy], i) => {
    px(ctx, ox, oy, cx, cy, i % 3 === 0 ? bright : dark);
  });
}

function paintWool(ctx: CanvasRenderingContext2D, ox: number, oy: number, base: number, seed: number) {
  const r = seededRand(seed);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const weave = ((x + y) % 2 === 0 ? 5 : -5) + ((x % 4 === 0 || y % 4 === 0) ? -4 : 0);
      px(ctx, ox, oy, x, y, shadeHex(base, weave + (r() - 0.5) * 14));
    }
  }
}

function paintConcrete(ctx: CanvasRenderingContext2D, ox: number, oy: number, base: number, seed: number) {
  fillNoisy(ctx, ox, oy, base, 5, seed);
}

function paintFlower(ctx: CanvasRenderingContext2D, ox: number, oy: number, stem: string, petalHi: string, petalLo: string, center: string) {
  for (let y = 7; y < 16; y++) px(ctx, ox, oy, 7, y, stem);
  px(ctx, ox, oy, 6, 12, '#539932');
  px(ctx, ox, oy, 8, 10, '#539932');
  for (let y = 3; y < 8; y++) {
    for (let x = 5; x < 10; x++) {
      if ((x === 5 || x === 9) && (y === 3 || y === 7)) continue;
      px(ctx, ox, oy, x, y, y === 5 && x === 7 ? center : y < 5 ? petalHi : petalLo);
    }
  }
}

function paintLantern(ctx: CanvasRenderingContext2D, ox: number, oy: number, flameHi: string, flameLo: string) {
  // Hanging hook
  px(ctx, ox, oy, 7, 2, '#3c4045');
  px(ctx, ox, oy, 8, 3, '#3c4045');
  // Cap
  for (let x = 5; x <= 10; x++) px(ctx, ox, oy, x, 4, '#363a40');
  for (let x = 4; x <= 11; x++) px(ctx, ox, oy, x, 5, '#464a50');
  // Glowing glass body
  for (let y = 6; y <= 12; y++) {
    for (let x = 5; x <= 10; x++) {
      if (x === 5 || x === 10) px(ctx, ox, oy, x, y, '#383c42');
      else if (y > 7 && y < 11 && (x === 7 || x === 8)) px(ctx, ox, oy, x, y, flameHi);
      else px(ctx, ox, oy, x, y, flameLo);
    }
  }
  // Base
  for (let x = 4; x <= 11; x++) px(ctx, ox, oy, x, 13, '#363a40');
  for (let x = 5; x <= 10; x++) px(ctx, ox, oy, x, 14, '#292c30');
}

function paintSideOverDirt(ctx: CanvasRenderingContext2D, ox: number, oy: number, topColor: number, edgeColor: string, seed: number) {
  paintTile(ctx, 'dirt', ox, oy);
  const r = seededRand(seed);
  for (let x = 0; x < 16; x++) {
    const depth = 2 + Math.floor(r() * 3);
    for (let y = 0; y < depth; y++) {
      px(ctx, ox, oy, x, y, y === depth - 1 ? edgeColor : shadeHex(topColor, (r() - 0.5) * 18));
    }
    px(ctx, ox, oy, x, depth, 'rgba(0,0,0,0.2)');
  }
}

function paintTile(ctx: CanvasRenderingContext2D, name: TileName, ox: number, oy: number) {
  ctx.clearRect(ox, oy, 16, 16);
  const seed = hashStr(name);

  // Wool palette shortcut
  const woolColors: Record<string, number> = {
    wool_white: 0xeaeaea,
    wool_light_gray: 0x9b9d9c,
    wool_gray: 0x4b5154,
    wool_black: 0x222326,
    wool_brown: 0x72492a,
    wool_red: 0xb32c24,
    wool_orange: 0xf07822,
    wool_yellow: 0xf5c92a,
    wool_lime: 0x70bd2a,
    wool_green: 0x527222,
    wool_cyan: 0x218c94,
    wool_light_blue: 0x49add9,
    wool_blue: 0x3540a8,
    wool_purple: 0x7c34ac,
    wool_magenta: 0xbd44b3,
    wool_pink: 0xee8dab,
  };
  if (woolColors[name] !== undefined) {
    paintWool(ctx, ox, oy, woolColors[name], seed);
    return;
  }

  // Concrete palette shortcut
  const concreteColors: Record<string, number> = {
    concrete_white: 0xd6d9da,
    concrete_red: 0x8e2121,
    concrete_orange: 0xe06101,
    concrete_yellow: 0xf1af15,
    concrete_lime: 0x5ea918,
    concrete_blue: 0x2d2f8f,
    concrete_purple: 0x64209c,
    concrete_black: 0x0e1015,
  };
  if (concreteColors[name] !== undefined) {
    paintConcrete(ctx, ox, oy, concreteColors[name], seed);
    return;
  }

  switch (name) {
    case 'grass_top':
      fillNoisy(ctx, ox, oy, 0x6ea944, 18, 101, { color: '#588d34', chance: 0.22 });
      break;
    case 'dirt':
      fillNoisy(ctx, ox, oy, 0x8a603d, 16, 103, { color: '#6b472c', chance: 0.2 });
      break;
    case 'coarse_dirt':
      fillNoisy(ctx, ox, oy, 0x775336, 20, seed, { color: '#5c412c', chance: 0.26 });
      break;
    case 'podzol_top':
      fillNoisy(ctx, ox, oy, 0x694827, 20, seed, { color: '#8f6333', chance: 0.25 });
      break;
    case 'podzol_side':
      paintSideOverDirt(ctx, ox, oy, 0x6b4b2a, '#4c341d', seed);
      break;
    case 'mycelium_top':
      fillNoisy(ctx, ox, oy, 0x73636d, 18, seed, { color: '#8e7d87', chance: 0.26 });
      break;
    case 'mycelium_side':
      paintSideOverDirt(ctx, ox, oy, 0x7c6a75, '#594a53', seed);
      break;
    case 'grass_side':
      paintSideOverDirt(ctx, ox, oy, 0x6ea944, '#4d7e2e', 105);
      break;
    case 'snow':
      fillNoisy(ctx, ox, oy, 0xeff6fa, 10, 106, { color: '#dbe9f2', chance: 0.22 });
      break;
    case 'snow_grass_side':
      paintSideOverDirt(ctx, ox, oy, 0xf2f7fb, '#cddce6', 107);
      break;
    case 'stone':
      fillNoisy(ctx, ox, oy, 0x888b8e, 14, 110);
      break;
    case 'smooth_stone':
      paintMineralBlock(ctx, ox, oy, 0xa2a5a7, 0xb8bbbd, 0x7d8082, seed);
      break;
    case 'granite':
      fillNoisy(ctx, ox, oy, 0x9b6b57, 20, seed, { color: '#b58672', chance: 0.25 });
      break;
    case 'polished_granite':
      paintMineralBlock(ctx, ox, oy, 0xa1705c, 0xbd8d79, 0x7d5342, seed);
      break;
    case 'diorite':
      fillNoisy(ctx, ox, oy, 0xc8c7c5, 22, seed, { color: '#888a8c', chance: 0.25 });
      break;
    case 'polished_diorite':
      paintMineralBlock(ctx, ox, oy, 0xcfcfcd, 0xe6e6e4, 0xa1a2a0, seed);
      break;
    case 'andesite':
      fillNoisy(ctx, ox, oy, 0x878a8b, 18, seed, { color: '#6b6f70', chance: 0.22 });
      break;
    case 'polished_andesite':
      paintMineralBlock(ctx, ox, oy, 0x8c8f90, 0xa9acae, 0x6c6f70, seed);
      break;
    case 'deepslate':
      fillNoisy(ctx, ox, oy, 0x4c4d52, 16, seed, { color: '#393a3f', chance: 0.24 });
      break;
    case 'deepslate_bricks':
      paintBricks(ctx, ox, oy, 0x4b4c52, 0x2c2d31, seed);
      break;
    case 'tuff':
      fillNoisy(ctx, ox, oy, 0x6d6e67, 18, seed, { color: '#585a53', chance: 0.22 });
      break;
    case 'calcite':
      fillNoisy(ctx, ox, oy, 0xdfe0da, 12, seed, { color: '#c4c5be', chance: 0.22 });
      break;
    case 'cobblestone': {
      fillNoisy(ctx, ox, oy, 0x55585b, 10, 120);
      const stones = [
        [1, 1, 5, 4, 0x8d9093], [7, 1, 4, 4, 0x7b7f82], [12, 1, 3, 4, 0x919496],
        [1, 6, 3, 4, 0x7e8184], [5, 6, 6, 4, 0x95989b], [12, 6, 3, 4, 0x74777a],
        [1, 11, 6, 4, 0x8b8e91], [8, 11, 7, 4, 0x7e8185],
      ];
      for (const [sx, sy, sw, sh, col] of stones) {
        for (let dy = 0; dy < sh; dy++) {
          for (let dx = 0; dx < sw; dx++) {
            const bevel = dy === 0 || dx === 0 ? 18 : dy === sh - 1 || dx === sw - 1 ? -16 : 0;
            px(ctx, ox, oy, sx + dx, sy + dy, shadeHex(col, bevel));
          }
        }
      }
      break;
    }
    case 'mossy_cobble':
      paintTile(ctx, 'cobblestone', ox, oy);
      {
        const r = seededRand(125);
        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            if (r() < 0.25 && (y > 8 || x % 5 === 0 || y % 5 === 0)) {
              px(ctx, ox, oy, x, y, shadeHex(0x52803a, (r() - 0.5) * 28));
            }
          }
        }
      }
      break;
    case 'bedrock':
      fillNoisy(ctx, ox, oy, 0x3b3d40, 26, 130, { color: '#1b1d1f', chance: 0.28 });
      break;
    case 'sand':
      fillNoisy(ctx, ox, oy, 0xe1d096, 10, 140, { color: '#d0bc7f', chance: 0.2 });
      break;
    case 'red_sand':
      fillNoisy(ctx, ox, oy, 0xc46b37, 12, seed, { color: '#a85729', chance: 0.22 });
      break;
    case 'sandstone_side':
      fillNoisy(ctx, ox, oy, 0xd8c488, 9, 142);
      for (let x = 0; x < 16; x++) {
        px(ctx, ox, oy, x, 0, '#ebdca8');
        px(ctx, ox, oy, x, 4, '#c2ac6f');
        px(ctx, ox, oy, x, 10, '#bfa96c');
      }
      break;
    case 'sandstone_top':
      paintMineralBlock(ctx, ox, oy, 0xe2d096, 0xf2e4b3, 0xc8b377, 143);
      break;
    case 'red_sandstone_side':
      fillNoisy(ctx, ox, oy, 0xb85f2c, 10, seed);
      for (let x = 0; x < 16; x++) {
        px(ctx, ox, oy, x, 0, '#d17843');
        px(ctx, ox, oy, x, 4, '#944920');
        px(ctx, ox, oy, x, 10, '#8f461e');
      }
      break;
    case 'red_sandstone_top':
      paintMineralBlock(ctx, ox, oy, 0xbd6531, 0xd87f49, 0x994c22, seed);
      break;
    case 'gravel':
      fillNoisy(ctx, ox, oy, 0x8b8580, 22, 145, { color: '#6b6561', chance: 0.24 });
      break;
    case 'clay':
      fillNoisy(ctx, ox, oy, 0x9ca4b3, 12, seed, { color: '#8a92a1', chance: 0.22 });
      break;
    case 'ice':
      ctx.fillStyle = 'rgba(135, 194, 245, 0.72)';
      ctx.fillRect(ox, oy, 16, 16);
      for (let i = 0; i < 6; i++) {
        px(ctx, ox, oy, 2 + i, 12 - i, 'rgba(235, 248, 255, 0.78)');
        px(ctx, ox, oy, 8 + i, 9 - i, 'rgba(220, 244, 255, 0.55)');
      }
      break;
    case 'packed_ice':
      fillNoisy(ctx, ox, oy, 0x8eb8ec, 14, seed, { color: '#c4e1fc', chance: 0.18 });
      break;
    case 'water':
      fillNoisy(ctx, ox, oy, 0x388ed1, 14, 150, { color: '#56b0ee', chance: 0.22 });
      break;
    case 'lava':
      fillNoisy(ctx, ox, oy, 0xe85a15, 28, seed, { color: '#ffc23b', chance: 0.22 });
      break;
    case 'obsidian':
      fillNoisy(ctx, ox, oy, 0x1a1324, 14, seed, { color: '#392852', chance: 0.2 });
      break;
    case 'crying_obsidian':
      fillNoisy(ctx, ox, oy, 0x1a1324, 14, seed, { color: '#9c3df5', chance: 0.22 });
      break;
    case 'oak_log_side':
      paintLogSide(ctx, ox, oy, 0x6e4e2e, 0x52391f, 160);
      break;
    case 'oak_log_top':
      paintLogTop(ctx, ox, oy, 0x6e4e2e, 0xb28752);
      break;
    case 'oak_leaves':
      paintLeaves(ctx, ox, oy, 0x46842c, 165);
      break;
    case 'oak_planks':
      paintPlanks(ctx, ox, oy, 0xb88b52, 0x7f5b31, 170);
      break;
    case 'birch_log_side':
      fillNoisy(ctx, ox, oy, 0xe2ddd2, 10, 172);
      for (const [kx, ky, kw, kh] of [[2, 2, 4, 2], [9, 5, 5, 2], [1, 9, 3, 2], [7, 12, 6, 2]]) {
        for (let dy = 0; dy < kh; dy++) {
          for (let dx = 0; dx < kw; dx++) px(ctx, ox, oy, kx + dx, ky + dy, '#3f3d39');
        }
      }
      break;
    case 'birch_log_top':
      paintLogTop(ctx, ox, oy, 0xdcd7cb, 0xc9b489);
      break;
    case 'birch_leaves':
      paintLeaves(ctx, ox, oy, 0x6e9d48, 175);
      break;
    case 'birch_planks':
      paintPlanks(ctx, ox, oy, 0xd1c18e, 0x998b5e, seed);
      break;
    case 'spruce_log_side':
      paintLogSide(ctx, ox, oy, 0x3b2817, 0x26190d, seed);
      break;
    case 'spruce_log_top':
      paintLogTop(ctx, ox, oy, 0x3b2817, 0x7d5d38);
      break;
    case 'spruce_leaves':
      paintLeaves(ctx, ox, oy, 0x2f5930, seed);
      break;
    case 'spruce_planks':
      paintPlanks(ctx, ox, oy, 0x755432, 0x4d361d, seed);
      break;
    case 'jungle_log_side':
      paintLogSide(ctx, ox, oy, 0x5c472c, 0x42311b, seed);
      break;
    case 'jungle_planks':
      paintPlanks(ctx, ox, oy, 0xad7850, 0x7a5233, seed);
      break;
    case 'acacia_log_side':
      paintLogSide(ctx, ox, oy, 0x69635a, 0x4c473f, seed);
      break;
    case 'acacia_log_top':
      paintLogTop(ctx, ox, oy, 0x69635a, 0xb86234);
      break;
    case 'acacia_planks':
      paintPlanks(ctx, ox, oy, 0xb86234, 0x804220, seed);
      break;
    case 'dark_oak_log_side':
      paintLogSide(ctx, ox, oy, 0x362617, 0x21170e, seed);
      break;
    case 'dark_oak_planks':
      paintPlanks(ctx, ox, oy, 0x452d17, 0x2b1b0c, seed);
      break;
    case 'cherry_log_side':
      paintLogSide(ctx, ox, oy, 0x3d282e, 0x291a1e, seed);
      break;
    case 'cherry_log_top':
      paintLogTop(ctx, ox, oy, 0x3d282e, 0xe8a7b0);
      break;
    case 'cherry_leaves':
      paintLeaves(ctx, ox, oy, 0xf2a5be, seed);
      break;
    case 'cherry_planks':
      paintPlanks(ctx, ox, oy, 0xe5a2ab, 0xb3747e, seed);
      break;
    case 'warped_planks':
      paintPlanks(ctx, ox, oy, 0x2b7a75, 0x1a5450, seed);
      break;
    case 'crimson_planks':
      paintPlanks(ctx, ox, oy, 0x6b2f45, 0x471c2c, seed);
      break;
    case 'stone_bricks':
      paintBricks(ctx, ox, oy, 0x86898b, 0x5c5e61, seed);
      break;
    case 'mossy_stone_bricks':
      paintBricks(ctx, ox, oy, 0x778270, 0x4c5e41, seed);
      break;
    case 'cracked_stone_bricks':
      paintBricks(ctx, ox, oy, 0x7d8082, 0x3b3d40, seed);
      break;
    case 'mud_bricks':
      paintBricks(ctx, ox, oy, 0x8f6d52, 0x5c4430, seed);
      break;
    case 'brick':
      paintBricks(ctx, ox, oy, 0xa34e3e, 0xd1c7b8, 190);
      break;
    case 'nether_bricks':
      paintBricks(ctx, ox, oy, 0x3b1e24, 0x200f13, seed);
      break;
    case 'prismarine':
      fillNoisy(ctx, ox, oy, 0x5c9c90, 18, seed, { color: '#78bfb2', chance: 0.22 });
      break;
    case 'prismarine_bricks':
      paintBricks(ctx, ox, oy, 0x62aa9d, 0x3d7369, seed);
      break;
    case 'sea_lantern':
      paintMineralBlock(ctx, ox, oy, 0xb5e6e2, 0xf0ffff, 0x78aba6, seed);
      break;
    case 'quartz_block':
      paintMineralBlock(ctx, ox, oy, 0xebe6dd, 0xfcf9f2, 0xc9c2b6, seed);
      break;
    case 'quartz_pillar_side':
      paintLogSide(ctx, ox, oy, 0xebe6dd, 0xd1cac0, seed);
      break;
    case 'end_stone':
      fillNoisy(ctx, ox, oy, 0xdcdfa8, 18, seed, { color: '#c4c78e', chance: 0.22 });
      break;
    case 'end_stone_bricks':
      paintBricks(ctx, ox, oy, 0xd8dba2, 0xa8ab79, seed);
      break;
    case 'purpur_block':
      paintMineralBlock(ctx, ox, oy, 0xa677a6, 0xc497c4, 0x784f78, seed);
      break;
    case 'purpur_pillar_side':
      paintLogSide(ctx, ox, oy, 0xab7cab, 0x805680, seed);
      break;
    case 'coal_ore':
      paintOre(ctx, ox, oy, '#222427', '#3f4246');
      break;
    case 'iron_ore':
      paintOre(ctx, ox, oy, '#d8b89b', '#a88468');
      break;
    case 'copper_ore':
      paintOre(ctx, ox, oy, '#e0895c', '#459e7c');
      break;
    case 'gold_ore':
      paintOre(ctx, ox, oy, '#f8d44e', '#c99824');
      break;
    case 'redstone_ore':
      paintOre(ctx, ox, oy, '#f2382e', '#a81c16');
      break;
    case 'lapis_ore':
      paintOre(ctx, ox, oy, '#3870e8', '#1d3c99');
      break;
    case 'diamond_ore':
      paintOre(ctx, ox, oy, '#5df0f2', '#26b6bc');
      break;
    case 'emerald_ore':
      paintOre(ctx, ox, oy, '#38e27c', '#189c4e');
      break;
    case 'ancient_debris':
      paintMineralBlock(ctx, ox, oy, 0x614438, 0x876253, 0x3b261d, seed);
      break;
    case 'coal_block':
      paintMineralBlock(ctx, ox, oy, 0x1c1d20, 0x383a40, 0x0f1012, seed);
      break;
    case 'iron_block':
      paintMineralBlock(ctx, ox, oy, 0xd8dce0, 0xf5f8fa, 0x9ea3a8, seed);
      break;
    case 'copper_block':
      paintMineralBlock(ctx, ox, oy, 0xc9704b, 0xe89572, 0x944b2d, seed);
      break;
    case 'gold_block':
      paintMineralBlock(ctx, ox, oy, 0xf5cc42, 0xfff096, 0xc79518, seed);
      break;
    case 'redstone_block':
      paintMineralBlock(ctx, ox, oy, 0xc9221c, 0xf24e44, 0x8a110c, seed);
      break;
    case 'lapis_block':
      paintMineralBlock(ctx, ox, oy, 0x244fa6, 0x4b7de0, 0x142e69, seed);
      break;
    case 'diamond_block':
      paintMineralBlock(ctx, ox, oy, 0x60eaed, 0xc4feff, 0x2db2b8, seed);
      break;
    case 'emerald_block':
      paintMineralBlock(ctx, ox, oy, 0x2bd16a, 0x87f5ad, 0x158c42, seed);
      break;
    case 'amethyst_block':
      fillNoisy(ctx, ox, oy, 0x915cc2, 22, seed, { color: '#cf9cf7', chance: 0.22 });
      break;
    case 'netherite_block':
      paintMineralBlock(ctx, ox, oy, 0x454045, 0x6b636b, 0x262226, seed);
      break;
    case 'netherrack':
      fillNoisy(ctx, ox, oy, 0x733232, 20, seed, { color: '#542020', chance: 0.24 });
      break;
    case 'soul_sand':
      fillNoisy(ctx, ox, oy, 0x523e33, 18, seed, { color: '#33241c', chance: 0.26 });
      break;
    case 'basalt_side':
      paintLogSide(ctx, ox, oy, 0x505157, 0x38393e, seed);
      break;
    case 'basalt_top':
      paintMineralBlock(ctx, ox, oy, 0x5a5b61, 0x73747b, 0x3c3d42, seed);
      break;
    case 'blackstone':
      fillNoisy(ctx, ox, oy, 0x2b272f, 18, seed, { color: '#1b181f', chance: 0.26 });
      break;
    case 'magma_block':
      fillNoisy(ctx, ox, oy, 0x3b1b12, 16, seed, { color: '#ff8a1f', chance: 0.34 });
      break;
    case 'shroomlight':
      fillNoisy(ctx, ox, oy, 0xf29f46, 26, seed, { color: '#ffe385', chance: 0.24 });
      break;
    case 'sponge':
      fillNoisy(ctx, ox, oy, 0xc9c246, 18, seed, { color: '#9c9223', chance: 0.22 });
      break;
    case 'hay_bale_side':
      paintLogSide(ctx, ox, oy, 0xc7a730, 0xa88a1e, seed);
      for (let x = 0; x < 16; x++) {
        px(ctx, ox, oy, x, 4, '#a63726');
        px(ctx, ox, oy, x, 11, '#a63726');
      }
      break;
    case 'hay_bale_top':
      fillNoisy(ctx, ox, oy, 0xc7a730, 18, seed, { color: '#9e821c', chance: 0.22 });
      break;
    case 'pumpkin_side':
      paintLogSide(ctx, ox, oy, 0xd67e20, 0xb56212, seed);
      break;
    case 'pumpkin_top':
      paintLogTop(ctx, ox, oy, 0xb86512, 0xd98626);
      px(ctx, ox, oy, 7, 7, '#5a6b28');
      px(ctx, ox, oy, 8, 7, '#5a6b28');
      break;
    case 'carved_pumpkin_front':
      paintTile(ctx, 'pumpkin_side', ox, oy);
      for (const [ex, ey] of [[4, 5], [5, 5], [4, 6], [10, 5], [11, 5], [11, 6], [7, 8], [8, 8]]) {
        px(ctx, ox, oy, ex, ey, '#2b180b');
      }
      for (let x = 4; x < 12; x++) px(ctx, ox, oy, x, 11, '#2b180b');
      break;
    case 'jack_o_lantern_front':
      paintTile(ctx, 'pumpkin_side', ox, oy);
      for (const [ex, ey] of [[4, 5], [5, 5], [4, 6], [10, 5], [11, 5], [11, 6], [7, 8], [8, 8]]) {
        px(ctx, ox, oy, ex, ey, '#ffe570');
      }
      for (let x = 4; x < 12; x++) px(ctx, ox, oy, x, 11, '#ffb82e');
      break;
    case 'melon_side':
      paintLogSide(ctx, ox, oy, 0x72a336, 0x4b7020, seed);
      break;
    case 'melon_top':
      paintLogTop(ctx, ox, oy, 0x4b7020, 0x79ab3c);
      break;
    case 'cactus_side':
      paintLogSide(ctx, ox, oy, 0x4e8f35, 0x366622, seed);
      break;
    case 'cactus_top':
      paintLogTop(ctx, ox, oy, 0x366622, 0x5ca13e);
      break;
    case 'tnt_side':
      fillNoisy(ctx, ox, oy, 0xd43b2a, 12, seed);
      for (let y = 5; y < 11; y++) {
        for (let x = 0; x < 16; x++) px(ctx, ox, oy, x, y, '#ede6d8');
      }
      for (const [tx, ty] of [[2,6],[3,6],[4,6],[3,7],[3,8],[3,9],[7,6],[7,7],[7,8],[7,9],[8,7],[9,8],[10,6],[10,7],[10,8],[10,9],[12,6],[13,6],[14,6],[13,7],[13,8],[13,9]]) {
        px(ctx, ox, oy, tx, ty, '#231f1c');
      }
      break;
    case 'tnt_top':
      paintMineralBlock(ctx, ox, oy, 0xd43b2a, 0xeb5a46, 0x992014, seed);
      break;
    case 'tnt_bottom':
      paintMineralBlock(ctx, ox, oy, 0xb83121, 0xd44635, 0x7a1c12, seed);
      break;
    case 'slime_block':
      ctx.fillStyle = 'rgba(110, 209, 98, 0.72)';
      ctx.fillRect(ox, oy, 16, 16);
      ctx.fillStyle = 'rgba(65, 163, 55, 0.85)';
      ctx.fillRect(ox + 4, oy + 4, 8, 8);
      break;
    case 'honey_block':
      ctx.fillStyle = 'rgba(235, 170, 52, 0.76)';
      ctx.fillRect(ox, oy, 16, 16);
      ctx.fillStyle = 'rgba(255, 214, 112, 0.65)';
      ctx.fillRect(ox + 3, oy + 3, 10, 10);
      break;
    case 'bone_block_side':
      paintLogSide(ctx, ox, oy, 0xe6e0d1, 0xc9c2b2, seed);
      break;
    case 'bone_block_top':
      paintMineralBlock(ctx, ox, oy, 0xe6e0d1, 0xf7f4eb, 0xb8b09e, seed);
      break;
    case 'glass':
      ctx.fillStyle = 'rgba(180, 232, 250, 0.22)';
      ctx.fillRect(ox, oy, 16, 16);
      for (let i = 0; i < 16; i++) {
        px(ctx, ox, oy, i, 0, 'rgba(235, 249, 255, 0.92)');
        px(ctx, ox, oy, i, 15, 'rgba(205, 236, 248, 0.85)');
        px(ctx, ox, oy, 0, i, 'rgba(235, 249, 255, 0.92)');
        px(ctx, ox, oy, 15, i, 'rgba(205, 236, 248, 0.85)');
      }
      px(ctx, ox, oy, 3, 4, 'rgba(255,255,255,0.85)');
      px(ctx, ox, oy, 4, 3, 'rgba(255,255,255,0.85)');
      break;
    case 'tinted_glass':
      ctx.fillStyle = 'rgba(58, 42, 72, 0.65)';
      ctx.fillRect(ox, oy, 16, 16);
      for (let i = 0; i < 16; i++) {
        px(ctx, ox, oy, i, 0, '#271c30');
        px(ctx, ox, oy, i, 15, '#271c30');
        px(ctx, ox, oy, 0, i, '#271c30');
        px(ctx, ox, oy, 15, i, '#271c30');
      }
      break;
    case 'terracotta':
      fillNoisy(ctx, ox, oy, 0x995d45, 8, seed);
      break;
    case 'crafting_top':
      paintTile(ctx, 'oak_planks', ox, oy);
      for (let y = 2; y < 14; y++) {
        for (let x = 2; x < 14; x++) {
          px(ctx, ox, oy, x, y, y === 2 || y === 6 || y === 10 || y === 13 || x === 2 || x === 6 || x === 10 || x === 13 ? '#4e351c' : '#c79b5e');
        }
      }
      break;
    case 'crafting_side':
      paintTile(ctx, 'oak_planks', ox, oy);
      for (let x = 0; x < 16; x++) px(ctx, ox, oy, x, 0, '#6a4a28');
      for (let y = 4; y < 12; y++) px(ctx, ox, oy, 4, y, '#c4c7ca');
      for (let x = 9; x < 13; x++) px(ctx, ox, oy, x, 5, '#b6b9bc');
      for (let y = 6; y < 13; y++) px(ctx, ox, oy, 11, y, '#624121');
      break;
    case 'furnace_side':
      paintTile(ctx, 'cobblestone', ox, oy);
      break;
    case 'furnace_front':
      paintTile(ctx, 'furnace_side', ox, oy);
      for (let y = 8; y < 14; y++) {
        for (let x = 4; x < 12; x++) {
          px(ctx, ox, oy, x, y, y === 8 || y === 13 || x === 4 || x === 11 ? '#383838' : y > 10 ? '#ff9d2e' : '#2d1c14');
        }
      }
      break;
    case 'blast_furnace_side':
      paintMineralBlock(ctx, ox, oy, 0x555659, 0x737578, 0x36373a, seed);
      break;
    case 'blast_furnace_front':
      paintTile(ctx, 'blast_furnace_side', ox, oy);
      for (let y = 8; y < 13; y++) {
        for (let x = 4; x < 12; x++) px(ctx, ox, oy, x, y, y > 10 ? '#ff8b2e' : '#1f1916');
      }
      break;
    case 'smoker_side':
      paintLogSide(ctx, ox, oy, 0x6b5238, 0x453525, seed);
      break;
    case 'smoker_front':
      paintTile(ctx, 'smoker_side', ox, oy);
      for (let y = 8; y < 13; y++) {
        for (let x = 4; x < 12; x++) px(ctx, ox, oy, x, y, y > 10 ? '#ffa938' : '#261912');
      }
      break;
    case 'chest_top':
      paintMineralBlock(ctx, ox, oy, 0xa8742f, 0xc99349, 0x593911, seed);
      break;
    case 'chest_side':
      paintMineralBlock(ctx, ox, oy, 0x9c6b2c, 0xc28a40, 0x52340f, seed);
      for (let x = 0; x < 16; x++) px(ctx, ox, oy, x, 5, '#3b240b');
      break;
    case 'chest_front':
      paintTile(ctx, 'chest_side', ox, oy);
      px(ctx, ox, oy, 7, 4, '#d9dadc');
      px(ctx, ox, oy, 8, 4, '#d9dadc');
      px(ctx, ox, oy, 7, 5, '#b8bdc2');
      px(ctx, ox, oy, 8, 5, '#b8bdc2');
      break;
    case 'ender_chest_side':
      paintMineralBlock(ctx, ox, oy, 0x1d3833, 0x38665e, 0x0e1f1c, seed);
      break;
    case 'ender_chest_front':
      paintTile(ctx, 'ender_chest_side', ox, oy);
      px(ctx, ox, oy, 7, 4, '#88f2d8');
      px(ctx, ox, oy, 8, 4, '#88f2d8');
      break;
    case 'barrel_top':
      paintPlanks(ctx, ox, oy, 0x87623a, 0x4f3820, seed);
      for (let i = 0; i < 16; i++) {
        px(ctx, ox, oy, i, 0, '#44464a');
        px(ctx, ox, oy, i, 15, '#44464a');
      }
      break;
    case 'barrel_side':
      paintLogSide(ctx, ox, oy, 0x87623a, 0x634525, seed);
      for (let x = 0; x < 16; x++) {
        px(ctx, ox, oy, x, 3, '#44464a');
        px(ctx, ox, oy, x, 12, '#44464a');
      }
      break;
    case 'enchanting_top':
      fillNoisy(ctx, ox, oy, 0x8f2828, 12, seed);
      for (const [gx, gy] of [[1,1],[14,1],[1,14],[14,14],[2,1],[13,1],[2,14],[13,14]]) px(ctx, ox, oy, gx, gy, '#5df0f2');
      break;
    case 'enchanting_side':
      paintTile(ctx, 'obsidian', ox, oy);
      for (let x = 0; x < 16; x++) px(ctx, ox, oy, x, 0, '#a32c2c');
      for (let x = 0; x < 16; x++) px(ctx, ox, oy, x, 1, '#a32c2c');
      px(ctx, ox, oy, 4, 4, '#5df0f2');
      px(ctx, ox, oy, 11, 4, '#5df0f2');
      break;
    case 'anvil_top':
      paintMineralBlock(ctx, ox, oy, 0x45474a, 0x696c70, 0x26282a, seed);
      break;
    case 'jukebox_side':
      paintMineralBlock(ctx, ox, oy, 0x6e4429, 0x9c6540, 0x402514, seed);
      break;
    case 'jukebox_top':
      paintTile(ctx, 'jukebox_side', ox, oy);
      for (let x = 4; x < 12; x++) px(ctx, ox, oy, x, 7, '#1a1816');
      break;
    case 'note_block':
      paintMineralBlock(ctx, ox, oy, 0x7d4f32, 0xa8704a, 0x4c2d1b, seed);
      break;
    case 'beacon':
      ctx.fillStyle = '#c8f5f5';
      ctx.fillRect(ox, oy, 16, 16);
      ctx.fillStyle = '#5ee0de';
      ctx.fillRect(ox + 3, oy + 3, 10, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 5, oy + 5, 6, 6);
      break;
    case 'redstone_lamp':
      paintMineralBlock(ctx, ox, oy, 0xe8a846, 0xfff0b3, 0x633c18, seed);
      break;
    case 'glowstone':
      fillNoisy(ctx, ox, oy, 0xf2c557, 28, 200, { color: '#fff3b8', chance: 0.25 });
      break;
    case 'bookshelf':
      paintTile(ctx, 'oak_planks', ox, oy);
      {
        const bookColors = ['#b33939', '#2e6f95', '#4f8a4b', '#c78c2e', '#7f4d8c', '#e6d8bd'];
        const r = seededRand(205);
        for (const rowY of [2, 9]) {
          for (let x = 1; x < 15; x++) {
            if (x % 3 === 0) {
              for (let y = rowY; y < rowY + 5; y++) px(ctx, ox, oy, x, y, '#2c1e12');
            } else {
              const c = bookColors[Math.floor(r() * bookColors.length)];
              for (let y = rowY; y < rowY + 5; y++) px(ctx, ox, oy, x, y, y === rowY + 1 ? '#f0e5cc' : c);
            }
          }
        }
      }
      break;
    case 'tall_grass':
      {
        const r = seededRand(210);
        for (const bx of [3, 5, 7, 9, 11, 13]) {
          const h = 6 + Math.floor(r() * 8);
          for (let i = 0; i < h; i++) px(ctx, ox, oy, bx, 15 - i, shadeHex(0x5da137, i * 3));
        }
      }
      break;
    case 'poppy':
      paintFlower(ctx, ox, oy, '#3f7c27', '#f24b3d', '#c92a22', '#261812');
      break;
    case 'dandelion':
      paintFlower(ctx, ox, oy, '#47862c', '#ffe34d', '#e0b822', '#c99f12');
      break;
    case 'blue_orchid':
      paintFlower(ctx, ox, oy, '#3f7c27', '#4fc3f7', '#238ec4', '#f5f2e8');
      break;
    case 'cornflower':
      paintFlower(ctx, ox, oy, '#3f7c27', '#4d73e8', '#2c4aa8', '#1e3270');
      break;
    case 'brown_mushroom':
      for (let y = 10; y < 16; y++) { px(ctx, ox, oy, 7, y, '#cfc5b4'); px(ctx, ox, oy, 8, y, '#e3dacb'); }
      for (let x = 4; x < 12; x++) px(ctx, ox, oy, x, 9, '#996f49');
      for (let x = 5; x < 11; x++) px(ctx, ox, oy, x, 8, '#a87d56');
      for (let x = 6; x < 10; x++) px(ctx, ox, oy, x, 7, '#b58a63');
      break;
    case 'red_mushroom':
      for (let y = 10; y < 16; y++) { px(ctx, ox, oy, 7, y, '#cfc5b4'); px(ctx, ox, oy, 8, y, '#e3dacb'); }
      for (let x = 4; x < 12; x++) px(ctx, ox, oy, x, 9, '#c92e2e');
      for (let x = 5; x < 11; x++) px(ctx, ox, oy, x, 8, '#de3c3c');
      for (let x = 6; x < 10; x++) px(ctx, ox, oy, x, 7, '#de3c3c');
      px(ctx, ox, oy, 6, 8, '#fff7f0');
      px(ctx, ox, oy, 10, 9, '#fff7f0');
      break;
    case 'dead_bush':
      for (const [bx, by] of [[7,15],[7,14],[7,13],[8,12],[9,11],[10,10],[6,11],[5,10],[4,9],[8,10],[8,9],[9,8],[6,13],[5,12]]) {
        px(ctx, ox, oy, bx, by, '#876034');
      }
      break;
    case 'sugar_cane':
      for (const sx of [4, 8, 12]) {
        for (let y = 1; y < 16; y++) px(ctx, ox, oy, sx, y, y % 4 === 0 ? '#65963e' : '#8fd15c');
      }
      break;
    case 'torch':
      for (let y = 6; y < 16; y++) { px(ctx, ox, oy, 7, y, '#7d5730'); px(ctx, ox, oy, 8, y, '#9b6e3e'); }
      px(ctx, ox, oy, 7, 5, '#ff8e1c'); px(ctx, ox, oy, 8, 5, '#ff8e1c');
      px(ctx, ox, oy, 7, 4, '#ffd94f'); px(ctx, ox, oy, 8, 4, '#fff6a6');
      break;
    case 'lantern':
      paintLantern(ctx, ox, oy, '#fff2a6', '#f2a43a');
      break;
    case 'soul_lantern':
      paintLantern(ctx, ox, oy, '#a8ffff', '#3ac7d9');
      break;
    default:
      fillNoisy(ctx, ox, oy, 0x8a8a8a, 14, seed);
      break;
  }
}

export interface TileUV {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

export interface AtlasResources {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  crackTextures: THREE.CanvasTexture[];
  getTileUV: (tile: TileName) => TileUV;
  iconCache: Map<AnyItemId, string>;
  getItemIcon: (id: AnyItemId) => string;
  dispose: () => void;
}

function drawIsometricBlockIcon(atlas: HTMLCanvasElement, blockId: BlockId): string {
  const def = BLOCK_DEFS[blockId];
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 48;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  if (def.renderPass === 'cross' || def.renderPass === 'torch') {
    const idx = TILE_INDEX[def.tiles.side] ?? 0;
    const sx = (idx % ATLAS_COLS) * TILE_PX;
    const sy = Math.floor(idx / ATLAS_COLS) * TILE_PX;
    ctx.drawImage(atlas, sx, sy, TILE_PX, TILE_PX, 6, 4, 36, 40);
    return c.toDataURL();
  }

  const drawFace = (tile: TileName, a: number, b: number, cc: number, d: number, e: number, f: number, tint: string) => {
    const idx = TILE_INDEX[tile] ?? 0;
    const sx = (idx % ATLAS_COLS) * TILE_PX;
    const sy = Math.floor(idx / ATLAS_COLS) * TILE_PX;
    ctx.save();
    ctx.transform(a, b, cc, d, e, f);
    ctx.drawImage(atlas, sx, sy, TILE_PX, TILE_PX, 0, 0, 16, 16);
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, 16, 16);
    }
    ctx.restore();
  };

  drawFace(def.tiles.top, 1.15, -0.58, 1.15, 0.58, 5.6, 14.5, 'rgba(255,255,255,0.08)');
  drawFace(def.tiles.front ?? def.tiles.side, 1.15, 0.58, 0, 1.32, 5.6, 14.5, 'rgba(0,0,0,0.08)');
  drawFace(def.tiles.side, 1.15, -0.58, 0, 1.32, 24.0, 23.8, 'rgba(0,0,0,0.28)');

  return c.toDataURL();
}

function drawItemIcon(itemId: ItemId): string {
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 48;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const def = ITEM_DEFS[itemId];
  const r = (x: number, y: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x * 3, y * 3, w * 3, h * 3);
  };
  const col = def.color;
  const acc = def.accent ?? 'rgba(255,255,255,0.45)';

  switch (def.shape) {
    case 'pickaxe':
      for (let i = 0; i < 9; i++) { r(3 + i, 12 - i, 1, 1, '#8c6134'); if (i > 0) r(3 + i, 13 - i, 1, 1, '#6a4622'); }
      r(6, 2, 6, 1, col); r(8, 3, 5, 1, col); r(11, 4, 2, 3, col); r(12, 6, 1, 3, col); r(6, 2, 4, 1, 'rgba(255,255,255,0.35)');
      break;
    case 'axe':
      for (let i = 0; i < 10; i++) r(3 + i, 12 - i, 1.2, 1.2, '#8c6134');
      r(7, 2, 5, 4, col); r(8, 1, 3, 2, col); r(6, 3, 2, 3, col); r(7, 2, 3, 1, 'rgba(255,255,255,0.35)');
      break;
    case 'shovel':
      for (let i = 0; i < 8; i++) r(3 + i, 12 - i, 1.2, 1.2, '#8c6134');
      r(9, 2, 4, 4, col); r(10, 1, 2, 1, col); r(9, 2, 2, 2, 'rgba(255,255,255,0.35)');
      break;
    case 'sword':
      for (let i = 0; i < 7; i++) { r(6 + i, 8 - i, 2, 2, col); r(6 + i, 8 - i, 1, 1, 'rgba(255,255,255,0.35)'); }
      r(4, 9, 5, 1, '#614628'); r(5, 10, 4, 1, '#4a341c'); r(3, 12, 2, 2, '#8c6134'); r(2, 13, 2, 2, '#5a3b1c');
      break;
    case 'stick':
      for (let i = 0; i < 10; i++) { r(3 + i, 12 - i, 1.5, 1.5, col); r(3 + i, 13 - i, 1, 1, acc); }
      break;
    case 'ingot':
    case 'brick':
      r(3, 6, 10, 5, 'rgba(0,0,0,0.3)'); r(3, 6, 10, 4, col); r(4, 5, 8, 4, col); r(5, 5, 5, 1, 'rgba(255,255,255,0.5)');
      break;
    case 'gem':
      r(6, 3, 4, 10, col); r(4, 5, 8, 6, col); r(5, 4, 6, 8, col); r(6, 5, 2, 3, 'rgba(255,255,255,0.6)');
      break;
    case 'nugget':
      r(6, 6, 4, 4, col); r(5, 7, 6, 3, col); r(6, 6, 2, 1, 'rgba(255,255,255,0.6)');
      break;
    case 'dust':
      for (const [dx, dy] of [[7,4],[6,5],[8,5],[5,7],[7,7],[9,7],[4,9],[6,9],[8,9],[10,9],[6,11],[8,11]]) r(dx, dy, 2, 2, col);
      break;
    case 'coal':
      r(5, 4, 6, 8, col); r(4, 6, 8, 5, col); r(6, 5, 3, 2, 'rgba(255,255,255,0.2)');
      break;
    case 'ball':
    case 'eye':
      r(5, 4, 6, 8, col); r(4, 5, 8, 6, col); r(6, 5, 2, 2, acc);
      if (def.shape === 'eye') r(7, 7, 2, 2, '#111');
      break;
    case 'apple':
      r(7, 2, 1, 3, '#6e4923'); r(8, 2, 2, 2, '#579c35'); r(4, 5, 8, 7, col); r(5, 4, 6, 9, col); r(5, 5, 2, 3, 'rgba(255,255,255,0.55)');
      break;
    case 'bread':
      r(2, 7, 12, 5, '#9d6222'); r(3, 5, 10, 5, col); r(5, 6, 1, 2, '#f0cb7e'); r(8, 6, 1, 2, '#f0cb7e'); r(11, 6, 1, 2, '#f0cb7e');
      break;
    case 'carrot':
      r(8, 2, 3, 3, '#4f9c35');
      for (let i = 0; i < 6; i++) r(8 - i, 5 + i, 3, 2, col);
      break;
    case 'meat':
      r(3, 5, 10, 6, col); r(4, 4, 8, 8, col); r(5, 6, 5, 2, 'rgba(255,220,200,0.4)');
      break;
    case 'cookie':
      r(4, 5, 8, 6, col); r(5, 4, 6, 8, col); r(6, 6, 1, 1, '#4a2b12'); r(9, 7, 1, 1, '#4a2b12'); r(7, 9, 1, 1, '#4a2b12');
      break;
    case 'pie':
      r(3, 7, 10, 5, '#9e6224'); r(4, 6, 8, 4, col); r(6, 7, 2, 1, '#f7e6c4');
      break;
    case 'bottle':
      r(6, 2, 4, 2, '#8c6134'); r(5, 4, 6, 2, '#e3f4fc'); r(4, 6, 8, 7, '#e3f4fc'); r(5, 7, 6, 5, col);
      break;
    case 'bowl':
      r(3, 7, 10, 4, '#8c6134'); r(4, 11, 8, 2, '#694521'); r(4, 6, 8, 2, col);
      break;
    case 'berries':
      r(5, 6, 3, 3, col); r(8, 7, 3, 3, col); r(6, 9, 3, 3, col); r(7, 4, 2, 2, '#4a8f2c');
      break;
    case 'bucket':
      r(4, 4, 8, 8, col); r(5, 5, 6, 3, acc === 'rgba(255,255,255,0.45)' ? '#6b7075' : acc); r(5, 11, 6, 1, '#6b7075');
      break;
    case 'book':
      r(3, 3, 10, 10, col); r(5, 4, 7, 8, acc); r(4, 3, 2, 10, '#4f2c16');
      break;
    case 'paper':
      r(4, 3, 8, 10, col); r(5, 5, 5, 1, '#ccc6b8'); r(5, 7, 6, 1, '#ccc6b8');
      break;
    case 'helmet':
      r(3, 4, 10, 6, col); r(4, 3, 8, 3, col); r(5, 8, 6, 3, 'rgba(0,0,0,0.45)');
      break;
    case 'chestplate':
      r(2, 3, 4, 4, col); r(10, 3, 4, 4, col); r(4, 4, 8, 9, col); r(6, 3, 4, 2, 'rgba(0,0,0,0.35)');
      break;
    case 'leggings':
      r(4, 3, 8, 4, col); r(4, 7, 3, 6, col); r(9, 7, 3, 6, col);
      break;
    case 'boots':
      r(3, 8, 4, 5, col); r(9, 8, 4, 5, col); r(2, 11, 5, 2, col); r(9, 11, 5, 2, col);
      break;
    case 'shield':
      r(4, 2, 8, 12, col); r(3, 3, 10, 10, acc); r(5, 3, 6, 10, col);
      break;
    case 'bow':
      r(5, 2, 2, 12, '#e3e0d8'); r(7, 2, 3, 2, col); r(9, 4, 2, 8, col); r(7, 12, 3, 2, col);
      break;
    case 'arrow':
      for (let i = 0; i < 8; i++) r(4 + i, 11 - i, 1, 1, col);
      r(11, 2, 3, 3, acc); r(3, 11, 2, 2, '#f2eee4');
      break;
    case 'shears':
      r(4, 7, 3, 3, '#b8bdc2'); r(9, 7, 3, 3, '#b8bdc2'); r(5, 4, 2, 4, col); r(9, 4, 2, 4, col);
      break;
    case 'flintsteel':
      r(4, 6, 5, 5, acc); r(8, 4, 4, 5, col);
      break;
    case 'rod':
      for (let i = 0; i < 9; i++) r(3 + i, 12 - i, 1, 1, col);
      for (let y = 4; y < 12; y++) r(11, y, 1, 1, acc);
      break;
    case 'compass':
    case 'clock':
      r(4, 4, 8, 8, col); r(5, 5, 6, 6, def.shape === 'clock' ? '#203864' : '#26282a'); r(7, 5, 2, 4, acc);
      break;
    case 'bone':
      r(3, 11, 3, 3, col); r(10, 2, 3, 3, col);
      for (let i = 0; i < 7; i++) r(5 + i, 10 - i, 1.5, 1.5, col);
      break;
    case 'feather':
      for (let i = 0; i < 8; i++) r(4 + i, 11 - i, 2, 2, col);
      break;
    case 'leather':
      r(4, 3, 8, 10, col); r(3, 4, 10, 8, col); r(5, 5, 3, 2, 'rgba(255,255,255,0.2)');
      break;
    case 'string':
      r(4, 4, 8, 2, col); r(10, 6, 2, 4, col); r(4, 8, 8, 2, col);
      break;
    case 'wheat':
      for (const wx of [5, 8, 11]) { for (let y = 3; y < 13; y++) r(wx, y, 1.2, 1.2, col); }
      break;
    default:
      r(4, 4, 8, 8, col);
      break;
  }
  return c.toDataURL();
}

function buildCrackTextures(): THREE.CanvasTexture[] {
  const stages: THREE.CanvasTexture[] = [];
  for (let s = 0; s < 6; s++) {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d')!;
    const r = seededRand(900 + s * 37);
    ctx.fillStyle = `rgba(18, 16, 14, ${0.22 + s * 0.1})`;
    const branches = 2 + s * 2;
    for (let b = 0; b < branches; b++) {
      let x = 7 + (r() - 0.5) * 4;
      let y = 7 + (r() - 0.5) * 4;
      const len = 3 + s * 2;
      for (let step = 0; step < len; step++) {
        ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
        x += (r() - 0.5) * 2.2;
        y += (r() - 0.5) * 2.2;
        x = Math.max(0, Math.min(15, x));
        y = Math.max(0, Math.min(15, y));
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    stages.push(tex);
  }
  return stages;
}

export function createAtlasResources(maxAnisotropy: number): AtlasResources {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * TILE_PX;
  canvas.height = ATLAS_ROWS * TILE_PX;
  const ctx = canvas.getContext('2d')!;

  TILE_ORDER.forEach((name, idx) => {
    const ox = (idx % ATLAS_COLS) * TILE_PX;
    const oy = Math.floor(idx / ATLAS_COLS) * TILE_PX;
    paintTile(ctx, name, ox, oy);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.anisotropy = Math.min(4, maxAnisotropy);
  texture.needsUpdate = true;

  const crackTextures = buildCrackTextures();
  const iconCache = new Map<AnyItemId, string>();

  const getTileUV = (tile: TileName): TileUV => {
    const idx = TILE_INDEX[tile] ?? 0;
    const col = idx % ATLAS_COLS;
    const row = Math.floor(idx / ATLAS_COLS);
    const pad = 0.0012;
    const u0 = col / ATLAS_COLS + pad;
    const u1 = (col + 1) / ATLAS_COLS - pad;
    const v1 = 1 - row / ATLAS_ROWS - pad;
    const v0 = 1 - (row + 1) / ATLAS_ROWS + pad;
    return { u0, v0, u1, v1 };
  };

  const getItemIcon = (id: AnyItemId): string => {
    const cached = iconCache.get(id);
    if (cached) return cached;
    const url = isBlockId(id) ? drawIsometricBlockIcon(canvas, id) : drawItemIcon(id);
    iconCache.set(id, url);
    return url;
  };

  const dispose = () => {
    texture.dispose();
    crackTextures.forEach((t) => t.dispose());
  };

  return {
    canvas,
    texture,
    crackTextures,
    getTileUV,
    iconCache,
    getItemIcon,
    dispose,
  };
}
