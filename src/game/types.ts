export enum BlockId {
  Air = 0,
  Grass = 1,
  Dirt = 2,
  Stone = 3,
  Cobblestone = 4,
  Bedrock = 5,
  Sand = 6,
  Sandstone = 7,
  Gravel = 8,
  Water = 9,
  OakLog = 10,
  OakLeaves = 11,
  OakPlanks = 12,
  BirchLog = 13,
  BirchLeaves = 14,
  Glass = 15,
  CoalOre = 16,
  IronOre = 17,
  GoldOre = 18,
  DiamondOre = 19,
  EmeraldOre = 20,
  Brick = 21,
  CraftingTable = 22,
  Furnace = 23,
  Glowstone = 24,
  Snow = 25,
  SnowGrass = 26,
  TallGrass = 27,
  Poppy = 28,
  Dandelion = 29,
  Torch = 30,
  Bookshelf = 31,
  MossyCobble = 32,

  // Expanded Terrain & Natural Stone
  CoarseDirt = 33,
  Podzol = 34,
  Mycelium = 35,
  Granite = 36,
  Diorite = 37,
  Andesite = 38,
  Deepslate = 39,
  Tuff = 40,
  Calcite = 41,
  RedSand = 42,
  RedSandstone = 43,
  Clay = 44,
  Ice = 45,
  PackedIce = 46,
  Lava = 47,
  Obsidian = 48,
  CryingObsidian = 49,

  // Wood Variants
  BirchPlanks = 50,
  SpruceLog = 51,
  SpruceLeaves = 52,
  SprucePlanks = 53,
  JungleLog = 54,
  JunglePlanks = 55,
  AcaciaLog = 56,
  AcaciaPlanks = 57,
  DarkOakLog = 58,
  DarkOakPlanks = 59,
  CherryLog = 60,
  CherryLeaves = 61,
  CherryPlanks = 62,

  // Masonry & Architecture
  StoneBricks = 63,
  MossyStoneBricks = 64,
  CrackedStoneBricks = 65,
  SmoothStone = 66,
  PolishedGranite = 67,
  PolishedDiorite = 68,
  PolishedAndesite = 69,
  DeepslateBricks = 70,
  MudBricks = 71,
  NetherBricks = 72,
  Prismarine = 73,
  PrismarineBricks = 74,
  SeaLantern = 75,
  QuartzBlock = 76,
  QuartzPillar = 77,
  EndStone = 78,
  EndStoneBricks = 79,
  PurpurBlock = 80,
  PurpurPillar = 81,

  // Ores & Mineral Blocks
  CopperOre = 82,
  RedstoneOre = 83,
  LapisOre = 84,
  CoalBlock = 85,
  IronBlock = 86,
  GoldBlock = 87,
  CopperBlock = 88,
  RedstoneBlock = 89,
  LapisBlock = 90,
  DiamondBlock = 91,
  EmeraldBlock = 92,
  AmethystBlock = 93,
  NetheriteBlock = 94,
  AncientDebris = 95,

  // Nether, End & Iconic Specialty
  Netherrack = 96,
  SoulSand = 97,
  Basalt = 98,
  Blackstone = 99,
  MagmaBlock = 100,
  Shroomlight = 101,
  WarpedPlanks = 102,
  CrimsonPlanks = 103,
  Sponge = 104,
  HayBale = 105,
  Pumpkin = 106,
  CarvedPumpkin = 107,
  JackOLantern = 108,
  Melon = 109,
  Cactus = 110,
  TNT = 111,
  SlimeBlock = 112,
  HoneyBlock = 113,
  BoneBlock = 114,
  TintedGlass = 115,

  // All 16 Wool Colors
  WhiteWool = 116,
  LightGrayWool = 117,
  GrayWool = 118,
  BlackWool = 119,
  BrownWool = 120,
  RedWool = 121,
  OrangeWool = 122,
  YellowWool = 123,
  LimeWool = 124,
  GreenWool = 125,
  CyanWool = 126,
  LightBlueWool = 127,
  BlueWool = 128,
  PurpleWool = 129,
  MagentaWool = 130,
  PinkWool = 131,

  // Concrete & Terracotta
  Terracotta = 132,
  WhiteConcrete = 133,
  RedConcrete = 134,
  OrangeConcrete = 135,
  YellowConcrete = 136,
  LimeConcrete = 137,
  BlueConcrete = 138,
  PurpleConcrete = 139,
  BlackConcrete = 140,

  // Functional, Redstone & Decor
  Chest = 141,
  EnderChest = 142,
  Barrel = 143,
  EnchantingTable = 144,
  Anvil = 145,
  Jukebox = 146,
  NoteBlock = 147,
  Beacon = 148,
  RedstoneLamp = 149,
  BlastFurnace = 150,
  Smoker = 151,
  Lantern = 152,
  SoulLantern = 153,

  // Flora
  BlueOrchid = 154,
  Cornflower = 155,
  BrownMushroom = 156,
  RedMushroom = 157,
  DeadBush = 158,
  SugarCane = 159,
}

