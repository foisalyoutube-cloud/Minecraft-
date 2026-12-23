import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AnyItemId,
  BlockId,
  GameMode,
  GamePhase,
  HudSnapshot,
  InventorySlot,
  ItemId,
  Recipe,
  SavedWorldData,
  WeatherType,
} from './types';
import { BLOCK_DEFS, ITEM_DEFS, getItemName, getMaxStack, isBlockId, isItemId } from './blocks';
import { AtlasResources, createAtlasResources } from './textures';
import { SEA_LEVEL, WORLD_HEIGHT, VoxelWorld } from './world';
import { SoundEngine } from './audio';
import { ParticlePool } from './particles';
import { MobManager } from './mobs';
import { WeatherSystem } from './weather';

const SAVE_KEY = 'blockcraft_save_v1';
const PLAYER_RADIUS = 0.3;
const PLAYER_HEIGHT = 1.78;
const EYE_HEIGHT = 1.58;
const GRAVITY = 26.5;
const JUMP_VEL = 9.0;
const DAY_DURATION = 420; // 7 minutes per full day/night cycle

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _colorC = new THREE.Color();
const _dummy = new THREE.Object3D();

interface DroppedItem {
  id: AnyItemId;
  count: number;
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class GameEngine {
  private container: HTMLElement;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private atlas: AtlasResources;
  private world: VoxelWorld;
  private sound: SoundEngine;
  private particles: ParticlePool;
  private mobs: MobManager;
  private weather: WeatherSystem;
  private isSoftwareGl: boolean;

  // Lighting & atmosphere
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fillLight: THREE.DirectionalLight;
  private fog: THREE.Fog;
  private sunMesh: THREE.Mesh;
  private moonMesh: THREE.Mesh;
  private starsPoints: THREE.Points;
  private cloudsMesh: THREE.InstancedMesh;
  private torchLights: THREE.PointLight[] = [];

  // Selection highlight & crack overlay
  private highlightMesh: THREE.LineSegments;
  private crackMesh: THREE.Mesh;
  private crackMat: THREE.MeshBasicMaterial;

  // First-person hand + 3rd-person player avatar
  private handGroup: THREE.Group;
  private handItemMesh: THREE.Mesh;
  private playerAvatar: THREE.Group;
  private avatarLegs: THREE.Mesh[] = [];
  private avatarArms: THREE.Mesh[] = [];
  private thirdPerson = false;

  // Dropped items
  private drops: DroppedItem[] = [];

  // Game loop & lifecycle
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private hudTimer = 0;
  private saveTimer = 0;
  private worldStreamTimer = 0;

  // Game state
  private phase: GamePhase = 'title';
  private mode: GameMode = 'survival';
  private seed: number;
  private timeOfDay = 0.22; // warm sunlit morning!
  private dayNumber = 1;
  private health = 20;
  private maxHealth = 20;
  private hunger = 20;
  private maxHunger = 20;
  private hungerTimer = 0;
  private hurtFlash = 0;
  private shakeAmp = 0;
  private hitstopTimer = 0;
  private itemToast: string | null = null;
  private itemToastTimer = 0;
  private itemToastSeq = 0;
  private blocksMined = 0;
  private blocksPlaced = 0;
  private mobsDefeated = 0;

  // Inventory
  private hotbar: Array<InventorySlot | null> = new Array(9).fill(null);
  private bag: Array<InventorySlot | null> = new Array(18).fill(null);
  private selectedSlot = 0;

  // Player physics
  private playerPos = new THREE.Vector3(0.5, 24, 0.5);
  private playerVel = new THREE.Vector3();
  private yaw = -2.27;
  private pitch = -0.06;
  private onGround = false;
  private inWater = false;
  private wasInWater = false;
  private underwater = false;
  private flying = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private lastSpaceTap = 0;
  private fallStartY = 0;
  private wasGrounded = true;
  private walkBob = 0;
  private stepAccum = 0;

  // Mining & combat
  private heldKeys = new Set<string>();
  private mouseLeftDown = false;
  private mouseRightDown = false;
  private placeCooldown = 0;
  private mineTarget: { x: number; y: number; z: number } | null = null;
  private mineProgress = 0;
  private mineSoundTimer = 0;
  private swingTimer = 0;
  private lastTargetInfo: { x: number; y: number; z: number; nx: number; ny: number; nz: number; block: BlockId } | null = null;
  private titleOrbitAngle = 0.7;

  // Pointer & fallback drag look
  private pointerLocked = false;
  private isDraggingLook = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private dragMoved = 0;
  private attackCooldown = 0;

  // Radar minimap
  private minimapCanvas: HTMLCanvasElement | null = null;
  private minimapCtx: CanvasRenderingContext2D | null = null;
  private minimapRadius = 26;
  private minimapTimer = 0;
  private minimapOffscreen: HTMLCanvasElement | null = null;
  private minimapOffCtx: CanvasRenderingContext2D | null = null;
  private minimapImgData: ImageData | null = null;

  constructor(container: HTMLElement, onHudUpdate: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.isSoftwareGl = detectSoftwareGl();

    // Load saved world or create fresh seed
    const saved = this.readSavedWorld();
    this.seed = saved?.seed ?? Math.floor(Math.random() * 899999 + 100000);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // Scene & Camera
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x88c6f2);
    this.fog = new THREE.Fog(0xa6d4f5, 34, 78);
    this.scene.fog = this.fog;

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(72, aspect, 0.08, 220);
    this.scene.add(this.camera);

    // Studio RoomEnvironment PMREM so ores, glass, and metals catch crisp reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Lighting rig (warm sun key + cool hemisphere + gentle opposite fill)
    this.hemiLight = new THREE.HemisphereLight(0x9bd2ff, 0x62503b, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 110;
    const d = 32;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(0x88b4e6, 0.35);
    this.fillLight.position.set(-20, 12, -25);
    this.scene.add(this.fillLight);

    // Dynamic torch point light pool (4 nearest torches)
    for (let i = 0; i < 4; i++) {
      const pl = new THREE.PointLight(0xffa947, 0, 11, 2);
      this.scene.add(pl);
      this.torchLights.push(pl);
    }

    // Sky celestial bodies
    this.sunMesh = new THREE.Mesh(
      new THREE.BoxGeometry(7, 7, 7),
      new THREE.MeshBasicMaterial({ color: 0xfff4bd })
    );
    this.scene.add(this.sunMesh);

    this.moonMesh = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 5.5, 5.5),
      new THREE.MeshBasicMaterial({ color: 0xd8e6ff })
    );
    this.scene.add(this.moonMesh);

    this.starsPoints = this.createStars();
    this.scene.add(this.starsPoints);

    this.cloudsMesh = this.createClouds();
    this.scene.add(this.cloudsMesh);

    // Procedural textures, world, audio, particles, creatures
    this.atlas = createAtlasResources(this.renderer.capabilities.getMaxAnisotropy());
    this.world = new VoxelWorld(this.seed, this.atlas, !this.isSoftwareGl);
    if (saved) {
      this.world.loadMods(saved.mods);
    }
    this.world.buildInitialWorld();
    this.scene.add(this.world.getGroup());

    this.sound = new SoundEngine();
    this.particles = new ParticlePool(this.scene);
    this.mobs = new MobManager(this.scene);
    this.mobs.seedInitialCreatures(this.world);
    this.weather = new WeatherSystem(this.scene);
    if (saved?.weather) {
      this.weather.setWeather(saved.weather);
    }

