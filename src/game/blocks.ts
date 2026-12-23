import {
  AnyItemId,
  BlockCategory,
  BlockDef,
  BlockId,
  ItemCategory,
  ItemDef,
  ItemId,
  Recipe,
  SoundMaterial,
} from './types';

function makeBlock(
  id: BlockId,
  name: string,
  category: BlockCategory,
  tile: string,
  particleColor: number,
  sound: SoundMaterial,
  hardness = 1.0,
  opts?: Partial<BlockDef>
): BlockDef {
  return {
    id,
    name,
    category,
    hardness,
    solid: opts?.solid ?? true,
    transparent: opts?.transparent ?? false,
    renderPass: opts?.renderPass ?? 'opaque',
    tiles: opts?.tiles ?? { top: tile, bottom: tile, side: tile },
    sound,
    particleColor,
    drop: opts?.drop === undefined ? id : opts.drop,
    dropCount: opts?.dropCount,
    preferredTool: opts?.preferredTool,
    minToolTier: opts?.minToolTier,
    emissive: opts?.emissive,
    lightLevel: opts?.lightLevel,
    placeable: opts?.placeable ?? true,
    creativeVisible: opts?.creativeVisible ?? true,
  };
}

export const BLOCK_DEFS: Record<BlockId, BlockDef> = {
  [BlockId.Air]: makeBlock(BlockId.Air, 'Air', 'Terrain', 'dirt', 0xffffff, 'grass', 0, {
    solid: false,
    transparent: true,
    drop: null,
    creativeVisible: false,
  }),
  [BlockId.Grass]: makeBlock(BlockId.Grass, 'Grass Block', 'Terrain', 'grass_side', 0x67a645, 'grass', 0.55, {
    tiles: { top: 'grass_top', bottom: 'dirt', side: 'grass_side' },
    drop: BlockId.Dirt,
    preferredTool: 'shovel',
  }),
  [BlockId.Dirt]: makeBlock(BlockId.Dirt, 'Dirt', 'Terrain', 'dirt', 0x865d3b, 'dirt', 0.45, {
    preferredTool: 'shovel',
  }),
  [BlockId.CoarseDirt]: makeBlock(BlockId.CoarseDirt, 'Coarse Dirt', 'Terrain', 'coarse_dirt', 0x775436, 'dirt', 0.5, {
    preferredTool: 'shovel',
  }),
  [BlockId.Podzol]: makeBlock(BlockId.Podzol, 'Podzol', 'Terrain', 'podzol_side', 0x6b4b2a, 'dirt', 0.55, {
    tiles: { top: 'podzol_top', bottom: 'dirt', side: 'podzol_side' },
    drop: BlockId.Dirt,
    preferredTool: 'shovel',
  }),
  [BlockId.Mycelium]: makeBlock(BlockId.Mycelium, 'Mycelium', 'Terrain', 'mycelium_side', 0x7f6c78, 'grass', 0.55, {
    tiles: { top: 'mycelium_top', bottom: 'dirt', side: 'mycelium_side' },
    drop: BlockId.Dirt,
    preferredTool: 'shovel',
  }),
  [BlockId.Stone]: makeBlock(BlockId.Stone, 'Stone', 'Stone', 'stone', 0x848789, 'stone', 1.8, {
    drop: BlockId.Cobblestone,
    preferredTool: 'pickaxe',
  }),
  [BlockId.Granite]: makeBlock(BlockId.Granite, 'Granite', 'Stone', 'granite', 0x9b6b57, 'stone', 1.8, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.Diorite]: makeBlock(BlockId.Diorite, 'Diorite', 'Stone', 'diorite', 0xc8c7c5, 'stone', 1.8, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.Andesite]: makeBlock(BlockId.Andesite, 'Andesite', 'Stone', 'andesite', 0x878a8b, 'stone', 1.8, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.Deepslate]: makeBlock(BlockId.Deepslate, 'Deepslate', 'Stone', 'deepslate', 0x4c4d52, 'stone', 2.4, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.Tuff]: makeBlock(BlockId.Tuff, 'Tuff', 'Stone', 'tuff', 0x6d6e67, 'stone', 1.8, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.Calcite]: makeBlock(BlockId.Calcite, 'Calcite', 'Stone', 'calcite', 0xdcded8, 'stone', 1.2, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.Cobblestone]: makeBlock(BlockId.Cobblestone, 'Cobblestone', 'Stone', 'cobblestone', 0x767879, 'stone', 1.9, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.MossyCobble]: makeBlock(BlockId.MossyCobble, 'Mossy Cobblestone', 'Stone', 'mossy_cobble', 0x5c7552, 'stone', 1.9, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.Bedrock]: makeBlock(BlockId.Bedrock, 'Bedrock', 'Stone', 'bedrock', 0x3b3d40, 'stone', 99999, {
    drop: null,
  }),
  [BlockId.Sand]: makeBlock(BlockId.Sand, 'Sand', 'Terrain', 'sand', 0xd9c68d, 'sand', 0.45, {
    preferredTool: 'shovel',
  }),
  [BlockId.RedSand]: makeBlock(BlockId.RedSand, 'Red Sand', 'Terrain', 'red_sand', 0xc26e3c, 'sand', 0.45, {
    preferredTool: 'shovel',
  }),
  [BlockId.Sandstone]: makeBlock(BlockId.Sandstone, 'Sandstone', 'Stone', 'sandstone_side', 0xd2be82, 'stone', 1.1, {
    tiles: { top: 'sandstone_top', bottom: 'sandstone_top', side: 'sandstone_side' },
    preferredTool: 'pickaxe',
  }),
  [BlockId.RedSandstone]: makeBlock(BlockId.RedSandstone, 'Red Sandstone', 'Stone', 'red_sandstone_side', 0xb85f2c, 'stone', 1.1, {
    tiles: { top: 'red_sandstone_top', bottom: 'red_sandstone_top', side: 'red_sandstone_side' },
    preferredTool: 'pickaxe',
  }),
  [BlockId.Gravel]: makeBlock(BlockId.Gravel, 'Gravel', 'Terrain', 'gravel', 0x8d8680, 'sand', 0.55, {
    preferredTool: 'shovel',
  }),
  [BlockId.Clay]: makeBlock(BlockId.Clay, 'Clay Block', 'Terrain', 'clay', 0x9ca4b3, 'dirt', 0.55, {
    drop: ItemId.ClayBall,
    dropCount: 4,
    preferredTool: 'shovel',
  }),
  [BlockId.Snow]: makeBlock(BlockId.Snow, 'Snow Block', 'Terrain', 'snow', 0xeef5fa, 'snow', 0.35, {
    preferredTool: 'shovel',
  }),
  [BlockId.SnowGrass]: makeBlock(BlockId.SnowGrass, 'Snowy Grass', 'Terrain', 'snow_grass_side', 0xdfe9f0, 'snow', 0.5, {
    tiles: { top: 'snow', bottom: 'dirt', side: 'snow_grass_side' },
    drop: BlockId.Dirt,
    preferredTool: 'shovel',
  }),
  [BlockId.Ice]: makeBlock(BlockId.Ice, 'Ice', 'Terrain', 'ice', 0x9ecbf7, 'glass', 0.5, {
    transparent: true,
    renderPass: 'water',
    preferredTool: 'pickaxe',
  }),
  [BlockId.PackedIce]: makeBlock(BlockId.PackedIce, 'Packed Ice', 'Terrain', 'packed_ice', 0x8db8ee, 'glass', 0.8, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.Water]: makeBlock(BlockId.Water, 'Water', 'Terrain', 'water', 0x3b8ed6, 'water', 9999, {
    solid: false,
    transparent: true,
    renderPass: 'water',
    drop: null,
    placeable: false,
    creativeVisible: false,
  }),
  [BlockId.Lava]: makeBlock(BlockId.Lava, 'Lava', 'Nether', 'lava', 0xf0651a, 'water', 9999, {
    solid: false,
    transparent: false,
    emissive: true,
    lightLevel: 15,
    drop: null,
  }),
  [BlockId.Obsidian]: makeBlock(BlockId.Obsidian, 'Obsidian', 'Nether', 'obsidian', 0x20172b, 'stone', 4.5, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.CryingObsidian]: makeBlock(BlockId.CryingObsidian, 'Crying Obsidian', 'Nether', 'crying_obsidian', 0x5c27b0, 'stone', 4.5, {
    preferredTool: 'pickaxe',
    emissive: true,
    lightLevel: 10,
  }),

  // Wood Variants
  [BlockId.OakLog]: makeBlock(BlockId.OakLog, 'Oak Log', 'Wood', 'oak_log_side', 0x715333, 'wood', 1.1, {
    tiles: { top: 'oak_log_top', bottom: 'oak_log_top', side: 'oak_log_side' },
    preferredTool: 'axe',
  }),
  [BlockId.OakLeaves]: makeBlock(BlockId.OakLeaves, 'Oak Leaves', 'Nature', 'oak_leaves', 0x4b8730, 'leaves', 0.25, {
    transparent: true,
    renderPass: 'cutout',
  }),
  [BlockId.OakPlanks]: makeBlock(BlockId.OakPlanks, 'Oak Planks', 'Wood', 'oak_planks', 0xb28751, 'wood', 0.9, {
    preferredTool: 'axe',
  }),
  [BlockId.BirchLog]: makeBlock(BlockId.BirchLog, 'Birch Log', 'Wood', 'birch_log_side', 0xd8d3c5, 'wood', 1.05, {
    tiles: { top: 'birch_log_top', bottom: 'birch_log_top', side: 'birch_log_side' },
    preferredTool: 'axe',
  }),
  [BlockId.BirchLeaves]: makeBlock(BlockId.BirchLeaves, 'Birch Leaves', 'Nature', 'birch_leaves', 0x6c9c46, 'leaves', 0.25, {
    transparent: true,
    renderPass: 'cutout',
  }),
  [BlockId.BirchPlanks]: makeBlock(BlockId.BirchPlanks, 'Birch Planks', 'Wood', 'birch_planks', 0xd0bf8e, 'wood', 0.9, {
    preferredTool: 'axe',
  }),
  [BlockId.SpruceLog]: makeBlock(BlockId.SpruceLog, 'Spruce Log', 'Wood', 'spruce_log_side', 0x45301c, 'wood', 1.15, {
    tiles: { top: 'spruce_log_top', bottom: 'spruce_log_top', side: 'spruce_log_side' },
    preferredTool: 'axe',
  }),
  [BlockId.SpruceLeaves]: makeBlock(BlockId.SpruceLeaves, 'Spruce Leaves', 'Nature', 'spruce_leaves', 0x355c35, 'leaves', 0.25, {
    transparent: true,
    renderPass: 'cutout',
  }),
  [BlockId.SprucePlanks]: makeBlock(BlockId.SprucePlanks, 'Spruce Planks', 'Wood', 'spruce_planks', 0x7a5938, 'wood', 0.9, {
    preferredTool: 'axe',
  }),
  [BlockId.JungleLog]: makeBlock(BlockId.JungleLog, 'Jungle Log', 'Wood', 'jungle_log_side', 0x665031, 'wood', 1.1, {
    tiles: { top: 'oak_log_top', bottom: 'oak_log_top', side: 'jungle_log_side' },
    preferredTool: 'axe',
  }),
  [BlockId.JunglePlanks]: makeBlock(BlockId.JunglePlanks, 'Jungle Planks', 'Wood', 'jungle_planks', 0xb37f59, 'wood', 0.9, {
    preferredTool: 'axe',
  }),
  [BlockId.AcaciaLog]: makeBlock(BlockId.AcaciaLog, 'Acacia Log', 'Wood', 'acacia_log_side', 0x6d655b, 'wood', 1.1, {
    tiles: { top: 'acacia_log_top', bottom: 'acacia_log_top', side: 'acacia_log_side' },
    preferredTool: 'axe',
  }),
  [BlockId.AcaciaPlanks]: makeBlock(BlockId.AcaciaPlanks, 'Acacia Planks', 'Wood', 'acacia_planks', 0xb86234, 'wood', 0.9, {
    preferredTool: 'axe',
  }),
  [BlockId.DarkOakLog]: makeBlock(BlockId.DarkOakLog, 'Dark Oak Log', 'Wood', 'dark_oak_log_side', 0x3b2a19, 'wood', 1.15, {
    tiles: { top: 'spruce_log_top', bottom: 'spruce_log_top', side: 'dark_oak_log_side' },
    preferredTool: 'axe',
  }),
  [BlockId.DarkOakPlanks]: makeBlock(BlockId.DarkOakPlanks, 'Dark Oak Planks', 'Wood', 'dark_oak_planks', 0x472f19, 'wood', 0.9, {
    preferredTool: 'axe',
  }),
  [BlockId.CherryLog]: makeBlock(BlockId.CherryLog, 'Cherry Log', 'Wood', 'cherry_log_side', 0x3b282c, 'wood', 1.05, {
    tiles: { top: 'cherry_log_top', bottom: 'cherry_log_top', side: 'cherry_log_side' },
    preferredTool: 'axe',
  }),
  [BlockId.CherryLeaves]: makeBlock(BlockId.CherryLeaves, 'Cherry Leaves', 'Nature', 'cherry_leaves', 0xf2a7c0, 'leaves', 0.25, {
    transparent: true,
    renderPass: 'cutout',
  }),
  [BlockId.CherryPlanks]: makeBlock(BlockId.CherryPlanks, 'Cherry Planks', 'Wood', 'cherry_planks', 0xe6a5ad, 'wood', 0.9, {
    preferredTool: 'axe',
  }),
  [BlockId.Bookshelf]: makeBlock(BlockId.Bookshelf, 'Bookshelf', 'Wood', 'bookshelf', 0xa07443, 'wood', 1.0, {
    tiles: { top: 'oak_planks', bottom: 'oak_planks', side: 'bookshelf' },
    preferredTool: 'axe',
  }),

  // Stone Bricks & Masonry
  [BlockId.StoneBricks]: makeBlock(BlockId.StoneBricks, 'Stone Bricks', 'Stone', 'stone_bricks', 0x808385, 'stone', 1.8, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.MossyStoneBricks]: makeBlock(BlockId.MossyStoneBricks, 'Mossy Stone Bricks', 'Stone', 'mossy_stone_bricks', 0x677c58, 'stone', 1.8, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.CrackedStoneBricks]: makeBlock(BlockId.CrackedStoneBricks, 'Cracked Stone Bricks', 'Stone', 'cracked_stone_bricks', 0x76797b, 'stone', 1.6, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.SmoothStone]: makeBlock(BlockId.SmoothStone, 'Smooth Stone', 'Stone', 'smooth_stone', 0xa1a4a6, 'stone', 1.8, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.PolishedGranite]: makeBlock(BlockId.PolishedGranite, 'Polished Granite', 'Stone', 'polished_granite', 0xa8745f, 'stone', 1.8, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.PolishedDiorite]: makeBlock(BlockId.PolishedDiorite, 'Polished Diorite', 'Stone', 'polished_diorite', 0xd6d5d3, 'stone', 1.8, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.PolishedAndesite]: makeBlock(BlockId.PolishedAndesite, 'Polished Andesite', 'Stone', 'polished_andesite', 0x919496, 'stone', 1.8, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.DeepslateBricks]: makeBlock(BlockId.DeepslateBricks, 'Deepslate Bricks', 'Stone', 'deepslate_bricks', 0x45464b, 'stone', 2.4, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.MudBricks]: makeBlock(BlockId.MudBricks, 'Mud Bricks', 'Stone', 'mud_bricks', 0x8f6f55, 'stone', 1.5, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.Brick]: makeBlock(BlockId.Brick, 'Terracotta Brick', 'Stone', 'brick', 0x9b5342, 'stone', 1.7, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.NetherBricks]: makeBlock(BlockId.NetherBricks, 'Nether Bricks', 'Nether', 'nether_bricks', 0x3f2027, 'stone', 2.0, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.Prismarine]: makeBlock(BlockId.Prismarine, 'Prismarine', 'Stone', 'prismarine', 0x5c9b8e, 'stone', 1.6, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.PrismarineBricks]: makeBlock(BlockId.PrismarineBricks, 'Prismarine Bricks', 'Stone', 'prismarine_bricks', 0x62ab9f, 'stone', 1.6, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.SeaLantern]: makeBlock(BlockId.SeaLantern, 'Sea Lantern', 'Light', 'sea_lantern', 0xbde8e5, 'glass', 0.45, {
    emissive: true,
    lightLevel: 15,
  }),
  [BlockId.QuartzBlock]: makeBlock(BlockId.QuartzBlock, 'Quartz Block', 'Stone', 'quartz_block', 0xebe6dd, 'stone', 1.2, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.QuartzPillar]: makeBlock(BlockId.QuartzPillar, 'Quartz Pillar', 'Stone', 'quartz_pillar_side', 0xe6e0d6, 'stone', 1.2, {
    tiles: { top: 'quartz_block', bottom: 'quartz_block', side: 'quartz_pillar_side' },
    preferredTool: 'pickaxe',
  }),
  [BlockId.EndStone]: makeBlock(BlockId.EndStone, 'End Stone', 'Nether', 'end_stone', 0xdcdfa8, 'stone', 2.2, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.EndStoneBricks]: makeBlock(BlockId.EndStoneBricks, 'End Stone Bricks', 'Nether', 'end_stone_bricks', 0xd7daa0, 'stone', 2.2, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.PurpurBlock]: makeBlock(BlockId.PurpurBlock, 'Purpur Block', 'Nether', 'purpur_block', 0xa677a6, 'stone', 1.6, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.PurpurPillar]: makeBlock(BlockId.PurpurPillar, 'Purpur Pillar', 'Nether', 'purpur_pillar_side', 0xaa7caa, 'stone', 1.6, {
    tiles: { top: 'purpur_block', bottom: 'purpur_block', side: 'purpur_pillar_side' },
    preferredTool: 'pickaxe',
  }),

  // Ores & Mineral Blocks
  [BlockId.CoalOre]: makeBlock(BlockId.CoalOre, 'Coal Ore', 'Ores', 'coal_ore', 0x3b3d40, 'stone', 2.2, {
    drop: ItemId.Coal,
    preferredTool: 'pickaxe',
  }),
  [BlockId.IronOre]: makeBlock(BlockId.IronOre, 'Iron Ore', 'Ores', 'iron_ore', 0xc29e7e, 'stone', 2.6, {
    drop: ItemId.IronIngot,
    preferredTool: 'pickaxe',
  }),
  [BlockId.CopperOre]: makeBlock(BlockId.CopperOre, 'Copper Ore', 'Ores', 'copper_ore', 0xc77d56, 'stone', 2.4, {
    drop: ItemId.CopperIngot,
    preferredTool: 'pickaxe',
  }),
  [BlockId.GoldOre]: makeBlock(BlockId.GoldOre, 'Gold Ore', 'Ores', 'gold_ore', 0xf1c23e, 'stone', 2.8, {
    drop: ItemId.GoldIngot,
    preferredTool: 'pickaxe',
  }),
  [BlockId.RedstoneOre]: makeBlock(BlockId.RedstoneOre, 'Redstone Ore', 'Ores', 'redstone_ore', 0xd62e2e, 'stone', 2.6, {
    drop: ItemId.RedstoneDust,
    dropCount: 4,
    preferredTool: 'pickaxe',
  }),
  [BlockId.LapisOre]: makeBlock(BlockId.LapisOre, 'Lapis Ore', 'Ores', 'lapis_ore', 0x2c56b8, 'stone', 2.6, {
    drop: ItemId.LapisLazuli,
    dropCount: 4,
    preferredTool: 'pickaxe',
  }),
  [BlockId.DiamondOre]: makeBlock(BlockId.DiamondOre, 'Diamond Ore', 'Ores', 'diamond_ore', 0x4cd7d9, 'stone', 3.4, {
    drop: ItemId.Diamond,
    preferredTool: 'pickaxe',
  }),
  [BlockId.EmeraldOre]: makeBlock(BlockId.EmeraldOre, 'Emerald Ore', 'Ores', 'emerald_ore', 0x2ec76d, 'stone', 3.1, {
    drop: ItemId.Emerald,
    preferredTool: 'pickaxe',
  }),
  [BlockId.AncientDebris]: makeBlock(BlockId.AncientDebris, 'Ancient Debris', 'Ores', 'ancient_debris', 0x6b4b3d, 'stone', 4.8, {
    drop: ItemId.NetheriteScrap,
    preferredTool: 'pickaxe',
  }),
  [BlockId.CoalBlock]: makeBlock(BlockId.CoalBlock, 'Block of Coal', 'Ores', 'coal_block', 0x1e1f21, 'stone', 2.4, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.IronBlock]: makeBlock(BlockId.IronBlock, 'Block of Iron', 'Ores', 'iron_block', 0xd9dce0, 'stone', 2.8, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.CopperBlock]: makeBlock(BlockId.CopperBlock, 'Block of Copper', 'Ores', 'copper_block', 0xc96e4b, 'stone', 2.5, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.GoldBlock]: makeBlock(BlockId.GoldBlock, 'Block of Gold', 'Ores', 'gold_block', 0xf5cc42, 'stone', 2.8, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.RedstoneBlock]: makeBlock(BlockId.RedstoneBlock, 'Block of Redstone', 'Ores', 'redstone_block', 0xc9221c, 'stone', 2.4, {
    preferredTool: 'pickaxe',
    emissive: true,
  }),
  [BlockId.LapisBlock]: makeBlock(BlockId.LapisBlock, 'Lapis Lazuli Block', 'Ores', 'lapis_block', 0x244c9e, 'stone', 2.4, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.DiamondBlock]: makeBlock(BlockId.DiamondBlock, 'Block of Diamond', 'Ores', 'diamond_block', 0x63ebed, 'stone', 3.4, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.EmeraldBlock]: makeBlock(BlockId.EmeraldBlock, 'Block of Emerald', 'Ores', 'emerald_block', 0x2cd46b, 'stone', 3.2, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.AmethystBlock]: makeBlock(BlockId.AmethystBlock, 'Amethyst Block', 'Ores', 'amethyst_block', 0x9b64c9, 'glass', 1.4, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.NetheriteBlock]: makeBlock(BlockId.NetheriteBlock, 'Block of Netherite', 'Ores', 'netherite_block', 0x423d42, 'stone', 5.2, {
    preferredTool: 'pickaxe',
  }),

  // Nether & Specialty
  [BlockId.Netherrack]: makeBlock(BlockId.Netherrack, 'Netherrack', 'Nether', 'netherrack', 0x733232, 'stone', 0.8, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.SoulSand]: makeBlock(BlockId.SoulSand, 'Soul Sand', 'Nether', 'soul_sand', 0x523e33, 'sand', 0.6, {
    preferredTool: 'shovel',
  }),
  [BlockId.Basalt]: makeBlock(BlockId.Basalt, 'Basalt', 'Nether', 'basalt_side', 0x525257, 'stone', 1.6, {
    tiles: { top: 'basalt_top', bottom: 'basalt_top', side: 'basalt_side' },
    preferredTool: 'pickaxe',
  }),
  [BlockId.Blackstone]: makeBlock(BlockId.Blackstone, 'Blackstone', 'Nether', 'blackstone', 0x2c2830, 'stone', 2.0, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.MagmaBlock]: makeBlock(BlockId.MagmaBlock, 'Magma Block', 'Nether', 'magma_block', 0xd65e1f, 'stone', 1.2, {
    preferredTool: 'pickaxe',
    emissive: true,
    lightLevel: 6,
  }),
  [BlockId.Shroomlight]: makeBlock(BlockId.Shroomlight, 'Shroomlight', 'Light', 'shroomlight', 0xf29f46, 'leaves', 0.6, {
    emissive: true,
    lightLevel: 15,
  }),
  [BlockId.WarpedPlanks]: makeBlock(BlockId.WarpedPlanks, 'Warped Planks', 'Wood', 'warped_planks', 0x2d7f7a, 'wood', 0.9, {
    preferredTool: 'axe',
  }),
  [BlockId.CrimsonPlanks]: makeBlock(BlockId.CrimsonPlanks, 'Crimson Planks', 'Wood', 'crimson_planks', 0x6b3248, 'wood', 0.9, {
    preferredTool: 'axe',
  }),
  [BlockId.Sponge]: makeBlock(BlockId.Sponge, 'Sponge', 'Decor', 'sponge', 0xc9c246, 'leaves', 0.55),
  [BlockId.HayBale]: makeBlock(BlockId.HayBale, 'Hay Bale', 'Nature', 'hay_bale_side', 0xc4a431, 'grass', 0.55, {
    tiles: { top: 'hay_bale_top', bottom: 'hay_bale_top', side: 'hay_bale_side' },
  }),
  [BlockId.Pumpkin]: makeBlock(BlockId.Pumpkin, 'Pumpkin', 'Nature', 'pumpkin_side', 0xd67e20, 'wood', 0.9, {
    tiles: { top: 'pumpkin_top', bottom: 'pumpkin_top', side: 'pumpkin_side' },
    preferredTool: 'axe',
  }),
  [BlockId.CarvedPumpkin]: makeBlock(BlockId.CarvedPumpkin, 'Carved Pumpkin', 'Decor', 'pumpkin_side', 0xd67e20, 'wood', 0.9, {
    tiles: { top: 'pumpkin_top', bottom: 'pumpkin_top', side: 'pumpkin_side', front: 'carved_pumpkin_front' },
    preferredTool: 'axe',
  }),
  [BlockId.JackOLantern]: makeBlock(BlockId.JackOLantern, "Jack o'Lantern", 'Light', 'pumpkin_side', 0xf2a32c, 'wood', 0.9, {
    tiles: { top: 'pumpkin_top', bottom: 'pumpkin_top', side: 'pumpkin_side', front: 'jack_o_lantern_front' },
    emissive: true,
    lightLevel: 15,
  }),
  [BlockId.Melon]: makeBlock(BlockId.Melon, 'Melon', 'Nature', 'melon_side', 0x72a336, 'wood', 0.8, {
    tiles: { top: 'melon_top', bottom: 'melon_top', side: 'melon_side' },
    drop: ItemId.MelonSlice,
    dropCount: 4,
  }),
  [BlockId.Cactus]: makeBlock(BlockId.Cactus, 'Cactus', 'Nature', 'cactus_side', 0x4c8c33, 'leaves', 0.45, {
    tiles: { top: 'cactus_top', bottom: 'cactus_top', side: 'cactus_side' },
  }),
  [BlockId.TNT]: makeBlock(BlockId.TNT, 'TNT', 'Decor', 'tnt_side', 0xd43b2a, 'grass', 0.4, {
    tiles: { top: 'tnt_top', bottom: 'tnt_bottom', side: 'tnt_side' },
  }),
  [BlockId.SlimeBlock]: makeBlock(BlockId.SlimeBlock, 'Slime Block', 'Decor', 'slime_block', 0x71cc66, 'grass', 0.35, {
    transparent: true,
    renderPass: 'water',
  }),
  [BlockId.HoneyBlock]: makeBlock(BlockId.HoneyBlock, 'Honey Block', 'Decor', 'honey_block', 0xebaa34, 'grass', 0.35, {
    transparent: true,
    renderPass: 'water',
  }),
  [BlockId.BoneBlock]: makeBlock(BlockId.BoneBlock, 'Bone Block', 'Stone', 'bone_block_side', 0xe5dfd0, 'stone', 1.4, {
    tiles: { top: 'bone_block_top', bottom: 'bone_block_top', side: 'bone_block_side' },
    preferredTool: 'pickaxe',
  }),

  // Glass
  [BlockId.Glass]: makeBlock(BlockId.Glass, 'Glass', 'Light', 'glass', 0xbce6f5, 'glass', 0.35, {
    transparent: true,
    renderPass: 'water',
  }),
  [BlockId.TintedGlass]: makeBlock(BlockId.TintedGlass, 'Tinted Glass', 'Light', 'tinted_glass', 0x3b2c44, 'glass', 0.4, {
    transparent: true,
    renderPass: 'water',
  }),

  // All 16 Wool Colors
  [BlockId.WhiteWool]: makeBlock(BlockId.WhiteWool, 'White Wool', 'Wool', 'wool_white', 0xeaeaea, 'leaves', 0.55),
  [BlockId.LightGrayWool]: makeBlock(BlockId.LightGrayWool, 'Light Gray Wool', 'Wool', 'wool_light_gray', 0x9b9d9c, 'leaves', 0.55),
  [BlockId.GrayWool]: makeBlock(BlockId.GrayWool, 'Gray Wool', 'Wool', 'wool_gray', 0x4b5154, 'leaves', 0.55),
  [BlockId.BlackWool]: makeBlock(BlockId.BlackWool, 'Black Wool', 'Wool', 'wool_black', 0x222326, 'leaves', 0.55),
  [BlockId.BrownWool]: makeBlock(BlockId.BrownWool, 'Brown Wool', 'Wool', 'wool_brown', 0x72492a, 'leaves', 0.55),
  [BlockId.RedWool]: makeBlock(BlockId.RedWool, 'Red Wool', 'Wool', 'wool_red', 0xb32c24, 'leaves', 0.55),
  [BlockId.OrangeWool]: makeBlock(BlockId.OrangeWool, 'Orange Wool', 'Wool', 'wool_orange', 0xf07822, 'leaves', 0.55),
  [BlockId.YellowWool]: makeBlock(BlockId.YellowWool, 'Yellow Wool', 'Wool', 'wool_yellow', 0xf5c92a, 'leaves', 0.55),
  [BlockId.LimeWool]: makeBlock(BlockId.LimeWool, 'Lime Wool', 'Wool', 'wool_lime', 0x70bd2a, 'leaves', 0.55),
  [BlockId.GreenWool]: makeBlock(BlockId.GreenWool, 'Green Wool', 'Wool', 'wool_green', 0x527222, 'leaves', 0.55),
  [BlockId.CyanWool]: makeBlock(BlockId.CyanWool, 'Cyan Wool', 'Wool', 'wool_cyan', 0x218c94, 'leaves', 0.55),
  [BlockId.LightBlueWool]: makeBlock(BlockId.LightBlueWool, 'Light Blue Wool', 'Wool', 'wool_light_blue', 0x49add9, 'leaves', 0.55),
  [BlockId.BlueWool]: makeBlock(BlockId.BlueWool, 'Blue Wool', 'Wool', 'wool_blue', 0x3540a8, 'leaves', 0.55),
  [BlockId.PurpleWool]: makeBlock(BlockId.PurpleWool, 'Purple Wool', 'Wool', 'wool_purple', 0x7c34ac, 'leaves', 0.55),
  [BlockId.MagentaWool]: makeBlock(BlockId.MagentaWool, 'Magenta Wool', 'Wool', 'wool_magenta', 0xbd44b3, 'leaves', 0.55),
  [BlockId.PinkWool]: makeBlock(BlockId.PinkWool, 'Pink Wool', 'Wool', 'wool_pink', 0xee8dab, 'leaves', 0.55),

  // Terracotta & Concrete
  [BlockId.Terracotta]: makeBlock(BlockId.Terracotta, 'Terracotta', 'Stone', 'terracotta', 0x995d45, 'stone', 1.5, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.WhiteConcrete]: makeBlock(BlockId.WhiteConcrete, 'White Concrete', 'Wool', 'concrete_white', 0xd6d9da, 'stone', 1.6, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.RedConcrete]: makeBlock(BlockId.RedConcrete, 'Red Concrete', 'Wool', 'concrete_red', 0x8e2121, 'stone', 1.6, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.OrangeConcrete]: makeBlock(BlockId.OrangeConcrete, 'Orange Concrete', 'Wool', 'concrete_orange', 0xe06101, 'stone', 1.6, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.YellowConcrete]: makeBlock(BlockId.YellowConcrete, 'Yellow Concrete', 'Wool', 'concrete_yellow', 0xf1af15, 'stone', 1.6, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.LimeConcrete]: makeBlock(BlockId.LimeConcrete, 'Lime Concrete', 'Wool', 'concrete_lime', 0x5ea918, 'stone', 1.6, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.BlueConcrete]: makeBlock(BlockId.BlueConcrete, 'Blue Concrete', 'Wool', 'concrete_blue', 0x2d2f8f, 'stone', 1.6, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.PurpleConcrete]: makeBlock(BlockId.PurpleConcrete, 'Purple Concrete', 'Wool', 'concrete_purple', 0x64209c, 'stone', 1.6, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.BlackConcrete]: makeBlock(BlockId.BlackConcrete, 'Black Concrete', 'Wool', 'concrete_black', 0x0b0d12, 'stone', 1.6, {
    preferredTool: 'pickaxe',
  }),

  // Functional & Lighting
  [BlockId.CraftingTable]: makeBlock(BlockId.CraftingTable, 'Crafting Table', 'Decor', 'crafting_side', 0x9d703f, 'wood', 1.1, {
    tiles: { top: 'crafting_top', bottom: 'oak_planks', side: 'crafting_side' },
    preferredTool: 'axe',
  }),
  [BlockId.Furnace]: makeBlock(BlockId.Furnace, 'Furnace', 'Decor', 'furnace_side', 0x706c68, 'stone', 2.0, {
    tiles: { top: 'furnace_side', bottom: 'furnace_side', side: 'furnace_side', front: 'furnace_front' },
    preferredTool: 'pickaxe',
    emissive: true,
  }),
  [BlockId.BlastFurnace]: makeBlock(BlockId.BlastFurnace, 'Blast Furnace', 'Decor', 'blast_furnace_side', 0x555659, 'stone', 2.2, {
    tiles: { top: 'smooth_stone', bottom: 'smooth_stone', side: 'blast_furnace_side', front: 'blast_furnace_front' },
    preferredTool: 'pickaxe',
  }),
  [BlockId.Smoker]: makeBlock(BlockId.Smoker, 'Smoker', 'Decor', 'smoker_side', 0x6b563c, 'stone', 2.1, {
    tiles: { top: 'furnace_side', bottom: 'furnace_side', side: 'smoker_side', front: 'smoker_front' },
    preferredTool: 'pickaxe',
  }),
  [BlockId.Chest]: makeBlock(BlockId.Chest, 'Chest', 'Decor', 'chest_side', 0xa67432, 'wood', 1.2, {
    tiles: { top: 'chest_top', bottom: 'oak_planks', side: 'chest_side', front: 'chest_front' },
    preferredTool: 'axe',
  }),
  [BlockId.EnderChest]: makeBlock(BlockId.EnderChest, 'Ender Chest', 'Decor', 'ender_chest_side', 0x1d3833, 'stone', 3.4, {
    tiles: { top: 'obsidian', bottom: 'obsidian', side: 'ender_chest_side', front: 'ender_chest_front' },
    preferredTool: 'pickaxe',
    emissive: true,
    lightLevel: 7,
  }),
  [BlockId.Barrel]: makeBlock(BlockId.Barrel, 'Barrel', 'Decor', 'barrel_side', 0x87623a, 'wood', 1.1, {
    tiles: { top: 'barrel_top', bottom: 'barrel_top', side: 'barrel_side' },
    preferredTool: 'axe',
  }),
  [BlockId.EnchantingTable]: makeBlock(BlockId.EnchantingTable, 'Enchanting Table', 'Decor', 'enchanting_side', 0x3b223f, 'stone', 2.8, {
    tiles: { top: 'enchanting_top', bottom: 'obsidian', side: 'enchanting_side' },
    preferredTool: 'pickaxe',
    emissive: true,
  }),
  [BlockId.Anvil]: makeBlock(BlockId.Anvil, 'Anvil', 'Decor', 'anvil_top', 0x424447, 'stone', 3.2, {
    preferredTool: 'pickaxe',
  }),
  [BlockId.Jukebox]: makeBlock(BlockId.Jukebox, 'Jukebox', 'Decor', 'jukebox_side', 0x6b452c, 'wood', 1.2, {
    tiles: { top: 'jukebox_top', bottom: 'oak_planks', side: 'jukebox_side' },
    preferredTool: 'axe',
  }),
  [BlockId.NoteBlock]: makeBlock(BlockId.NoteBlock, 'Note Block', 'Decor', 'note_block', 0x7a4e32, 'wood', 0.9, {
    preferredTool: 'axe',
  }),
  [BlockId.Beacon]: makeBlock(BlockId.Beacon, 'Beacon', 'Light', 'beacon', 0x79e2e0, 'glass', 1.8, {
    emissive: true,
    lightLevel: 15,
  }),
  [BlockId.RedstoneLamp]: makeBlock(BlockId.RedstoneLamp, 'Redstone Lamp', 'Light', 'redstone_lamp', 0xe5a44b, 'glass', 0.5, {
    emissive: true,
    lightLevel: 15,
  }),
  [BlockId.Glowstone]: makeBlock(BlockId.Glowstone, 'Glowstone', 'Light', 'glowstone', 0xf7cf6f, 'glass', 0.45, {
    emissive: true,
    lightLevel: 15,
  }),
  [BlockId.Lantern]: makeBlock(BlockId.Lantern, 'Lantern', 'Light', 'lantern', 0xf7b952, 'stone', 0.8, {
    solid: false,
    transparent: true,
    renderPass: 'torch',
    emissive: true,
    lightLevel: 15,
  }),
  [BlockId.SoulLantern]: makeBlock(BlockId.SoulLantern, 'Soul Lantern', 'Light', 'soul_lantern', 0x56d8e0, 'stone', 0.8, {
    solid: false,
    transparent: true,
    renderPass: 'torch',
    emissive: true,
    lightLevel: 12,
  }),
  [BlockId.Torch]: makeBlock(BlockId.Torch, 'Torch', 'Light', 'torch', 0xffb340, 'wood', 0.08, {
    solid: false,
    transparent: true,
    renderPass: 'torch',
    emissive: true,
    lightLevel: 14,
  }),

  // Flora
  [BlockId.TallGrass]: makeBlock(BlockId.TallGrass, 'Meadow Grass', 'Nature', 'tall_grass', 0x5c9c3a, 'grass', 0.08, {
    solid: false,
    transparent: true,
    renderPass: 'cross',
    drop: null,
  }),
  [BlockId.Poppy]: makeBlock(BlockId.Poppy, 'Red Poppy', 'Nature', 'poppy', 0xd93830, 'grass', 0.08, {
    solid: false,
    transparent: true,
    renderPass: 'cross',
  }),
  [BlockId.Dandelion]: makeBlock(BlockId.Dandelion, 'Dandelion', 'Nature', 'dandelion', 0xf4ce2e, 'grass', 0.08, {
    solid: false,
    transparent: true,
    renderPass: 'cross',
  }),
  [BlockId.BlueOrchid]: makeBlock(BlockId.BlueOrchid, 'Blue Orchid', 'Nature', 'blue_orchid', 0x3eb0e6, 'grass', 0.08, {
    solid: false,
    transparent: true,
    renderPass: 'cross',
  }),
  [BlockId.Cornflower]: makeBlock(BlockId.Cornflower, 'Cornflower', 'Nature', 'cornflower', 0x4568d6, 'grass', 0.08, {
    solid: false,
    transparent: true,
    renderPass: 'cross',
  }),
  [BlockId.BrownMushroom]: makeBlock(BlockId.BrownMushroom, 'Brown Mushroom', 'Nature', 'brown_mushroom', 0x997352, 'grass', 0.08, {
    solid: false,
    transparent: true,
    renderPass: 'cross',
  }),
  [BlockId.RedMushroom]: makeBlock(BlockId.RedMushroom, 'Red Mushroom', 'Nature', 'red_mushroom', 0xc9312e, 'grass', 0.08, {
    solid: false,
    transparent: true,
    renderPass: 'cross',
  }),
  [BlockId.DeadBush]: makeBlock(BlockId.DeadBush, 'Dead Bush', 'Nature', 'dead_bush', 0x856035, 'grass', 0.08, {
    solid: false,
    transparent: true,
    renderPass: 'cross',
    drop: ItemId.Stick,
  }),
  [BlockId.SugarCane]: makeBlock(BlockId.SugarCane, 'Sugar Cane', 'Nature', 'sugar_cane', 0x88bf5b, 'grass', 0.08, {
    solid: false,
    transparent: true,
    renderPass: 'cross',
  }),
};