export enum ItemId {
  // Non-block items start at 300 (cleanly separated from Uint8Array block IDs 0..255)
  Stick = 300,
  Coal = 301,
  IronIngot = 302,
  GoldIngot = 303,
  Diamond = 304,
  Emerald = 305,
  WoodPickaxe = 310,
  StonePickaxe = 311,
  IronPickaxe = 312,
  DiamondPickaxe = 313,
  GoldPickaxe = 314,
  NetheritePickaxe = 315,
  WoodSword = 320,
  StoneSword = 321,
  IronSword = 322,
  GoldSword = 323,
  DiamondSword = 324,
  NetheriteSword = 325,
  Apple = 330,
  Bread = 331,

  // Axes & Shovels & Utility Tools
  WoodAxe = 332,
  StoneAxe = 333,
  IronAxe = 334,
  DiamondAxe = 335,
  NetheriteAxe = 336,
  WoodShovel = 337,
  StoneShovel = 338,
  IronShovel = 339,
  DiamondShovel = 340,
  NetheriteShovel = 341,
  Bow = 342,
  Arrow = 343,
  Shield = 344,
  Shears = 345,
  FlintAndSteel = 346,
  FishingRod = 347,

  // Ores, Gems, Crafting Materials
  Charcoal = 350,
  CopperIngot = 351,
  NetheriteScrap = 352,
  NetheriteIngot = 353,
  RedstoneDust = 354,
  LapisLazuli = 355,
  NetherQuartz = 356,
  GlowstoneDust = 357,
  AmethystShard = 358,
  RawIron = 359,
  RawGold = 360,
  RawCopper = 361,
  IronNugget = 362,
  GoldNugget = 363,
  Flint = 364,
  Feather = 365,
  Leather = 366,
  StringItem = 367,
  Bone = 368,
  BoneMeal = 369,
  Gunpowder = 370,
  BlazeRod = 371,
  EnderPearl = 372,
  EyeOfEnder = 373,
  Slimeball = 374,
  ClayBall = 375,
  BrickItem = 376,
  Wheat = 377,
  Paper = 378,
  Book = 379,
  Bucket = 380,
  WaterBucket = 381,
  LavaBucket = 382,
  Compass = 383,
  Clock = 384,

  // Foods
  GoldenApple = 390,
  Carrot = 391,
  GoldenCarrot = 392,
  Potato = 393,
  BakedPotato = 394,
  Steak = 395,
  CookedPorkchop = 396,
  CookedChicken = 397,
  MelonSlice = 398,
  Cookie = 399,
  PumpkinPie = 400,
  HoneyBottle = 401,
  MushroomStew = 402,
  SweetBerries = 403,

  // Armor Sets
  IronHelmet = 410,
  IronChestplate = 411,
  IronLeggings = 412,
  IronBoots = 413,
  DiamondHelmet = 414,
  DiamondChestplate = 415,
  DiamondLeggings = 416,
  DiamondBoots = 417,
}

export type AnyItemId = BlockId | ItemId;

export type TileName = string;

export type SoundMaterial =
  | 'grass'
  | 'dirt'
  | 'stone'
  | 'wood'
  | 'sand'
  | 'glass'
  | 'leaves'
  | 'water'
  | 'snow';

