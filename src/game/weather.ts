import * as THREE from 'three';
import { WeatherType } from './types';

const RAIN_COUNT = 520;
const SNOW_COUNT = 380;
const VOLUME_W = 36;
const VOLUME_H = 22;
const HALF_W = VOLUME_W * 0.5;
const HALF_H = VOLUME_H * 0.5;

function createSnowflakeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  // Crisp pixel diamond snowflake
  ctx.fillRect(6, 2, 4, 12);
  ctx.fillRect(2, 6, 12, 4);
  ctx.fillRect(4, 4, 8, 8);
  ctx.clearRect(7, 7, 2, 2);
  ctx.fillStyle = '#e8f4ff';
  ctx.fillRect(6, 6, 4, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class WeatherSystem {
  public targetWeather: WeatherType = 'clear';
  public rainIntensity = 0; // 0..1 smooth blend
  public snowIntensity = 0; // 0..1 smooth blend
  public stormIntensity = 0; // 0..1 smooth blend
  public lightningFlash = 0; // 0..1 decaying white-blue sky flash

  private rainLines: THREE.LineSegments;
  private rainOffsets: Float32Array;
  private rainPositions: Float32Array;

  private snowPoints: THREE.Points;
  private snowOffsets: Float32Array;
  private snowPositions: Float32Array;
  private snowTex: THREE.CanvasTexture;

  private weatherTimer = 75;
  private lightningCooldown = 9;
  private pendingThunderDelay = -1;
  private clock = 0;

  constructor(scene: THREE.Scene) {
    // Rain streaks (2 vertices per drop in 1 draw call)
    this.rainOffsets = new Float32Array(RAIN_COUNT * 3);
    this.rainPositions = new Float32Array(RAIN_COUNT * 6);
    for (let i = 0; i < RAIN_COUNT; i++) {
      this.rainOffsets[i * 3] = (Math.random() - 0.5) * VOLUME_W;
      this.rainOffsets[i * 3 + 1] = (Math.random() - 0.5) * VOLUME_H;
      this.rainOffsets[i * 3 + 2] = (Math.random() - 0.5) * VOLUME_W;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xaad4ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.frustumCulled = false;
    scene.add(this.rainLines);

    // Drifting pixel snowflakes
    this.snowOffsets = new Float32Array(SNOW_COUNT * 3);
    this.snowPositions = new Float32Array(SNOW_COUNT * 3);
    for (let i = 0; i < SNOW_COUNT; i++) {
      this.snowOffsets[i * 3] = (Math.random() - 0.5) * VOLUME_W;
      this.snowOffsets[i * 3 + 1] = (Math.random() - 0.5) * VOLUME_H;
      this.snowOffsets[i * 3 + 2] = (Math.random() - 0.5) * VOLUME_W;
    }
    this.snowTex = createSnowflakeTexture();
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(this.snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      map: this.snowTex,
      size: 0.34,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      color: 0xf4f9ff,
    });
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    this.snowPoints.frustumCulled = false;
    scene.add(this.snowPoints);
  }

  setWeather(weather: WeatherType) {
    this.targetWeather = weather;
    this.weatherTimer = 85 + Math.random() * 65;
    if (weather === 'storm') {
      this.lightningCooldown = 4 + Math.random() * 5;
    }
  }

  update(
    dt: number,
    playerPos: THREE.Vector3,
    isColdBiome: boolean,
    isPlaying: boolean,
    onThunder: () => void
  ) {
    this.clock += dt;

    // Auto-cycle weather naturally during play
    if (isPlaying) {
      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        const roll = Math.random();
        if (this.targetWeather === 'clear') {
          this.setWeather(roll < 0.55 ? 'rain' : roll < 0.8 ? 'snow' : 'storm');
        } else if (this.targetWeather === 'storm') {
          this.setWeather(roll < 0.6 ? 'rain' : 'clear');
        } else {
          this.setWeather(roll < 0.65 ? 'clear' : 'storm');
        }
      }
    }

    // If raining/storming in a cold or high-altitude snow biome, precipitate snow!
    const effectiveSnow =
      this.targetWeather === 'snow' || ((this.targetWeather === 'rain' || this.targetWeather === 'storm') && isColdBiome);
    const wantRain = (this.targetWeather === 'rain' || this.targetWeather === 'storm') && !effectiveSnow;
    const wantSnow = effectiveSnow;
    const wantStorm = this.targetWeather === 'storm';

    this.rainIntensity = THREE.MathUtils.damp(this.rainIntensity, wantRain ? (wantStorm ? 1.0 : 0.72) : 0, 1.4, dt);
    this.snowIntensity = THREE.MathUtils.damp(this.snowIntensity, wantSnow ? 0.92 : 0, 1.2, dt);
    this.stormIntensity = THREE.MathUtils.damp(this.stormIntensity, wantStorm ? 1.0 : 0, 1.1, dt);

    // Occasional lightning flash + delayed thunder during thunderstorms
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.6);
    }
    if (isPlaying && this.stormIntensity > 0.55) {
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningCooldown = 7 + Math.random() * 11;
        this.lightningFlash = 1.0;
        this.pendingThunderDelay = 0.45 + Math.random() * 0.9;
      }
    }
    if (this.pendingThunderDelay >= 0) {
      this.pendingThunderDelay -= dt;
      if (this.pendingThunderDelay <= 0) {
        this.pendingThunderDelay = -1;
        onThunder();
      }
    }

    // Update rain line streaks wrapping cleanly around player
    const rainMat = this.rainLines.material as THREE.LineBasicMaterial;
    rainMat.opacity = this.rainIntensity * 0.48;
    this.rainLines.visible = this.rainIntensity > 0.02;
    if (this.rainLines.visible) {
      const fallSpeed = 24 + this.stormIntensity * 9;
      const windX = 1.8 + this.stormIntensity * 3.6;
      const streakLen = 0.72 + this.stormIntensity * 0.35;
      const posAttr = this.rainLines.geometry.attributes.position as THREE.BufferAttribute;

      for (let i = 0; i < RAIN_COUNT; i++) {
        const idx3 = i * 3;
        let ox = this.rainOffsets[idx3] + windX * dt;
        let oy = this.rainOffsets[idx3 + 1] - fallSpeed * dt;
        let oz = this.rainOffsets[idx3 + 2];

        if (oy < -HALF_H) oy += VOLUME_H;
        if (ox > HALF_W) ox -= VOLUME_W;

        this.rainOffsets[idx3] = ox;
        this.rainOffsets[idx3 + 1] = oy;
        this.rainOffsets[idx3 + 2] = oz;

        const wx = playerPos.x + ox;
        const wy = playerPos.y + oy + 4;
        const wz = playerPos.z + oz;

        const idx6 = i * 6;
        this.rainPositions[idx6] = wx;
        this.rainPositions[idx6 + 1] = wy;
        this.rainPositions[idx6 + 2] = wz;
        this.rainPositions[idx6 + 3] = wx - windX * 0.035;
        this.rainPositions[idx6 + 4] = wy + streakLen;
        this.rainPositions[idx6 + 5] = wz;
      }
      posAttr.needsUpdate = true;
    }

    // Update drifting snow flakes
    const snowMat = this.snowPoints.material as THREE.PointsMaterial;
    snowMat.opacity = this.snowIntensity * 0.88;
    this.snowPoints.visible = this.snowIntensity > 0.02;
    if (this.snowPoints.visible) {
      const posAttr = this.snowPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < SNOW_COUNT; i++) {
        const idx3 = i * 3;
        const phase = i * 0.73;
        let ox = this.snowOffsets[idx3] + (Math.sin(this.clock * 1.1 + phase) * 1.1 + 0.65) * dt;
        let oy = this.snowOffsets[idx3 + 1] - (2.1 + (i % 5) * 0.25) * dt;
        let oz = this.snowOffsets[idx3 + 2] + Math.cos(this.clock * 0.9 + phase) * 0.8 * dt;

        if (oy < -HALF_H) oy += VOLUME_H;
        if (ox > HALF_W) ox -= VOLUME_W;
        if (ox < -HALF_W) ox += VOLUME_W;
        if (oz > HALF_W) oz -= VOLUME_W;
        if (oz < -HALF_W) oz += VOLUME_W;

        this.snowOffsets[idx3] = ox;
        this.snowOffsets[idx3 + 1] = oy;
        this.snowOffsets[idx3 + 2] = oz;

        this.snowPositions[idx3] = playerPos.x + ox;
        this.snowPositions[idx3 + 1] = playerPos.y + oy + 4;
        this.snowPositions[idx3 + 2] = playerPos.z + oz;
      }
      posAttr.needsUpdate = true;
    }
  }

  getWeatherLabel(isColdBiome: boolean): string {
    if (this.targetWeather === 'clear') return 'Clear';
    if (this.targetWeather === 'storm') return isColdBiome ? 'Blizzard' : 'Storm';
    if (this.targetWeather === 'snow' || isColdBiome) return 'Snow';
    return 'Rain';
  }

  dispose() {
    this.rainLines.parent?.remove(this.rainLines);
    this.rainLines.geometry.dispose();
    (this.rainLines.material as THREE.Material).dispose();
    this.snowPoints.parent?.remove(this.snowPoints);
    this.snowPoints.geometry.dispose();
    (this.snowPoints.material as THREE.Material).dispose();
    this.snowTex.dispose();
  }
}