function makeItem(
  id: ItemId,
  name: string,
  category: ItemCategory,
  color: string,
  shape: ItemDef['shape'],
  opts?: Partial<ItemDef>
): ItemDef {
  return {
    id,
    name,
    category,
    color,
    shape,
    stackMax: opts?.stackMax ?? 64,
    toolType: opts?.toolType,
    toolTier: opts?.toolTier,
    miningSpeed: opts?.miningSpeed,
    damage: opts?.damage,
    heal: opts?.heal,
    food: opts?.food,
    accent: opts?.accent,
  };
}

export const ITEM_DEFS: Record<ItemId, ItemDef> = {
  // Materials
  [ItemId.Stick]: makeItem(ItemId.Stick, 'Stick', 'Materials', '#8f693e', 'stick'),
  [ItemId.Coal]: makeItem(ItemId.Coal, 'Coal', 'Materials', '#2b2d30', 'coal'),
  [ItemId.Charcoal]: makeItem(ItemId.Charcoal, 'Charcoal', 'Materials', '#473e38', 'coal'),
  [ItemId.Flint]: makeItem(ItemId.Flint, 'Flint', 'Materials', '#3a3d40', 'gem'),
  [ItemId.Feather]: makeItem(ItemId.Feather, 'Feather', 'Materials', '#f2efe9', 'feather'),
  [ItemId.Leather]: makeItem(ItemId.Leather, 'Leather', 'Materials', '#a66238', 'leather'),
  [ItemId.StringItem]: makeItem(ItemId.StringItem, 'String', 'Materials', '#e0ded8', 'string'),
  [ItemId.Bone]: makeItem(ItemId.Bone, 'Bone', 'Materials', '#e8e2d2', 'bone'),
  [ItemId.BoneMeal]: makeItem(ItemId.BoneMeal, 'Bone Meal', 'Materials', '#f2eee4', 'dust'),
  [ItemId.Gunpowder]: makeItem(ItemId.Gunpowder, 'Gunpowder', 'Materials', '#6b6d70', 'dust'),
  [ItemId.BlazeRod]: makeItem(ItemId.BlazeRod, 'Blaze Rod', 'Materials', '#f5b832', 'stick', { accent: '#ffec8a' }),
  [ItemId.EnderPearl]: makeItem(ItemId.EnderPearl, 'Ender Pearl', 'Materials', '#227a6c', 'ball', { stackMax: 16, accent: '#62e0c4' }),
  [ItemId.EyeOfEnder]: makeItem(ItemId.EyeOfEnder, 'Eye of Ender', 'Materials', '#27826c', 'eye', { accent: '#c0ff5e' }),
  [ItemId.Slimeball]: makeItem(ItemId.Slimeball, 'Slimeball', 'Materials', '#6ed459', 'ball', { accent: '#b7f5a6' }),
  [ItemId.ClayBall]: makeItem(ItemId.ClayBall, 'Clay Ball', 'Materials', '#9ea7b8', 'ball'),
  [ItemId.BrickItem]: makeItem(ItemId.BrickItem, 'Brick', 'Materials', '#a14c3b', 'brick'),
  [ItemId.NetherQuartz]: makeItem(ItemId.NetherQuartz, 'Nether Quartz', 'Materials', '#ece7de', 'gem'),
  [ItemId.GlowstoneDust]: makeItem(ItemId.GlowstoneDust, 'Glowstone Dust', 'Materials', '#f7cb52', 'dust'),
  [ItemId.RedstoneDust]: makeItem(ItemId.RedstoneDust, 'Redstone Dust', 'Materials', '#d9281e', 'dust'),
  [ItemId.LapisLazuli]: makeItem(ItemId.LapisLazuli, 'Lapis Lazuli', 'Materials', '#2f5ed1', 'gem'),
  [ItemId.RawIron]: makeItem(ItemId.RawIron, 'Raw Iron', 'Materials', '#c7a487', 'ball'),
  [ItemId.RawGold]: makeItem(ItemId.RawGold, 'Raw Gold', 'Materials', '#ebbd36', 'ball'),
  [ItemId.RawCopper]: makeItem(ItemId.RawCopper, 'Raw Copper', 'Materials', '#cf774c', 'ball'),
  [ItemId.IronIngot]: makeItem(ItemId.IronIngot, 'Iron Ingot', 'Materials', '#d4d8dc', 'ingot'),
  [ItemId.CopperIngot]: makeItem(ItemId.CopperIngot, 'Copper Ingot', 'Materials', '#cc704b', 'ingot'),
  [ItemId.GoldIngot]: makeItem(ItemId.GoldIngot, 'Gold Ingot', 'Materials', '#f2c138', 'ingot'),
  [ItemId.NetheriteScrap]: makeItem(ItemId.NetheriteScrap, 'Netherite Scrap', 'Materials', '#6e4e40', 'brick'),
  [ItemId.NetheriteIngot]: makeItem(ItemId.NetheriteIngot, 'Netherite Ingot', 'Materials', '#474247', 'ingot'),
  [ItemId.Diamond]: makeItem(ItemId.Diamond, 'Diamond', 'Materials', '#58e3e6', 'gem'),
  [ItemId.Emerald]: makeItem(ItemId.Emerald, 'Emerald', 'Materials', '#2dd472', 'gem'),
  [ItemId.AmethystShard]: makeItem(ItemId.AmethystShard, 'Amethyst Shard', 'Materials', '#b675e8', 'gem'),
  [ItemId.IronNugget]: makeItem(ItemId.IronNugget, 'Iron Nugget', 'Materials', '#cfd4d9', 'nugget'),
  [ItemId.GoldNugget]: makeItem(ItemId.GoldNugget, 'Gold Nugget', 'Materials', '#f2c944', 'nugget'),
  [ItemId.Wheat]: makeItem(ItemId.Wheat, 'Wheat', 'Materials', '#d4b44a', 'wheat'),
  [ItemId.Paper]: makeItem(ItemId.Paper, 'Paper', 'Materials', '#f0ece1', 'paper'),
  [ItemId.Book]: makeItem(ItemId.Book, 'Book', 'Materials', '#7d4b2a', 'book', { accent: '#f2ead8' }),

  // Utility
  [ItemId.Bucket]: makeItem(ItemId.Bucket, 'Bucket', 'Utility', '#b8bdc2', 'bucket', { stackMax: 16 }),
  [ItemId.WaterBucket]: makeItem(ItemId.WaterBucket, 'Water Bucket', 'Utility', '#b8bdc2', 'bucket', { stackMax: 1, accent: '#3c96e0' }),
  [ItemId.LavaBucket]: makeItem(ItemId.LavaBucket, 'Lava Bucket', 'Utility', '#b8bdc2', 'bucket', { stackMax: 1, accent: '#f26a1b' }),
  [ItemId.Compass]: makeItem(ItemId.Compass, 'Compass', 'Utility', '#a3a8ad', 'compass', { accent: '#e33b3b' }),
  [ItemId.Clock]: makeItem(ItemId.Clock, 'Clock', 'Utility', '#e8c23a', 'clock', { accent: '#4285d6' }),

  // Tools
  [ItemId.WoodPickaxe]: makeItem(ItemId.WoodPickaxe, 'Wood Pickaxe', 'Tools', '#b5884f', 'pickaxe', { stackMax: 1, toolType: 'pickaxe', toolTier: 1, miningSpeed: 2.2, damage: 2 }),
  [ItemId.StonePickaxe]: makeItem(ItemId.StonePickaxe, 'Stone Pickaxe', 'Tools', '#8f9396', 'pickaxe', { stackMax: 1, toolType: 'pickaxe', toolTier: 2, miningSpeed: 3.8, damage: 3 }),
  [ItemId.IronPickaxe]: makeItem(ItemId.IronPickaxe, 'Iron Pickaxe', 'Tools', '#dce0e3', 'pickaxe', { stackMax: 1, toolType: 'pickaxe', toolTier: 3, miningSpeed: 5.5, damage: 4 }),
  [ItemId.GoldPickaxe]: makeItem(ItemId.GoldPickaxe, 'Gold Pickaxe', 'Tools', '#f5cb42', 'pickaxe', { stackMax: 1, toolType: 'pickaxe', toolTier: 2, miningSpeed: 7.5, damage: 2 }),
  [ItemId.DiamondPickaxe]: makeItem(ItemId.DiamondPickaxe, 'Diamond Pickaxe', 'Tools', '#5de5e8', 'pickaxe', { stackMax: 1, toolType: 'pickaxe', toolTier: 4, miningSpeed: 8.5, damage: 5 }),
  [ItemId.NetheritePickaxe]: makeItem(ItemId.NetheritePickaxe, 'Netherite Pickaxe', 'Tools', '#4d464d', 'pickaxe', { stackMax: 1, toolType: 'pickaxe', toolTier: 5, miningSpeed: 10.5, damage: 6 }),

  [ItemId.WoodAxe]: makeItem(ItemId.WoodAxe, 'Wood Axe', 'Tools', '#b5884f', 'axe', { stackMax: 1, toolType: 'axe', toolTier: 1, miningSpeed: 2.0, damage: 4 }),
  [ItemId.StoneAxe]: makeItem(ItemId.StoneAxe, 'Stone Axe', 'Tools', '#8f9396', 'axe', { stackMax: 1, toolType: 'axe', toolTier: 2, miningSpeed: 3.4, damage: 5 }),
  [ItemId.IronAxe]: makeItem(ItemId.IronAxe, 'Iron Axe', 'Tools', '#dce0e3', 'axe', { stackMax: 1, toolType: 'axe', toolTier: 3, miningSpeed: 5.0, damage: 6 }),
  [ItemId.DiamondAxe]: makeItem(ItemId.DiamondAxe, 'Diamond Axe', 'Tools', '#5de5e8', 'axe', { stackMax: 1, toolType: 'axe', toolTier: 4, miningSpeed: 7.5, damage: 7 }),
  [ItemId.NetheriteAxe]: makeItem(ItemId.NetheriteAxe, 'Netherite Axe', 'Tools', '#4d464d', 'axe', { stackMax: 1, toolType: 'axe', toolTier: 5, miningSpeed: 9.0, damage: 8 }),

  [ItemId.WoodShovel]: makeItem(ItemId.WoodShovel, 'Wood Shovel', 'Tools', '#b5884f', 'shovel', { stackMax: 1, toolType: 'shovel', toolTier: 1, miningSpeed: 2.0, damage: 2 }),
  [ItemId.StoneShovel]: makeItem(ItemId.StoneShovel, 'Stone Shovel', 'Tools', '#8f9396', 'shovel', { stackMax: 1, toolType: 'shovel', toolTier: 2, miningSpeed: 3.6, damage: 2 }),
  [ItemId.IronShovel]: makeItem(ItemId.IronShovel, 'Iron Shovel', 'Tools', '#dce0e3', 'shovel', { stackMax: 1, toolType: 'shovel', toolTier: 3, miningSpeed: 5.2, damage: 3 }),
  [ItemId.DiamondShovel]: makeItem(ItemId.DiamondShovel, 'Diamond Shovel', 'Tools', '#5de5e8', 'shovel', { stackMax: 1, toolType: 'shovel', toolTier: 4, miningSpeed: 8.0, damage: 4 }),
  [ItemId.NetheriteShovel]: makeItem(ItemId.NetheriteShovel, 'Netherite Shovel', 'Tools', '#4d464d', 'shovel', { stackMax: 1, toolType: 'shovel', toolTier: 5, miningSpeed: 9.5, damage: 5 }),

  [ItemId.Shears]: makeItem(ItemId.Shears, 'Shears', 'Tools', '#cbd0d4', 'shears', { stackMax: 1 }),
  [ItemId.FlintAndSteel]: makeItem(ItemId.FlintAndSteel, 'Flint and Steel', 'Tools', '#b5bbc2', 'flintsteel', { stackMax: 1, accent: '#3d3f42' }),
  [ItemId.FishingRod]: makeItem(ItemId.FishingRod, 'Fishing Rod', 'Tools', '#946a3c', 'rod', { stackMax: 1, accent: '#e3e0d8' }),

  // Weapons
  [ItemId.WoodSword]: makeItem(ItemId.WoodSword, 'Wood Sword', 'Weapons', '#b5884f', 'sword', { stackMax: 1, toolType: 'sword', toolTier: 1, miningSpeed: 1.5, damage: 5 }),
  [ItemId.StoneSword]: makeItem(ItemId.StoneSword, 'Stone Sword', 'Weapons', '#95989b', 'sword', { stackMax: 1, toolType: 'sword', toolTier: 2, miningSpeed: 1.5, damage: 7 }),
  [ItemId.IronSword]: makeItem(ItemId.IronSword, 'Iron Sword', 'Weapons', '#dce0e3', 'sword', { stackMax: 1, toolType: 'sword', toolTier: 3, miningSpeed: 1.5, damage: 8 }),
  [ItemId.GoldSword]: makeItem(ItemId.GoldSword, 'Gold Sword', 'Weapons', '#f5cb42', 'sword', { stackMax: 1, toolType: 'sword', toolTier: 2, miningSpeed: 1.5, damage: 6 }),
  [ItemId.DiamondSword]: makeItem(ItemId.DiamondSword, 'Diamond Sword', 'Weapons', '#5de5e8', 'sword', { stackMax: 1, toolType: 'sword', toolTier: 4, miningSpeed: 1.5, damage: 10 }),
  [ItemId.NetheriteSword]: makeItem(ItemId.NetheriteSword, 'Netherite Sword', 'Weapons', '#4d464d', 'sword', { stackMax: 1, toolType: 'sword', toolTier: 5, miningSpeed: 1.5, damage: 12 }),
  [ItemId.Bow]: makeItem(ItemId.Bow, 'Bow', 'Weapons', '#966b3c', 'bow', { stackMax: 1, damage: 7 }),
  [ItemId.Arrow]: makeItem(ItemId.Arrow, 'Arrow', 'Weapons', '#966b3c', 'arrow', { accent: '#dce0e3' }),
  [ItemId.Shield]: makeItem(ItemId.Shield, 'Shield', 'Weapons', '#a87d4c', 'shield', { stackMax: 1, accent: '#b8bdc2' }),

  // Food
  [ItemId.Apple]: makeItem(ItemId.Apple, 'Red Apple', 'Food', '#d93838', 'apple', { stackMax: 16, heal: 4, food: 5 }),
  [ItemId.GoldenApple]: makeItem(ItemId.GoldenApple, 'Golden Apple', 'Food', '#f5cc38', 'apple', { stackMax: 16, heal: 12, food: 10 }),
  [ItemId.Bread]: makeItem(ItemId.Bread, 'Warm Loaf', 'Food', '#c98a3f', 'bread', { stackMax: 16, heal: 6, food: 8 }),
  [ItemId.Carrot]: makeItem(ItemId.Carrot, 'Carrot', 'Food', '#ed7c26', 'carrot', { stackMax: 64, heal: 3, food: 4 }),
  [ItemId.GoldenCarrot]: makeItem(ItemId.GoldenCarrot, 'Golden Carrot', 'Food', '#f5c638', 'carrot', { stackMax: 64, heal: 8, food: 10 }),
  [ItemId.Potato]: makeItem(ItemId.Potato, 'Potato', 'Food', '#c99c5b', 'ball', { stackMax: 64, heal: 1, food: 2 }),
  [ItemId.BakedPotato]: makeItem(ItemId.BakedPotato, 'Baked Potato', 'Food', '#bd803c', 'ball', { stackMax: 64, heal: 5, food: 6, accent: '#f0cf84' }),
  [ItemId.Steak]: makeItem(ItemId.Steak, 'Cooked Steak', 'Food', '#7a3f28', 'meat', { stackMax: 64, heal: 8, food: 10 }),
  [ItemId.CookedPorkchop]: makeItem(ItemId.CookedPorkchop, 'Cooked Porkchop', 'Food', '#c48356', 'meat', { stackMax: 64, heal: 8, food: 10 }),
  [ItemId.CookedChicken]: makeItem(ItemId.CookedChicken, 'Cooked Chicken', 'Food', '#d1985e', 'meat', { stackMax: 64, heal: 6, food: 8 }),
  [ItemId.MelonSlice]: makeItem(ItemId.MelonSlice, 'Melon Slice', 'Food', '#e04242', 'berries', { stackMax: 64, heal: 2, food: 3 }),
  [ItemId.Cookie]: makeItem(ItemId.Cookie, 'Cookie', 'Food', '#c78b44', 'cookie', { stackMax: 64, heal: 2, food: 3 }),
  [ItemId.PumpkinPie]: makeItem(ItemId.PumpkinPie, 'Pumpkin Pie', 'Food', '#cf7a27', 'pie', { stackMax: 64, heal: 7, food: 9 }),
  [ItemId.HoneyBottle]: makeItem(ItemId.HoneyBottle, 'Honey Bottle', 'Food', '#f2ad2c', 'bottle', { stackMax: 16, heal: 6, food: 8 }),
  [ItemId.MushroomStew]: makeItem(ItemId.MushroomStew, 'Mushroom Stew', 'Food', '#b87f5a', 'bowl', { stackMax: 1, heal: 6, food: 8 }),
  [ItemId.SweetBerries]: makeItem(ItemId.SweetBerries, 'Sweet Berries', 'Food', '#b82538', 'berries', { stackMax: 64, heal: 2, food: 3 }),

  // Armor
  [ItemId.IronHelmet]: makeItem(ItemId.IronHelmet, 'Iron Helmet', 'Armor', '#dce0e3', 'helmet', { stackMax: 1 }),
  [ItemId.IronChestplate]: makeItem(ItemId.IronChestplate, 'Iron Chestplate', 'Armor', '#dce0e3', 'chestplate', { stackMax: 1 }),
  [ItemId.IronLeggings]: makeItem(ItemId.IronLeggings, 'Iron Leggings', 'Armor', '#dce0e3', 'leggings', { stackMax: 1 }),
  [ItemId.IronBoots]: makeItem(ItemId.IronBoots, 'Iron Boots', 'Armor', '#dce0e3', 'boots', { stackMax: 1 }),
  [ItemId.DiamondHelmet]: makeItem(ItemId.DiamondHelmet, 'Diamond Helmet', 'Armor', '#5de5e8', 'helmet', { stackMax: 1 }),
  [ItemId.DiamondChestplate]: makeItem(ItemId.DiamondChestplate, 'Diamond Chestplate', 'Armor', '#5de5e8', 'chestplate', { stackMax: 1 }),
  [ItemId.DiamondLeggings]: makeItem(ItemId.DiamondLeggings, 'Diamond Leggings', 'Armor', '#5de5e8', 'leggings', { stackMax: 1 }),
  [ItemId.DiamondBoots]: makeItem(ItemId.DiamondBoots, 'Diamond Boots', 'Armor', '#5de5e8', 'boots', { stackMax: 1 }),
};