    // Block target wireframe highlight
    const hlGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.012, 1.012, 1.012));
    this.highlightMesh = new THREE.LineSegments(
      hlGeo,
      new THREE.LineBasicMaterial({ color: 0x1a1714, transparent: true, opacity: 0.72 })
    );
    this.highlightMesh.visible = false;
    this.scene.add(this.highlightMesh);

    // Block cracking overlay cube
    this.crackMat = new THREE.MeshBasicMaterial({
      map: this.atlas.crackTextures[0],
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.crackMesh = new THREE.Mesh(new THREE.BoxGeometry(1.008, 1.008, 1.008), this.crackMat);
    this.crackMesh.visible = false;
    this.scene.add(this.crackMesh);

    // First-person hand rig attached to camera
    this.handGroup = new THREE.Group();
    this.handGroup.position.set(0.46, -0.38, -0.66);
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.44, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xd69f78, roughness: 0.85 })
    );
    arm.position.set(0.08, -0.05, 0.08);
    arm.rotation.set(0.35, -0.25, -0.2);
    this.handGroup.add(arm);

    this.handItemMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.28, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 })
    );
    this.handItemMesh.position.set(-0.02, 0.06, -0.04);
    this.handItemMesh.rotation.set(0.2, 0.65, 0);
    this.handGroup.add(this.handItemMesh);
    this.handGroup.visible = false;
    this.camera.add(this.handGroup);

    // Third-person composite voxel player avatar
    this.playerAvatar = this.createPlayerAvatar();
    this.playerAvatar.visible = false;
    this.scene.add(this.playerAvatar);

    // Restore saved player state or seed starter inventory
    if (saved) {
      this.mode = saved.mode;
      this.timeOfDay = saved.timeOfDay;
      this.dayNumber = saved.dayNumber;
      this.health = saved.health;
      this.hunger = saved.hunger;
      this.playerPos.set(saved.playerPos[0], saved.playerPos[1], saved.playerPos[2]);
      this.yaw = saved.yaw;
      this.pitch = saved.pitch;
      this.hotbar = saved.hotbar;
      this.bag = saved.bag;
      this.selectedSlot = saved.selectedSlot;
      this.blocksMined = saved.stats.blocksMined;
      this.blocksPlaced = saved.stats.blocksPlaced;
      this.mobsDefeated = saved.stats.mobsDefeated;
    } else {
      this.playerPos.copy(this.world.spawnPoint);
      this.initStarterInventory();
    }
    this.updateHeldMesh();

    // Warm up shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.pushHudSnapshot();
    this.lastTime = performance.now();
    this.tick();
  }

  private createStars(): THREE.Points {
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.85);
      const r = 135;
      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      positions[i * 3 + 1] = Math.cos(phi) * r + 15;
      positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xeaf2ff, size: 1.5, transparent: true, opacity: 0, fog: false });
    return new THREE.Points(geo, mat);
  }

  private createClouds(): THREE.InstancedMesh {
    const count = 28;
    const geo = new THREE.BoxGeometry(14, 2.2, 9);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1.0,
      metalness: 0.0,
      transparent: true,
      opacity: 0.84,
      fog: true,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      const cx = ((i * 37) % 180) - 90;
      const cz = ((i * 53) % 180) - 90;
      const sx = 0.8 + ((i * 19) % 10) * 0.14;
      const sz = 0.8 + ((i * 23) % 10) * 0.12;
      _dummy.position.set(cx, 54 + (i % 3) * 1.6, cz);
      _dummy.scale.set(sx, 1, sz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
  }

  private createPlayerAvatar(): THREE.Group {
    const g = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: 0xd9a17a, roughness: 0.85 });
    const shirt = new THREE.MeshStandardMaterial({ color: 0x3b8f9e, roughness: 0.82 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x3c4d75, roughness: 0.88 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x4b321d, roughness: 0.92 });

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), skin);
    head.position.set(0, 1.52, 0);
    head.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.48), hair);
    cap.position.set(0, 1.72, 0);
    g.add(head, cap);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.26), shirt);
    torso.position.set(0, 0.97, 0);
    torso.castShadow = true;
    g.add(torso);

    const legGeo = new THREE.BoxGeometry(0.2, 0.64, 0.22);
    const legL = new THREE.Mesh(legGeo, pants);
    legL.position.set(-0.12, 0.32, 0);
    const legR = new THREE.Mesh(legGeo, pants);
    legR.position.set(0.12, 0.32, 0);
    this.avatarLegs.push(legL, legR);
    g.add(legL, legR);

    const armGeo = new THREE.BoxGeometry(0.18, 0.6, 0.2);
    const armL = new THREE.Mesh(armGeo, shirt);
    armL.position.set(-0.34, 0.96, 0);
    const armR = new THREE.Mesh(armGeo, shirt);
    armR.position.set(0.34, 0.96, 0);
    this.avatarArms.push(armL, armR);
    g.add(armL, armR);

    return g;
  }

  private initStarterInventory() {
    this.hotbar = [
      { id: ItemId.WoodPickaxe, count: 1 },
      { id: BlockId.OakPlanks, count: 24 },
      { id: BlockId.Cobblestone, count: 24 },
      { id: BlockId.Torch, count: 12 },
      { id: BlockId.Glass, count: 12 },
      { id: BlockId.Grass, count: 16 },
      { id: BlockId.Brick, count: 16 },
      { id: BlockId.OakLog, count: 8 },
      { id: ItemId.Apple, count: 6 },
    ];
    this.bag = new Array(18).fill(null);
    this.bag[0] = { id: ItemId.WoodSword, count: 1 };
    this.bag[1] = { id: ItemId.Coal, count: 8 };
    this.bag[2] = { id: ItemId.Stick, count: 8 };
    this.bag[3] = { id: BlockId.Glowstone, count: 6 };
  }

  getItemIcon(id: AnyItemId): string {
    return this.atlas.getItemIcon(id);
  }

  // Public actions called from React UI
  startGame(mode?: GameMode) {
    this.sound.unlock();
    if (mode && mode !== this.mode) {
      this.mode = mode;
      if (mode === 'creative') {
        this.health = this.maxHealth;
        this.hunger = this.maxHunger;
      } else {
        this.flying = false;
      }
    }
    this.phase = 'playing';
    this.handGroup.visible = !this.thirdPerson;
    this.playerAvatar.visible = this.thirdPerson;
    this.requestLock();
    this.pushHudSnapshot();
  }

  resumeGame() {
    this.sound.unlock();
    this.phase = 'playing';
    this.requestLock();
    this.pushHudSnapshot();
  }

  pauseGame() {
    if (this.phase !== 'playing' && this.phase !== 'inventory') return;
    this.phase = 'paused';
    this.heldKeys.clear();
    this.mouseLeftDown = false;
    this.mouseRightDown = false;
    this.exitLock();
    this.saveWorldNow();
    this.pushHudSnapshot();
  }

  toggleInventory() {
    if (this.phase === 'playing') {
      this.phase = 'inventory';
      this.heldKeys.clear();
      this.mouseLeftDown = false;
      this.mouseRightDown = false;
      this.exitLock();
      this.pushHudSnapshot();
    } else if (this.phase === 'inventory') {
      this.phase = 'playing';
      this.requestLock();
      this.pushHudSnapshot();
    }
  }

  returnToTitle() {
    this.saveWorldNow();
    this.phase = 'title';
    this.handGroup.visible = false;
    this.playerAvatar.visible = false;
    this.highlightMesh.visible = false;
    this.crackMesh.visible = false;
    this.heldKeys.clear();
    this.exitLock();
    this.pushHudSnapshot();
  }

  setMode(mode: GameMode) {
    this.mode = mode;
    if (mode === 'survival') {
      this.flying = false;
    } else {
      this.health = this.maxHealth;
      this.hunger = this.maxHunger;
    }
    this.saveWorldNow();
    this.pushHudSnapshot();
  }

  setTimePreset(t: number) {
    this.timeOfDay = t;
    this.saveWorldNow();
    this.pushHudSnapshot();
  }

  setWeather(weather: WeatherType) {
    this.weather.setWeather(weather);
    const label = this.weather.getWeatherLabel(this.isPlayerInColdBiome());
    this.showToast(`Weather: ${label}`);
    this.saveWorldNow();
    this.pushHudSnapshot();
  }

  private isPlayerInColdBiome(): boolean {
    if (this.playerPos.y >= 32) return true;
    const h = this.world.getTerrainHeight(this.playerPos.x, this.playerPos.z);
    return h.biome === 'snow';
  }

  toggleMute() {
    this.sound.setMuted(!this.sound.muted);
    this.pushHudSnapshot();
  }

  toggleThirdPerson() {
    this.thirdPerson = !this.thirdPerson;
    this.handGroup.visible = this.phase === 'playing' && !this.thirdPerson;
    this.playerAvatar.visible = this.phase === 'playing' && this.thirdPerson;
    this.pushHudSnapshot();
  }

  selectSlot(index: number) {
    if (index < 0 || index >= 9) return;
    this.selectedSlot = index;
    const slot = this.hotbar[index];
    if (slot) {
      this.showToast(getItemName(slot.id));
    }
    this.updateHeldMesh();
    this.pushHudSnapshot();
  }

  swapBagToHotbar(bagIndex: number) {
    const temp = this.hotbar[this.selectedSlot];
    this.hotbar[this.selectedSlot] = this.bag[bagIndex];
    this.bag[bagIndex] = temp;
    this.updateHeldMesh();
    this.saveWorldNow();
    this.pushHudSnapshot();
  }

  equipCreativeBlock(blockId: BlockId) {
    this.hotbar[this.selectedSlot] = { id: blockId, count: 64 };
    this.showToast(getItemName(blockId));
    this.updateHeldMesh();
    this.sound.playPickup();
    this.pushHudSnapshot();
  }

  equipCreativeItem(itemId: ItemId) {
    this.hotbar[this.selectedSlot] = { id: itemId, count: getMaxStack(itemId) };
    this.showToast(getItemName(itemId));
    this.updateHeldMesh();
    this.sound.playPickup();
    this.pushHudSnapshot();
  }

  countItem(id: AnyItemId): number {
    let total = 0;
    for (const s of this.hotbar) if (s && s.id === id) total += s.count;
    for (const s of this.bag) if (s && s.id === id) total += s.count;
    return total;
  }

  craftRecipe(recipe: Recipe): boolean {
    if (this.mode !== 'creative') {
      for (const ing of recipe.ingredients) {
        if (this.countItem(ing.id) < ing.count) return false;
      }
      for (const ing of recipe.ingredients) {
        this.consumeItem(ing.id, ing.count);
      }
    }
    this.addItem(recipe.output.id, recipe.output.count);
    this.sound.playCraft();
    this.showToast(`Crafted ${recipe.output.count}× ${getItemName(recipe.output.id)}`);
    this.saveWorldNow();
    this.pushHudSnapshot();
    return true;
  }

  respawnPlayer() {
    this.playerPos.copy(this.world.spawnPoint);
    this.playerVel.set(0, 0, 0);
    this.health = this.maxHealth;
    this.hunger = this.maxHunger;
    this.hurtFlash = 0;
    this.phase = 'playing';
    this.handGroup.visible = !this.thirdPerson;
    this.playerAvatar.visible = this.thirdPerson;
    this.requestLock();
    this.saveWorldNow();
    this.pushHudSnapshot();
  }

  newWorld() {
    localStorage.removeItem(SAVE_KEY);
    this.seed = Math.floor(Math.random() * 899999 + 100000);
    this.world.dispose();
    this.scene.remove(this.world.getGroup());
    this.clearDrops();

    this.world = new VoxelWorld(this.seed, this.atlas, !this.isSoftwareGl);
    this.world.buildInitialWorld();
    this.scene.add(this.world.getGroup());
    this.mobs.seedInitialCreatures(this.world);

    this.playerPos.copy(this.world.spawnPoint);
    this.playerVel.set(0, 0, 0);
    this.yaw = -2.27;
    this.pitch = -0.06;
    this.timeOfDay = 0.22;
    this.dayNumber = 1;
    this.health = this.maxHealth;
    this.hunger = this.maxHunger;
    this.blocksMined = 0;
    this.blocksPlaced = 0;
    this.mobsDefeated = 0;
    this.initStarterInventory();
    this.updateHeldMesh();
    this.showToast('New World Generated');
    this.phase = 'playing';
    this.handGroup.visible = !this.thirdPerson;
    this.requestLock();
    this.saveWorldNow();
    this.pushHudSnapshot();
  }

  private showToast(msg: string) {
    this.itemToast = msg;
    this.itemToastTimer = 1.9;
    this.itemToastSeq++;
  }

  private addItem(id: AnyItemId, count: number): boolean {
    const max = getMaxStack(id);
    let rem = count;
    // Stack into existing slots first
    for (const arr of [this.hotbar, this.bag]) {
      for (let i = 0; i < arr.length && rem > 0; i++) {
        const s = arr[i];
        if (s && s.id === id && s.count < max) {
          const take = Math.min(rem, max - s.count);
          s.count += take;
          rem -= take;
        }
      }
    }
    // Empty slots
    for (const arr of [this.hotbar, this.bag]) {
      for (let i = 0; i < arr.length && rem > 0; i++) {
        if (!arr[i]) {
          const take = Math.min(rem, max);
          arr[i] = { id, count: take };
          rem -= take;
        }
      }
    }
    this.updateHeldMesh();
    return rem === 0;
  }

  private consumeItem(id: AnyItemId, count: number) {
    let rem = count;
    for (const arr of [this.hotbar, this.bag]) {
      for (let i = 0; i < arr.length && rem > 0; i++) {
        const s = arr[i];
        if (s && s.id === id) {
          const take = Math.min(rem, s.count);
          s.count -= take;
          rem -= take;
          if (s.count <= 0) arr[i] = null;
        }
      }
    }
    this.updateHeldMesh();
  }

  private updateHeldMesh() {
    const slot = this.hotbar[this.selectedSlot];
    if (!slot) {
      this.handItemMesh.visible = false;
      return;
    }
    this.handItemMesh.visible = true;
    const mat = this.handItemMesh.material as THREE.MeshStandardMaterial;
    if (isBlockId(slot.id)) {
      const def = BLOCK_DEFS[slot.id];
      mat.color.setHex(def.particleColor);
      mat.emissive.setHex(def.emissive ? def.particleColor : 0x000000);
      mat.emissiveIntensity = def.emissive ? 0.35 : 0;
      this.handItemMesh.scale.set(1, 1, 1);
    } else {
      const def = ITEM_DEFS[slot.id];
      mat.color.set(def.color);
      mat.emissive.setHex(0x000000);
      this.handItemMesh.scale.set(0.32, 1.35, 0.32);
    }
  }

  private spawnDrop(id: AnyItemId, x: number, y: number, z: number) {
    const color = isBlockId(id) ? BLOCK_DEFS[id].particleColor : new THREE.Color(ITEM_DEFS[id].color).getHex();
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.28, 0.28),
      new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.1 })
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = !this.isSoftwareGl;
    this.scene.add(mesh);
    this.drops.push({
      id,
      count: 1,
      mesh,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3((Math.random() - 0.5) * 2.8, 3.8 + Math.random() * 1.4, (Math.random() - 0.5) * 2.8),
      age: 0,
    });
  }

  private clearDrops() {
    for (const d of this.drops) {
      this.scene.remove(d.mesh);
      d.mesh.geometry.dispose();
      (d.mesh.material as THREE.Material).dispose();
    }
    this.drops = [];
  }

  setMinimapCanvas(canvas: HTMLCanvasElement | null) {
    this.minimapCanvas = canvas;
    this.minimapCtx = canvas ? canvas.getContext('2d') : null;
    if (this.minimapCanvas && this.phase === 'playing') {
      this.renderMinimap();
    }
  }

  setMinimapRadius(radius: number) {
    this.minimapRadius = radius;
    this.minimapImgData = null;
    if (this.minimapCanvas && this.phase === 'playing') {
      this.renderMinimap();
    }
  }

  private renderMinimap() {
    const canvas = this.minimapCanvas;
    const ctx = this.minimapCtx;
    if (!canvas || !ctx) return;

    const r = this.minimapRadius;
    const grid = r * 2 + 1;
    if (!this.minimapOffscreen || this.minimapOffscreen.width !== grid) {
      this.minimapOffscreen = document.createElement('canvas');
      this.minimapOffscreen.width = grid;
      this.minimapOffscreen.height = grid;
      this.minimapOffCtx = this.minimapOffscreen.getContext('2d');
      this.minimapImgData = this.minimapOffCtx ? this.minimapOffCtx.createImageData(grid, grid) : null;
    }
    const offCtx = this.minimapOffCtx;
    const img = this.minimapImgData;
    if (!offCtx || !img) return;

    const data = img.data;
    const px = Math.floor(this.playerPos.x);
    const pz = Math.floor(this.playerPos.z);

    // Sample surface blocks + topographic height relief
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        const wx = px + dx;
        const wz = pz + dz;
        const top = this.world.getTopBlockAt(wx, wz);
        const idx = ((dz + r) * grid + (dx + r)) * 4;

        if (top.id === BlockId.Air) {
          data[idx] = 20;
          data[idx + 1] = 26;
          data[idx + 2] = 28;
          data[idx + 3] = 255;
          continue;
        }

        const def = BLOCK_DEFS[top.id];
        let hex = def.particleColor;
        if (top.id === BlockId.Water) {
          hex = 0x3b86c9;
        } else if (top.id === BlockId.OakLeaves) {
          hex = 0x3f7a2d;
        } else if (top.id === BlockId.BirchLeaves) {
          hex = 0x5d8d3d;
        }

        let cr = (hex >> 16) & 255;
        let cg = (hex >> 8) & 255;
        let cb = hex & 255;

        // Subtle north-west directional height relief shading
        const northY = this.world.getTopBlockAt(wx, wz - 1).y;
        const westY = this.world.getTopBlockAt(wx - 1, wz).y;
        let shade = 1.0 + (top.y - northY) * 0.12 + (top.y - westY) * 0.06;
        if (top.id === BlockId.Water) {
          const depth = Math.max(0, SEA_LEVEL - this.world.getTerrainHeight(wx, wz).height);
          shade = 1.06 - Math.min(0.32, depth * 0.045);
        }
        shade = Math.max(0.66, Math.min(1.26, shade));

        // Slight night dimming that keeps radar crisp
        const sunElev = Math.sin(this.timeOfDay * Math.PI * 2);
        const dayBoost = 0.8 + Math.max(0, Math.min(1, (sunElev + 0.2) * 1.4)) * 0.2;
        const mult = shade * dayBoost;

        data[idx] = Math.min(255, Math.max(0, Math.round(cr * mult)));
        data[idx + 1] = Math.min(255, Math.max(0, Math.round(cg * mult)));
        data[idx + 2] = Math.min(255, Math.max(0, Math.round(cb * mult)));
        data[idx + 3] = 255;
      }
    }

    offCtx.putImageData(img, 0, 0);

    const w = canvas.width;
    const h = canvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.minimapOffscreen, 0, 0, w, h);

    const scaleX = w / grid;
    const scaleZ = h / grid;

    // Warm torch blips
    const torches = this.world.getNearestTorches(this.playerPos.x, this.playerPos.y, this.playerPos.z, 4);
    ctx.fillStyle = '#ffbe4f';
    for (const t of torches) {
      const tx = (t[0] - this.playerPos.x + r + 0.5) * scaleX;
      const tz = (t[2] - this.playerPos.z + r + 0.5) * scaleZ;
      if (tx >= 0 && tx <= w && tz >= 0 && tz <= h) {
        ctx.fillRect(tx - 1.5, tz - 1.5, 3, 3);
      }
    }

    // Nearby creatures (white sheep, pink pig, emerald slime, red hostile crawler)
    for (const m of this.mobs.mobs) {
      const mx = (m.pos.x - this.playerPos.x + r + 0.5) * scaleX;
      const mz = (m.pos.z - this.playerPos.z + r + 0.5) * scaleZ;
      if (mx < 0 || mx > w || mz < 0 || mz > h) continue;
      ctx.fillStyle =
        m.kind === 'crawler'
          ? '#ff4d4d'
          : m.kind === 'slime'
            ? '#4be374'
            : m.kind === 'pig'
              ? '#f2a4b0'
              : '#f7f3eb';
      ctx.beginPath();
      ctx.arc(mx, mz, m.kind === 'crawler' ? 3.2 : 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Crisp rotating player direction pointer (North = up = yaw 0)
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-this.yaw);
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(5.5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5.5, 6);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#1b1612';
    ctx.stroke();
    ctx.restore();
  }

  private requestLock() {
    try {
      const el = this.renderer.domElement;
      if (el.requestPointerLock) {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // Pointer lock may be blocked in embedded previews; drag look handles it smoothly.
          });
        }
      }
    } catch {
      // Fallback drag look remains active.
    }
  }

  private exitLock() {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.onContextMenu);
    canvas.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onBlur = () => {
    this.heldKeys.clear();
    this.mouseLeftDown = false;
    this.mouseRightDown = false;
    this.isDraggingLook = false;
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.pushHudSnapshot();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    if (this.phase === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        this.startGame();
      }
      return;
    }

    if (e.code === 'Escape') {
      if (this.phase === 'inventory') {
        this.toggleInventory();
      } else if (this.phase === 'playing') {
        this.pauseGame();
      } else if (this.phase === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (e.code === 'KeyE') {
      this.toggleInventory();
      return;
    }

    if (e.code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.phase !== 'playing') return;

    this.sound.unlock();

    if (e.code.startsWith('Digit')) {
      const idx = Number(e.code.slice(5)) - 1;
      if (idx >= 0 && idx < 9) this.selectSlot(idx);
    }

    if (e.code === 'KeyF' && this.mode === 'creative') {
      this.flying = !this.flying;
      this.showToast(this.flying ? 'Flight Enabled' : 'Flight Disabled');
      this.pushHudSnapshot();
    }

    if (e.code === 'KeyV' || e.code === 'KeyR') {
      this.toggleThirdPerson();
    }

    if (e.code === 'KeyQ' || e.code === 'KeyX') {
      this.tryUseOrPlace();
    }

    if (e.code === 'Space' && !e.repeat) {
      this.jumpBufferTimer = 0.13;
      if (this.mode === 'creative') {
        const now = performance.now();
        if (now - this.lastSpaceTap < 280) {
          this.flying = !this.flying;
          this.showToast(this.flying ? 'Flight Enabled' : 'Flight Disabled');
          this.pushHudSnapshot();
        }
        this.lastSpaceTap = now;
      }
    }

    this.heldKeys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;
    this.sound.unlock();

    if (!this.pointerLocked) {
      this.requestLock();
      this.isDraggingLook = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.dragMoved = 0;
    }

    if (e.button === 0) {
      this.mouseLeftDown = true;
      this.tryAttackMob();
    } else if (e.button === 2) {
      this.mouseRightDown = true;
      this.tryUseOrPlace();
    } else if (e.button === 1 && this.lastTargetInfo) {
      // Pick block
      const bid = this.lastTargetInfo.block;
      const existingIdx = this.hotbar.findIndex((s) => s && s.id === bid);
      if (existingIdx >= 0) {
        this.selectSlot(existingIdx);
      } else if (this.mode === 'creative') {
        this.equipCreativeBlock(bid);
      }
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) this.mouseLeftDown = false;
    if (e.button === 2) this.mouseRightDown = false;
    this.isDraggingLook = false;
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;
    const sensitivity = 0.0024;
    if (this.pointerLocked) {
      this.yaw -= e.movementX * sensitivity;
      this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - e.movementY * sensitivity));
    } else if (this.isDraggingLook) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.dragMoved += Math.abs(dx) + Math.abs(dy);
      this.yaw -= dx * sensitivity * 1.4;
      this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - dy * sensitivity * 1.4));
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing') return;
    e.preventDefault();
    const dir = e.deltaY > 0 ? 1 : -1;
    this.selectSlot((this.selectedSlot + dir + 9) % 9);
  };

  private tryAttackMob(): boolean {
    if (this.attackCooldown > 0) return false;
    const dir = _vec3A;
    this.camera.getWorldDirection(dir);
    const hitMob = this.mobs.raycastHit(this.camera.position, dir, 4.4);
    if (!hitMob) return false;

    this.attackCooldown = 0.3;
    this.swingTimer = 0.25;
    const held = this.hotbar[this.selectedSlot];
    const dmg = held && isItemId(held.id) ? ITEM_DEFS[held.id].damage ?? 2 : 2;
    const died = this.mobs.damageMob(hitMob, dmg, dir.x, dir.z);
    this.sound.playCreatureHit(hitMob.kind, died);
    this.particles.burst(hitMob.pos.x, hitMob.pos.y + 0.7, hitMob.pos.z, died ? 0xf2eee5 : 0xd94848, 12, 3.8);
    this.shakeAmp = Math.max(this.shakeAmp, 0.08);
    if (died) {
      this.mobsDefeated++;
      this.hitstopTimer = 0.04;
      if (this.mode === 'survival') {
        this.spawnDrop(hitMob.kind === 'slime' ? ItemId.Emerald : ItemId.Apple, hitMob.pos.x, hitMob.pos.y + 0.6, hitMob.pos.z);
      }
    }
    return true;
  }

  private tryUseOrPlace() {
    if (this.placeCooldown > 0) return;
    const slot = this.hotbar[this.selectedSlot];
    if (!slot) return;

    // Eat food item if selected
    if (isItemId(slot.id)) {
      const def = ITEM_DEFS[slot.id];
      if (def.food || def.heal) {
        if (this.mode === 'survival' && (this.hunger < this.maxHunger || this.health < this.maxHealth)) {
          this.hunger = Math.min(this.maxHunger, this.hunger + (def.food ?? 0));
          this.health = Math.min(this.maxHealth, this.health + (def.heal ?? 0));
          this.consumeItem(slot.id, 1);
          this.sound.playEat();
          this.swingTimer = 0.24;
          this.placeCooldown = 0.3;
          this.showToast(`Ate ${def.name}`);
          this.pushHudSnapshot();
        }
      }
      return;
    }

    const hit = this.lastTargetInfo;
    if (!hit) return;
    const blockId = slot.id;
    const def = BLOCK_DEFS[blockId];
    if (def.placeable === false) return;

    const px = hit.x + hit.nx;
    const py = hit.y + hit.ny;
    const pz = hit.z + hit.nz;
    if (py <= 0 || py >= WORLD_HEIGHT - 1) return;

    // Prevent placing a solid block inside the player bounding box
    if (def.solid) {
      const overlapsX = this.playerPos.x + PLAYER_RADIUS > px && this.playerPos.x - PLAYER_RADIUS < px + 1;
      const overlapsY = this.playerPos.y + PLAYER_HEIGHT > py && this.playerPos.y < py + 1;
      const overlapsZ = this.playerPos.z + PLAYER_RADIUS > pz && this.playerPos.z - PLAYER_RADIUS < pz + 1;
      if (overlapsX && overlapsY && overlapsZ) return;
    }

    this.world.setBlock(px, py, pz, blockId);
    this.sound.playBlockPlace(def.sound);
    this.swingTimer = 0.2;
    this.placeCooldown = 0.2;
    this.blocksPlaced++;
    if (this.mode === 'survival') {
      this.consumeItem(blockId, 1);
    }
    this.particles.burst(px + 0.5, py + 0.5, pz + 0.5, def.particleColor, 6, 2.0, 0.08);
    this.saveTimer = Math.min(this.saveTimer, 1.5);
  }

  private isSolidAt(wx: number, wy: number, wz: number): boolean {
    const id = this.world.getBlock(wx, wy, wz);
    return id !== BlockId.Air && BLOCK_DEFS[id].solid;
  }

  private collidesAABB(x: number, y: number, z: number): boolean {
    const minX = Math.floor(x - PLAYER_RADIUS);
    const maxX = Math.floor(x + PLAYER_RADIUS);
    const minY = Math.floor(y);
    const maxY = Math.floor(y + PLAYER_HEIGHT);
    const minZ = Math.floor(z - PLAYER_RADIUS);
    const maxZ = Math.floor(z + PLAYER_RADIUS);
    for (let bx = minX; bx <= maxX; bx++) {
      for (let by = minY; by <= maxY; by++) {
        for (let bz = minZ; bz <= maxZ; bz++) {
          if (this.isSolidAt(bx, by, bz)) return true;
        }
      }
    }
    return false;
  }

  private updatePlayer(dt: number) {
    // Keyboard look fallback
    const turnSpeed = 2.0;
    if (this.heldKeys.has('ArrowLeft')) this.yaw += turnSpeed * dt;
    if (this.heldKeys.has('ArrowRight')) this.yaw -= turnSpeed * dt;
    if (this.heldKeys.has('ArrowUp')) this.pitch = Math.min(1.5, this.pitch + turnSpeed * 0.8 * dt);
    if (this.heldKeys.has('ArrowDown')) this.pitch = Math.max(-1.5, this.pitch - turnSpeed * 0.8 * dt);

    // Water checks
    this.wasInWater = this.inWater;
    const feetBlock = this.world.getBlock(this.playerPos.x, this.playerPos.y + 0.25, this.playerPos.z);
    const headBlock = this.world.getBlock(this.playerPos.x, this.playerPos.y + EYE_HEIGHT, this.playerPos.z);
    this.inWater = feetBlock === BlockId.Water || headBlock === BlockId.Water;
    this.underwater = headBlock === BlockId.Water;
    if (this.inWater && !this.wasInWater) {
      this.sound.playSplash();
      this.particles.burst(this.playerPos.x, this.playerPos.y + 0.4, this.playerPos.z, 0x5ab4f2, 12, 3.0, 0.09);
    }

    // Horizontal movement input
    const forward = (this.heldKeys.has('KeyW') ? 1 : 0) - (this.heldKeys.has('KeyS') ? 1 : 0);
    const strafe = (this.heldKeys.has('KeyD') ? 1 : 0) - (this.heldKeys.has('KeyA') ? 1 : 0);
    const sprinting = this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ControlLeft');
    const baseSpeed = this.flying ? 11.5 : this.inWater ? 3.8 : sprinting ? 7.6 : 5.2;

    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    let moveX = -sinY * forward + cosY * strafe;
    let moveZ = -cosY * forward - sinY * strafe;
    const len = Math.hypot(moveX, moveZ);
    if (len > 0) {
      moveX = (moveX / len) * baseSpeed;
      moveZ = (moveZ / len) * baseSpeed;
    }

    const accel = this.onGround || this.flying ? 14 : 6;
    this.playerVel.x += (moveX - this.playerVel.x) * Math.min(1, accel * dt);
    this.playerVel.z += (moveZ - this.playerVel.z) * Math.min(1, accel * dt);

    // Vertical physics
    if (this.flying) {
      let vy = 0;
      if (this.heldKeys.has('Space')) vy += 8.5;
      if (this.heldKeys.has('KeyC') || this.heldKeys.has('ShiftRight')) vy -= 8.5;
      this.playerVel.y += (vy - this.playerVel.y) * Math.min(1, 10 * dt);
      this.onGround = false;
    } else if (this.inWater) {
      this.playerVel.y -= GRAVITY * 0.25 * dt;
      if (this.heldKeys.has('Space')) {
        this.playerVel.y += 18 * dt;
      }
      this.playerVel.y = Math.max(-3.6, Math.min(4.8, this.playerVel.y));
      this.onGround = false;
    } else {
      this.playerVel.y -= GRAVITY * dt;
      if (this.onGround) {
        this.coyoteTimer = 0.11;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.playerVel.y = JUMP_VEL;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.sound.playJump();
      }
    }

    // Swept axis-separated AABB collision resolution
    const nx = this.playerPos.x + this.playerVel.x * dt;
    if (!this.collidesAABB(nx, this.playerPos.y, this.playerPos.z)) {
      this.playerPos.x = nx;
    } else {
      this.playerVel.x = 0;
    }

    const nz = this.playerPos.z + this.playerVel.z * dt;
    if (!this.collidesAABB(this.playerPos.x, this.playerPos.y, nz)) {
      this.playerPos.z = nz;
    } else {
      this.playerVel.z = 0;
    }

    this.wasGrounded = this.onGround;
    const ny = this.playerPos.y + this.playerVel.y * dt;
    if (!this.collidesAABB(this.playerPos.x, ny, this.playerPos.z)) {
      this.playerPos.y = ny;
      this.onGround = false;
    } else {
      if (this.playerVel.y < 0) {
        this.onGround = true;
        if (!this.wasGrounded) {
          const dropDist = this.fallStartY - this.playerPos.y;
          if (dropDist > 1.2 && !this.inWater && !this.flying) {
            this.sound.playLand(Math.min(2, dropDist / 4));
            if (this.mode === 'survival' && dropDist > 4.5) {
              const dmg = Math.floor((dropDist - 4) * 1.4);
              if (dmg > 0) this.applyPlayerHurt(dmg, 0, 0);
            }
          }
        }
      }
      this.playerVel.y = 0;
    }

    if (this.onGround) {
      this.fallStartY = this.playerPos.y;
    } else if (this.playerPos.y > this.fallStartY || this.inWater || this.flying) {
      this.fallStartY = this.playerPos.y;
    }

    // Clamp to safe void rescue
    if (this.playerPos.y < -12) {
      this.respawnPlayer();
    }

    // Smooth sprint FOV widening
    const targetFov = sprinting && len > 0 ? 79 : this.flying ? 77 : 72;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
    this.camera.updateProjectionMatrix();

    // Footsteps & head bob
    const hSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.onGround && hSpeed > 0.4) {
      this.walkBob += dt * hSpeed * 2.15;
      this.stepAccum += dt * hSpeed;
      if (this.stepAccum > 2.25) {
        this.stepAccum = 0;
        if (this.inWater) {
          this.sound.playStep('water');
        } else {
          const under = this.world.getBlock(this.playerPos.x, this.playerPos.y - 0.15, this.playerPos.z);
          this.sound.playStep(under === BlockId.Air ? 'grass' : BLOCK_DEFS[under].sound);
        }
      }
    }

    // Hunger gentle drain in Survival
    if (this.mode === 'survival') {
      this.hungerTimer += dt * (sprinting && len > 0 ? 2.2 : 0.7);
      if (this.hungerTimer >= 42) {
        this.hungerTimer = 0;
        this.hunger = Math.max(0, this.hunger - 1);
        if (this.hunger === 0 && this.health > 1) {
          this.applyPlayerHurt(1, 0, 0);
        }
      }
      if (this.hunger >= 18 && this.health < this.maxHealth && Math.random() < dt * 0.22) {
        this.health = Math.min(this.maxHealth, this.health + 1);
      }
    }

    // Update camera transform
    const bobOffset = this.onGround && hSpeed > 0.5 && !this.thirdPerson ? Math.sin(this.walkBob) * 0.045 : 0;
    const sx = (Math.random() - 0.5) * this.shakeAmp;
    const sy = (Math.random() - 0.5) * this.shakeAmp;
    this.shakeAmp = Math.max(0, this.shakeAmp - dt * 0.65);

    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    if (this.thirdPerson) {
      const dist = 4.2;
      _vec3A.set(0, 0, 1).applyEuler(this.camera.rotation);
      this.camera.position.set(
        this.playerPos.x + _vec3A.x * dist + sx,
        this.playerPos.y + EYE_HEIGHT + _vec3A.y * dist + 0.6 + sy,
        this.playerPos.z + _vec3A.z * dist
      );
      this.playerAvatar.position.copy(this.playerPos);
      this.playerAvatar.rotation.y = this.yaw + Math.PI;
      const swing = hSpeed > 0.3 ? Math.sin(this.walkBob) * 0.55 : 0;
      this.avatarLegs[0].rotation.x = swing;
      this.avatarLegs[1].rotation.x = -swing;
      this.avatarArms[0].rotation.x = -swing * 0.8;
      this.avatarArms[1].rotation.x = swing * 0.8 - (this.swingTimer > 0 ? 1.1 : 0);
    } else {
      this.camera.position.set(
        this.playerPos.x + sx,
        this.playerPos.y + EYE_HEIGHT + bobOffset + sy,
        this.playerPos.z
      );
    }

    // First-person hand animation
    if (this.swingTimer > 0) this.swingTimer = Math.max(0, this.swingTimer - dt);
    const swingAngle = Math.sin((this.swingTimer / 0.25) * Math.PI) * 0.85;
    this.handGroup.position.set(
      0.46 - swingAngle * 0.14,
      -0.38 + bobOffset * 0.45 + Math.sin(this.walkBob * 0.5) * 0.012,
      -0.66 - swingAngle * 0.08
    );
    this.handGroup.rotation.set(-swingAngle * 0.65, swingAngle * 0.25, swingAngle * 0.2);
  }

  private applyPlayerHurt(dmg: number, dirX: number, dirZ: number) {
    if (this.mode === 'creative') return;
    this.health = Math.max(0, this.health - dmg);
    this.hurtFlash = 1.0;
    this.shakeAmp = Math.max(this.shakeAmp, 0.22);
    this.playerVel.x += dirX * 7;
    this.playerVel.z += dirZ * 7;
    this.playerVel.y = Math.max(this.playerVel.y, 4.2);
    this.sound.playHurt();
    if (this.health <= 0) {
      this.phase = 'gameover';
      this.exitLock();
      this.heldKeys.clear();
      this.mouseLeftDown = false;
    }
    this.pushHudSnapshot();
  }

  private updateMining(dt: number) {
    this.placeCooldown = Math.max(0, this.placeCooldown - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);

    _vec3A.copy(this.camera.position);
    this.camera.getWorldDirection(_vec3B);
    const hit = this.world.raycast(_vec3A, _vec3B, this.thirdPerson ? 10 : 6.2);
    this.lastTargetInfo = hit;

    if (hit) {
      this.highlightMesh.visible = true;
      this.highlightMesh.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
    } else {
      this.highlightMesh.visible = false;
    }

    if (this.mouseRightDown && this.placeCooldown <= 0) {
      this.tryUseOrPlace();
    }

    if (!this.mouseLeftDown || !hit) {
      this.mineTarget = null;
      this.mineProgress = 0;
      this.crackMesh.visible = false;
      return;
    }

    const def = BLOCK_DEFS[hit.block];
    if (def.hardness > 9000 && this.mode === 'survival') {
      this.crackMesh.visible = false;
      return;
    }

    // Reset if switched target block
    if (!this.mineTarget || this.mineTarget.x !== hit.x || this.mineTarget.y !== hit.y || this.mineTarget.z !== hit.z) {
      this.mineTarget = { x: hit.x, y: hit.y, z: hit.z };
      this.mineProgress = 0;
    }

    this.swingTimer = Math.max(this.swingTimer, 0.14);

    // Mining speed bonus for matching tool
    const held = this.hotbar[this.selectedSlot];
    let speedMult = 1.0;
    if (held && isItemId(held.id)) {
      const iDef = ITEM_DEFS[held.id];
      if (iDef.toolType === 'pickaxe' && def.preferredTool === 'pickaxe') {
        speedMult = iDef.miningSpeed ?? 2.0;
      }
    }

    const duration = this.mode === 'creative' ? 0.12 : Math.max(0.08, def.hardness / speedMult);
    this.mineProgress += dt / duration;

    this.mineSoundTimer -= dt;
    if (this.mineSoundTimer <= 0 && this.mode === 'survival') {
      this.mineSoundTimer = 0.22;
      this.sound.playMineTick(def.sound);
      this.particles.burst(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, def.particleColor, 3, 2.2, 0.065);
    }

    // Show progressive cracks on block
    const stage = Math.min(5, Math.floor(this.mineProgress * 6));
    this.crackMat.map = this.atlas.crackTextures[stage];
    this.crackMesh.visible = this.mode === 'survival' && this.mineProgress > 0.05;
    this.crackMesh.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);

    if (this.mineProgress >= 1) {
      this.world.setBlock(hit.x, hit.y, hit.z, BlockId.Air);
      this.sound.playBlockBreak(def.sound);
      this.particles.burst(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, def.particleColor, 16, 4.0, 0.11);
      this.shakeAmp = Math.max(this.shakeAmp, def.hardness > 1.5 ? 0.075 : 0.035);
      this.blocksMined++;

      if (this.mode === 'survival' && def.drop !== null) {
        const count = def.dropCount ?? 1;
        for (let i = 0; i < count; i++) {
          this.spawnDrop(def.drop, hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
        }
      }

      // Break floating flora directly above removed block
      const above = this.world.getBlock(hit.x, hit.y + 1, hit.z);
      if (BLOCK_DEFS[above].renderPass === 'cross') {
        this.world.setBlock(hit.x, hit.y + 1, hit.z, BlockId.Air);
      }

      this.mineTarget = null;
      this.mineProgress = 0;
      this.crackMesh.visible = false;
      this.saveTimer = Math.min(this.saveTimer, 1.5);
      if (this.mode === 'creative') this.placeCooldown = 0.12;
    }
  }

  private updateDrops(dt: number) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      d.vel.y -= 18 * dt;
      const ny = d.pos.y + d.vel.y * dt;
      if (this.isSolidAt(d.pos.x, ny - 0.14, d.pos.z)) {
        d.vel.y = 0;
        d.vel.x *= 0.8;
        d.vel.z *= 0.8;
      } else {
        d.pos.y = ny;
      }
      d.pos.x += d.vel.x * dt;
      d.pos.z += d.vel.z * dt;

      // Magnetic pickup toward player
      const dx = this.playerPos.x - d.pos.x;
      const dy = this.playerPos.y + 0.9 - d.pos.y;
      const dz = this.playerPos.z - d.pos.z;
      const dist = Math.hypot(dx, dy, dz);
      if (d.age > 0.25 && dist < 2.8) {
        const pull = (1 - dist / 2.8) * 14 * dt;
        d.pos.x += (dx / Math.max(0.05, dist)) * pull;
        d.pos.y += (dy / Math.max(0.05, dist)) * pull;
        d.pos.z += (dz / Math.max(0.05, dist)) * pull;
        if (dist < 0.72) {
          if (this.addItem(d.id, d.count)) {
            this.sound.playPickup();
            this.showToast(`+${d.count} ${getItemName(d.id)}`);
            this.scene.remove(d.mesh);
            d.mesh.geometry.dispose();
            (d.mesh.material as THREE.Material).dispose();
            this.drops.splice(i, 1);
            continue;
          }
        }
      }

      d.mesh.position.set(d.pos.x, d.pos.y + Math.sin(d.age * 4) * 0.08, d.pos.z);
      d.mesh.rotation.y += dt * 2.2;
      if (d.age > 120) {
        this.scene.remove(d.mesh);
        d.mesh.geometry.dispose();
        (d.mesh.material as THREE.Material).dispose();
        this.drops.splice(i, 1);
      }
    }
  }

  private updateAtmosphere(dt: number, elapsed: number) {
    if (this.phase === 'playing') {
      this.timeOfDay += dt / DAY_DURATION;
      if (this.timeOfDay >= 1) {
        this.timeOfDay -= 1;
        this.dayNumber++;
      }
    }

    const angle = this.timeOfDay * Math.PI * 2;
    const sunElev = Math.sin(angle); // +1 noon, -1 midnight
    const sunCos = Math.cos(angle);
    const focusX = this.phase === 'title' ? 2 : this.playerPos.x;
    const focusZ = this.phase === 'title' ? 2 : this.playerPos.z;

    const skyRadius = 110;
    this.sunMesh.position.set(focusX + sunCos * skyRadius, 22 + sunElev * skyRadius, focusZ + 28);
    this.moonMesh.position.set(focusX - sunCos * skyRadius, 22 - sunElev * skyRadius, focusZ - 28);

    // Day/Golden/Night sky interpolation
    const dayFactor = THREE.MathUtils.clamp((sunElev + 0.16) / 0.55, 0, 1);
    const duskFactor = Math.exp(-Math.pow((sunElev - 0.02) / 0.18, 2));
    const rainI = this.weather.rainIntensity;
    const snowI = this.weather.snowIntensity;
    const stormI = this.weather.stormIntensity;
    const overcast = Math.min(1, Math.max(rainI * 0.78, snowI * 0.65, stormI));
    const flash = this.weather.lightningFlash;

    _colorA.setHex(0x0f1829); // deep clear night
    _colorB.setHex(0x7cc0f2); // crisp sunny sky
    _colorC.setHex(0xf2a36b); // warm amber golden hour
    _colorA.lerp(_colorB, dayFactor).lerp(_colorC, duskFactor * 0.58 * (1 - overcast * 0.8));

    // Blend overcast sky tint for rain, snow, and storms
    if (rainI > 0.01 || stormI > 0.01) {
      const rainSky = stormI > 0.2 ? 0x263240 : 0x5d7082;
      _colorC.setHex(rainSky).multiplyScalar(0.32 + dayFactor * 0.68);
      _colorA.lerp(_colorC, Math.min(0.86, Math.max(rainI * 0.72, stormI * 0.86)));
    }
    if (snowI > 0.01) {
      _colorC.setHex(0xb8c9d8).multiplyScalar(0.36 + dayFactor * 0.64);
      _colorA.lerp(_colorC, Math.min(0.76, snowI * 0.74));
    }
    if (flash > 0.01) {
      _colorA.lerp(_colorC.setHex(0xe8f2ff), flash * 0.68);
    }

    if (this.underwater && this.phase === 'playing') {
      _colorA.setHex(0x1f5f94);
      this.fog.near = 4;
      this.fog.far = 26;
    } else {
      const fogTighten = Math.max(rainI * 0.34, snowI * 0.44, stormI * 0.52);
      this.fog.near = THREE.MathUtils.lerp(36, 12, fogTighten);
      this.fog.far = THREE.MathUtils.lerp(82, 42, fogTighten);
    }

    (this.scene.background as THREE.Color).copy(_colorA);
    this.fog.color.copy(_colorA);

    // Lighting intensities & warm/cool balance
    const sunActive = Math.max(0.08, sunElev);
    const dimMult = 1 - Math.min(0.62, rainI * 0.34 + snowI * 0.26 + stormI * 0.28);
    if (sunElev >= -0.05) {
      this.sunLight.position.set(focusX + sunCos * 42, 22 + Math.max(8, sunElev * 52), focusZ + 22);
      this.sunLight.color.setHex(0xfff1d4).lerp(new THREE.Color(0xffb570), duskFactor * 0.6 * (1 - overcast * 0.75));
      if (overcast > 0.05) {
        this.sunLight.color.lerp(_colorC.setHex(snowI > rainI ? 0xdde9f5 : 0x9cb0c4), overcast * 0.7);
      }
      this.sunLight.intensity = (0.4 + sunActive * 1.65) * dimMult + flash * 1.9;
    } else {
      // Soft blue moonlight
      this.sunLight.position.set(focusX - sunCos * 38, 28 + Math.max(10, -sunElev * 38), focusZ - 18);
      this.sunLight.color.setHex(0x7da4e0);
      this.sunLight.intensity = 0.52 * (1 - stormI * 0.35) + flash * 2.1;
    }
    this.sunLight.target.position.set(focusX, 18, focusZ);

    this.hemiLight.intensity = (0.28 + dayFactor * 0.52) * (1 - stormI * 0.32 - rainI * 0.14) + flash * 0.55;
    this.hemiLight.color.setHex(0x283e63).lerp(new THREE.Color(0xa6d8ff), dayFactor);
    if (overcast > 0.05) {
      this.hemiLight.color.lerp(_colorC.setHex(snowI > rainI ? 0xd2e2f2 : 0x6f8296), overcast * 0.68);
    }
    (this.starsPoints.material as THREE.PointsMaterial).opacity =
      Math.max(0, 1 - dayFactor * 1.6) * 0.9 * Math.max(0, 1 - overcast * 1.2);
    this.starsPoints.position.set(focusX, 0, focusZ);

    // Drift clouds overhead softly (faster during storms)
    const cloudDrift = 0.8 + stormI * 2.1 + rainI * 0.7;
    this.cloudsMesh.position.x = ((elapsed * cloudDrift) % 180) - 90;
    const cloudMat = this.cloudsMesh.material as THREE.MeshStandardMaterial;
    cloudMat.color
      .setHex(0x2d3c57)
      .lerp(new THREE.Color(0xffffff), dayFactor)
      .lerp(new THREE.Color(0xffd2a8), duskFactor * 0.45 * (1 - overcast));
    if (rainI > 0.01 || stormI > 0.01) {
      cloudMat.color.lerp(_colorC.setHex(stormI > 0.25 ? 0x3b434f : 0x7b8896), Math.max(rainI * 0.7, stormI * 0.9));
    }
    if (snowI > 0.01) {
      cloudMat.color.lerp(_colorC.setHex(0xdfe8f2), snowI * 0.65);
    }
    cloudMat.opacity = THREE.MathUtils.lerp(0.84, 0.95, overcast);

    // Nearest torch flickering point lights
    const nearest = this.world.getNearestTorches(focusX, this.playerPos.y, focusZ, 4);
    for (let i = 0; i < this.torchLights.length; i++) {
      const pl = this.torchLights[i];
      if (i < nearest.length) {
        pl.position.set(nearest[i][0], nearest[i][1], nearest[i][2]);
        const flicker = Math.sin(elapsed * 9 + i * 2.1) * 0.14 + Math.cos(elapsed * 15 + i) * 0.08;
        pl.intensity = (1.6 + flicker) * (1.2 - dayFactor * 0.55 + overcast * 0.35);
      } else {
        pl.intensity = 0;
      }
    }
  }

  private getFacingLabel(): string {
    let deg = ((-this.yaw * 180) / Math.PI) % 360;
    if (deg < 0) deg += 360;
    if (deg < 45 || deg >= 315) return 'North';
    if (deg < 135) return 'East';
    if (deg < 225) return 'South';
    return 'West';
  }

  private readSavedWorld(): SavedWorldData | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SavedWorldData;
      if (parsed && (parsed.version === 1 || parsed.version === 2)) {
        if (parsed.version === 1) {
          const migrateSlot = (s: InventorySlot | null): InventorySlot | null =>
            s && s.id >= 100 && s.id < 300 ? { id: (s.id + 200) as AnyItemId, count: s.count } : s;
          parsed.hotbar = parsed.hotbar.map(migrateSlot);
          parsed.bag = parsed.bag.map(migrateSlot);
        }
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  saveWorldNow() {
    try {
      const data: SavedWorldData = {
        version: 2,
        seed: this.seed,
        mode: this.mode,
        timeOfDay: this.timeOfDay,
        dayNumber: this.dayNumber,
        weather: this.weather.targetWeather,
        health: this.health,
        hunger: this.hunger,
        playerPos: [this.playerPos.x, this.playerPos.y, this.playerPos.z],
        yaw: this.yaw,
        pitch: this.pitch,
        hotbar: this.hotbar,
        bag: this.bag,
        selectedSlot: this.selectedSlot,
        mods: this.world.getModsSnapshot(),
        stats: {
          blocksMined: this.blocksMined,
          blocksPlaced: this.blocksPlaced,
          mobsDefeated: this.mobsDefeated,
        },
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
  }

  private pushHudSnapshot() {
    this.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      health: this.health,
      maxHealth: this.maxHealth,
      hunger: this.hunger,
      maxHunger: this.maxHunger,
      hotbar: this.hotbar.map((s) => (s ? { ...s } : null)),
      bag: this.bag.map((s) => (s ? { ...s } : null)),
      selectedSlot: this.selectedSlot,
      coords: {
        x: Math.floor(this.playerPos.x),
        y: Math.floor(this.playerPos.y),
        z: Math.floor(this.playerPos.z),
      },
      facing: this.getFacingLabel(),
      timeOfDay: this.timeOfDay,
      dayNumber: this.dayNumber,
      weather: this.weather.targetWeather,
      weatherLabel: this.weather.getWeatherLabel(this.isPlayerInColdBiome()),
      flying: this.flying,
      underwater: this.underwater,
      pointerLocked: this.pointerLocked,
      muted: this.sound.muted,
      breakingProgress: this.mineProgress,
      targetBlockName: this.lastTargetInfo ? BLOCK_DEFS[this.lastTargetInfo.block].name : null,
      blocksMined: this.blocksMined,
      blocksPlaced: this.blocksPlaced,
      mobsDefeated: this.mobsDefeated,
      seed: this.seed,
      hurtFlash: this.hurtFlash,
      itemToast: this.itemToast,
      itemToastSeq: this.itemToastSeq,
      thirdPerson: this.thirdPerson,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    const elapsed = now * 0.001;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
    } else if (this.phase === 'title') {
      // Atmospheric orbiting diorama camera above starter camp, meadow & lake
      this.titleOrbitAngle += dt * 0.14;
      const campY = this.world.getTerrainHeight(4, 3).height;
      const rad = 22;
      this.camera.position.set(
        4 + Math.cos(this.titleOrbitAngle) * rad,
        campY + 12 + Math.sin(this.titleOrbitAngle * 0.5) * 2.2,
        3 + Math.sin(this.titleOrbitAngle) * rad
      );
      this.camera.lookAt(4, campY + 2.5, 3);
      this.mobs.update(dt, this.world, this.playerPos, false, false, {
        onPlayerHurt: () => {},
        onCrawlerExplode: () => {},
        onCrawlerSizzle: () => {},
      });
    } else if (this.phase === 'playing') {
      this.updatePlayer(dt);
      this.updateMining(dt);
      this.updateDrops(dt);

      const isNight = Math.sin(this.timeOfDay * Math.PI * 2) < -0.1;
      this.mobs.update(dt, this.world, this.playerPos, isNight, this.mode === 'survival', {
        onPlayerHurt: (dmg, dx, dz) => this.applyPlayerHurt(dmg, dx, dz),
        onCrawlerSizzle: () => this.sound.playSizzle(),
        onCrawlerExplode: (pos) => {
          this.sound.playExplosion();
          this.shakeAmp = 0.42;
          this.particles.burst(pos.x, pos.y + 0.8, pos.z, 0xe8b86b, 32, 7.2, 0.16, 12);
          // Carve small crater
          for (let ox = -1; ox <= 1; ox++) {
            for (let oy = -1; oy <= 1; oy++) {
              for (let oz = -1; oz <= 1; oz++) {
                const bx = Math.floor(pos.x) + ox;
                const by = Math.floor(pos.y) + oy;
                const bz = Math.floor(pos.z) + oz;
                const bid = this.world.getBlock(bx, by, bz);
                if (bid !== BlockId.Air && bid !== BlockId.Bedrock && bid !== BlockId.Water) {
                  this.world.setBlock(bx, by, bz, BlockId.Air);
                }
              }
            }
          }
        },
      });

      this.worldStreamTimer += dt;
      if (this.worldStreamTimer > 0.35) {
        this.worldStreamTimer = 0;
        this.world.updateChunksAround(this.playerPos.x, this.playerPos.z, 2);
      }

      this.saveTimer += dt;
      if (this.saveTimer > 8) {
        this.saveTimer = 0;
        this.saveWorldNow();
      }
    }

    // Gentle torch flame sparks around nearby torches
    if (Math.random() < dt * 8) {
      const nearest = this.world.getNearestTorches(this.playerPos.x, this.playerPos.y, this.playerPos.z, 3);
      if (nearest.length > 0) {
        const t = nearest[Math.floor(Math.random() * nearest.length)];
        this.particles.burst(t[0], t[1], t[2], 0xffb347, 1, 0.45, 0.045, -1.5);
      }
    }

    this.particles.update(dt);
    const isCold = this.isPlayerInColdBiome();
    this.weather.update(dt, this.playerPos, isCold, this.phase === 'playing', () => {
      this.sound.playThunder();
      this.shakeAmp = Math.max(this.shakeAmp, 0.14);
    });
    this.sound.updateWeatherAmbience(
      this.weather.rainIntensity,
      this.weather.snowIntensity,
      this.weather.stormIntensity,
      this.phase === 'playing' && !this.underwater
    );
    this.updateAtmosphere(dt, elapsed);

    if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.5);
    if (this.itemToastTimer > 0) {
      this.itemToastTimer -= dt;
      if (this.itemToastTimer <= 0) this.itemToast = null;
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.pushHudSnapshot();
    }

    if (this.phase === 'playing' && this.minimapCanvas) {
      this.minimapTimer += dt;
      if (this.minimapTimer >= 0.1) {
        this.minimapTimer = 0;
        this.renderMinimap();
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.saveWorldNow();

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    canvas.removeEventListener('wheel', this.onWheel);
    canvas.removeEventListener('contextmenu', this.onContextMenu);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);

    this.clearDrops();
    this.weather.dispose();
    this.mobs.dispose();
    this.particles.dispose();
    this.world.dispose();
    this.atlas.dispose();
    this.sound.dispose();
    this.renderer.dispose();
  }
}