export type BlockCategory =
  | 'Terrain'
  | 'Wood'
  | 'Stone'
  | 'Ores'
  | 'Wool'
  | 'Nether'
  | 'Decor'
  | 'Light'
  | 'Nature';

export interface BlockDef {
  id: BlockId;
  name: string;
  category: BlockCategory;
  hardness: number; // seconds to break by hand
  solid: boolean;
  transparent: boolean;
  renderPass: 'opaque' | 'water' | 'cutout' | 'cross' | 'torch';
  tiles: {
    top: TileName;
    bottom: TileName;
    side: TileName;
    front?: TileName;
  };
  sound: SoundMaterial;
  particleColor: number;
  drop: AnyItemId | null;
  dropCount?: number;
  preferredTool?: 'pickaxe' | 'axe' | 'shovel';
  minToolTier?: number;
  emissive?: boolean;
  lightLevel?: number;
  placeable?: boolean;
  creativeVisible?: boolean;
}

export type ItemCategory = 'Materials' | 'Tools' | 'Weapons' | 'Food' | 'Armor' | 'Utility';

export interface ItemDef {
  id: ItemId;
  name: string;
  category: ItemCategory;
  stackMax: number;
  toolType?: 'pickaxe' | 'axe' | 'shovel' | 'sword';
  toolTier?: number;
  miningSpeed?: number;
  damage?: number;
  heal?: number;
  food?: number;
  color: string;
  shape?: 'pickaxe' | 'axe' | 'shovel' | 'sword' | 'stick' | 'ingot' | 'gem' | 'dust' | 'ball' | 'apple' | 'bread' | 'carrot' | 'meat' | 'cookie' | 'pie' | 'bottle' | 'bowl' | 'berries' | 'bucket' | 'book' | 'paper' | 'bow' | 'arrow' | 'shield' | 'shears' | 'flintsteel' | 'rod' | 'compass' | 'clock' | 'helmet' | 'chestplate' | 'leggings' | 'boots' | 'bone' | 'feather' | 'leather' | 'string' | 'wheat' | 'eye' | 'coal' | 'nugget' | 'brick';
  accent?: string;
}

export interface InventorySlot {
  id: AnyItemId;
  count: number;
}

export interface Recipe {
  id: string;
  name: string;
  output: { id: AnyItemId; count: number };
  ingredients: Array<{ id: AnyItemId; count: number }>;
  category: 'Basics' | 'Tools' | 'Building' | 'Food' | 'Decor';
}

export type WeatherType = 'clear' | 'rain' | 'storm' | 'snow';

export type GameMode = 'survival' | 'creative';
export type GamePhase = 'title' | 'playing' | 'paused' | 'inventory' | 'gameover';

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  health: number;
  maxHealth: number;
  hunger: number;
  maxHunger: number;
  hotbar: Array<InventorySlot | null>;
  bag: Array<InventorySlot | null>;
  selectedSlot: number;
  coords: { x: number; y: number; z: number };
  facing: string;
  timeOfDay: number; // 0..1 (0.25 noon, 0.75 midnight)
  dayNumber: number;
  weather: WeatherType;
  weatherLabel: string;
  flying: boolean;
  underwater: boolean;
  pointerLocked: boolean;
  muted: boolean;
  breakingProgress: number; // 0..1
  targetBlockName: string | null;
  blocksMined: number;
  blocksPlaced: number;
  mobsDefeated: number;
  seed: number;
  hurtFlash: number; // 0..1
  itemToast: string | null;
  itemToastSeq: number;
  thirdPerson: boolean;
}

export interface SavedWorldData {
  version: number;
  seed: number;
  mode: GameMode;
  timeOfDay: number;
  dayNumber: number;
  weather?: WeatherType;
  health: number;
  hunger: number;
  playerPos: [number, number, number];
  yaw: number;
  pitch: number;
  hotbar: Array<InventorySlot | null>;
  bag: Array<InventorySlot | null>;
  selectedSlot: number;
  mods: Array<[string, number]>;
  stats: {
    blocksMined: number;
    blocksPlaced: number;
    mobsDefeated: number;
  };
}