export const RECIPES: Recipe[] = [
  // Basics
  { id: 'oak_planks', name: 'Oak Planks', output: { id: BlockId.OakPlanks, count: 4 }, ingredients: [{ id: BlockId.OakLog, count: 1 }], category: 'Basics' },
  { id: 'birch_planks', name: 'Birch Planks', output: { id: BlockId.BirchPlanks, count: 4 }, ingredients: [{ id: BlockId.BirchLog, count: 1 }], category: 'Basics' },
  { id: 'spruce_planks', name: 'Spruce Planks', output: { id: BlockId.SprucePlanks, count: 4 }, ingredients: [{ id: BlockId.SpruceLog, count: 1 }], category: 'Basics' },
  { id: 'cherry_planks', name: 'Cherry Planks', output: { id: BlockId.CherryPlanks, count: 4 }, ingredients: [{ id: BlockId.CherryLog, count: 1 }], category: 'Basics' },
  { id: 'sticks', name: 'Sticks', output: { id: ItemId.Stick, count: 4 }, ingredients: [{ id: BlockId.OakPlanks, count: 2 }], category: 'Basics' },
  { id: 'crafting_table', name: 'Crafting Table', output: { id: BlockId.CraftingTable, count: 1 }, ingredients: [{ id: BlockId.OakPlanks, count: 4 }], category: 'Basics' },
  { id: 'torches', name: 'Torches', output: { id: BlockId.Torch, count: 4 }, ingredients: [{ id: ItemId.Coal, count: 1 }, { id: ItemId.Stick, count: 1 }], category: 'Basics' },
  { id: 'chest', name: 'Chest', output: { id: BlockId.Chest, count: 1 }, ingredients: [{ id: BlockId.OakPlanks, count: 8 }], category: 'Basics' },
  { id: 'barrel', name: 'Barrel', output: { id: BlockId.Barrel, count: 1 }, ingredients: [{ id: BlockId.OakPlanks, count: 6 }, { id: ItemId.Stick, count: 2 }], category: 'Basics' },
  { id: 'lantern', name: 'Lantern', output: { id: BlockId.Lantern, count: 1 }, ingredients: [{ id: BlockId.Torch, count: 1 }, { id: ItemId.IronIngot, count: 1 }], category: 'Basics' },

  // Tools & Weapons
  { id: 'wood_pickaxe', name: 'Wood Pickaxe', output: { id: ItemId.WoodPickaxe, count: 1 }, ingredients: [{ id: BlockId.OakPlanks, count: 3 }, { id: ItemId.Stick, count: 2 }], category: 'Tools' },
  { id: 'stone_pickaxe', name: 'Stone Pickaxe', output: { id: ItemId.StonePickaxe, count: 1 }, ingredients: [{ id: BlockId.Cobblestone, count: 3 }, { id: ItemId.Stick, count: 2 }], category: 'Tools' },
  { id: 'iron_pickaxe', name: 'Iron Pickaxe', output: { id: ItemId.IronPickaxe, count: 1 }, ingredients: [{ id: ItemId.IronIngot, count: 3 }, { id: ItemId.Stick, count: 2 }], category: 'Tools' },
  { id: 'diamond_pickaxe', name: 'Diamond Pickaxe', output: { id: ItemId.DiamondPickaxe, count: 1 }, ingredients: [{ id: ItemId.Diamond, count: 3 }, { id: ItemId.Stick, count: 2 }], category: 'Tools' },
  { id: 'netherite_pickaxe', name: 'Netherite Pickaxe', output: { id: ItemId.NetheritePickaxe, count: 1 }, ingredients: [{ id: ItemId.DiamondPickaxe, count: 1 }, { id: ItemId.NetheriteIngot, count: 1 }], category: 'Tools' },
  { id: 'wood_sword', name: 'Wood Sword', output: { id: ItemId.WoodSword, count: 1 }, ingredients: [{ id: BlockId.OakPlanks, count: 2 }, { id: ItemId.Stick, count: 1 }], category: 'Tools' },
  { id: 'stone_sword', name: 'Stone Sword', output: { id: ItemId.StoneSword, count: 1 }, ingredients: [{ id: BlockId.Cobblestone, count: 2 }, { id: ItemId.Stick, count: 1 }], category: 'Tools' },
  { id: 'iron_sword', name: 'Iron Sword', output: { id: ItemId.IronSword, count: 1 }, ingredients: [{ id: ItemId.IronIngot, count: 2 }, { id: ItemId.Stick, count: 1 }], category: 'Tools' },
  { id: 'diamond_sword', name: 'Diamond Sword', output: { id: ItemId.DiamondSword, count: 1 }, ingredients: [{ id: ItemId.Diamond, count: 2 }, { id: ItemId.Stick, count: 1 }], category: 'Tools' },
  { id: 'iron_axe', name: 'Iron Axe', output: { id: ItemId.IronAxe, count: 1 }, ingredients: [{ id: ItemId.IronIngot, count: 3 }, { id: ItemId.Stick, count: 2 }], category: 'Tools' },
  { id: 'iron_shovel', name: 'Iron Shovel', output: { id: ItemId.IronShovel, count: 1 }, ingredients: [{ id: ItemId.IronIngot, count: 1 }, { id: ItemId.Stick, count: 2 }], category: 'Tools' },
  { id: 'shield', name: 'Shield', output: { id: ItemId.Shield, count: 1 }, ingredients: [{ id: BlockId.OakPlanks, count: 6 }, { id: ItemId.IronIngot, count: 1 }], category: 'Tools' },
  { id: 'compass', name: 'Compass', output: { id: ItemId.Compass, count: 1 }, ingredients: [{ id: ItemId.IronIngot, count: 4 }, { id: ItemId.RedstoneDust, count: 1 }], category: 'Tools' },

  // Building
  { id: 'furnace', name: 'Furnace', output: { id: BlockId.Furnace, count: 1 }, ingredients: [{ id: BlockId.Cobblestone, count: 8 }], category: 'Building' },
  { id: 'stone_bricks', name: 'Stone Bricks', output: { id: BlockId.StoneBricks, count: 4 }, ingredients: [{ id: BlockId.Cobblestone, count: 4 }], category: 'Building' },
  { id: 'glass', name: 'Glass Pane', output: { id: BlockId.Glass, count: 2 }, ingredients: [{ id: BlockId.Sand, count: 2 }], category: 'Building' },
  { id: 'sandstone', name: 'Sandstone', output: { id: BlockId.Sandstone, count: 2 }, ingredients: [{ id: BlockId.Sand, count: 4 }], category: 'Building' },
  { id: 'brick', name: 'Terracotta Brick', output: { id: BlockId.Brick, count: 4 }, ingredients: [{ id: BlockId.Dirt, count: 2 }, { id: BlockId.Cobblestone, count: 2 }], category: 'Building' },
  { id: 'iron_block', name: 'Block of Iron', output: { id: BlockId.IronBlock, count: 1 }, ingredients: [{ id: ItemId.IronIngot, count: 9 }], category: 'Building' },
  { id: 'gold_block', name: 'Block of Gold', output: { id: BlockId.GoldBlock, count: 1 }, ingredients: [{ id: ItemId.GoldIngot, count: 9 }], category: 'Building' },
  { id: 'diamond_block', name: 'Block of Diamond', output: { id: BlockId.DiamondBlock, count: 1 }, ingredients: [{ id: ItemId.Diamond, count: 9 }], category: 'Building' },
  { id: 'glowstone', name: 'Glowstone', output: { id: BlockId.Glowstone, count: 2 }, ingredients: [{ id: BlockId.Glass, count: 1 }, { id: BlockId.Torch, count: 2 }], category: 'Building' },
  { id: 'sea_lantern', name: 'Sea Lantern', output: { id: BlockId.SeaLantern, count: 2 }, ingredients: [{ id: BlockId.Glass, count: 2 }, { id: BlockId.Glowstone, count: 1 }], category: 'Building' },

  // Decor
  { id: 'bookshelf', name: 'Bookshelf', output: { id: BlockId.Bookshelf, count: 1 }, ingredients: [{ id: BlockId.OakPlanks, count: 4 }, { id: ItemId.Stick, count: 2 }], category: 'Decor' },
  { id: 'jack_o_lantern', name: "Jack o'Lantern", output: { id: BlockId.JackOLantern, count: 1 }, ingredients: [{ id: BlockId.Pumpkin, count: 1 }, { id: BlockId.Torch, count: 1 }], category: 'Decor' },
  { id: 'tnt', name: 'TNT', output: { id: BlockId.TNT, count: 1 }, ingredients: [{ id: BlockId.Sand, count: 4 }, { id: ItemId.Gunpowder, count: 2 }], category: 'Decor' },
  { id: 'enchanting_table', name: 'Enchanting Table', output: { id: BlockId.EnchantingTable, count: 1 }, ingredients: [{ id: BlockId.Obsidian, count: 4 }, { id: ItemId.Diamond, count: 2 }], category: 'Decor' },
  { id: 'jukebox', name: 'Jukebox', output: { id: BlockId.Jukebox, count: 1 }, ingredients: [{ id: BlockId.OakPlanks, count: 8 }, { id: ItemId.Diamond, count: 1 }], category: 'Decor' },

  // Food
  { id: 'bread', name: 'Warm Loaf', output: { id: ItemId.Bread, count: 2 }, ingredients: [{ id: BlockId.OakLeaves, count: 3 }], category: 'Food' },
  { id: 'golden_apple', name: 'Golden Apple', output: { id: ItemId.GoldenApple, count: 1 }, ingredients: [{ id: ItemId.Apple, count: 1 }, { id: ItemId.GoldIngot, count: 4 }], category: 'Food' },
  { id: 'cookie', name: 'Cookies', output: { id: ItemId.Cookie, count: 8 }, ingredients: [{ id: ItemId.Wheat, count: 2 }], category: 'Food' },
];

export function isBlockId(id: AnyItemId): id is BlockId {
  return id >= 0 && id < 300;
}

export function isItemId(id: AnyItemId): id is ItemId {
  return id >= 300;
}

export function getItemName(id: AnyItemId): string {
  if (isBlockId(id)) return BLOCK_DEFS[id]?.name ?? 'Block';
  return ITEM_DEFS[id]?.name ?? 'Item';
}

export function getMaxStack(id: AnyItemId): number {
  if (isItemId(id)) return ITEM_DEFS[id]?.stackMax ?? 64;
  return 64;
}

export function getCreativePalette(): BlockDef[] {
  return Object.values(BLOCK_DEFS).filter((def) => def.creativeVisible);
}

export function getCreativeItems(): ItemDef[] {
  return Object.values(ITEM_DEFS);
}
