import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  Hammer,
  Sun,
  Moon,
  Sunrise,
  Sunset,
  Eye,
  RotateCcw,
  Sparkles,
  CloudRain,
  CloudLightning,
  Snowflake,
} from 'lucide-react';
import { GameEngine } from './game/engine';
import { AnyItemId, GameMode, HudSnapshot, WeatherType } from './game/types';
import { getItemName } from './game/blocks';
import { HeartIcon, HungerIcon, TitleEmblem } from './components/Icons';
import { InventoryModal } from './components/InventoryModal';
import { Minimap } from './components/Minimap';

const MINIMAP_ZOOMS = [18, 26, 40] as const;

const DEFAULT_HUD: HudSnapshot = {
  phase: 'title',
  mode: 'survival',
  health: 20,
  maxHealth: 20,
  hunger: 20,
  maxHunger: 20,
  hotbar: new Array(9).fill(null),
  bag: new Array(18).fill(null),
  selectedSlot: 0,
  coords: { x: 0, y: 22, z: 0 },
  facing: 'North',
  timeOfDay: 0.22,
  dayNumber: 1,
  weather: 'clear',
  weatherLabel: 'Clear',
  flying: false,
  underwater: false,
  pointerLocked: false,
  muted: false,
  breakingProgress: 0,
  targetBlockName: null,
  blocksMined: 0,
  blocksPlaced: 0,
  mobsDefeated: 0,
  seed: 100000,
  hurtFlash: 0,
  itemToast: null,
  itemToastSeq: 0,
  thirdPerson: false,
};

function getTimePhaseLabel(t: number): string {
  const s = Math.sin(t * Math.PI * 2);
  if (s > 0.35) return 'Day';
  if (s > -0.1) return Math.cos(t * Math.PI * 2) > 0 ? 'Dawn' : 'Dusk';
  return 'Night';
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(DEFAULT_HUD);
  const [selectedTitleMode, setSelectedTitleMode] = useState<GameMode>('survival');
  const [zoomIdx, setZoomIdx] = useState<number>(1);

  const attachMinimap = useCallback((canvas: HTMLCanvasElement | null) => {
    engineRef.current?.setMinimapCanvas(canvas);
  }, []);

  const cycleMinimapZoom = useCallback(() => {
    setZoomIdx((prev) => {
      const next = (prev + 1) % MINIMAP_ZOOMS.length;
      engineRef.current?.setMinimapRadius(MINIMAP_ZOOMS[next]);
      return next;
    });
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new GameEngine(el, (snap) => {
      setHud(snap);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const getIcon = useCallback((id: AnyItemId): string => {
    return engineRef.current?.getItemIcon(id) ?? '';
  }, []);

  const countItem = useCallback((id: AnyItemId): number => {
    return engineRef.current?.countItem(id) ?? 0;
  }, []);

  const isDaytime = Math.sin(hud.timeOfDay * Math.PI * 2) > -0.1;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#182228]">
      {/* Isolated WebGL canvas host — React state updates never unmount or re-render this node */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Subtle underwater tint (compositor opacity only, no backdrop-filter) */}
      {hud.underwater && hud.phase === 'playing' && (
        <div className="fixed inset-0 z-10 pointer-events-none bg-[#175587]/42" />
      )}

      {/* Damage vignette flash */}
      {hud.hurtFlash > 0.02 && (
        <div
          className="fixed inset-0 z-10 pointer-events-none"
          style={{
            background: `radial-gradient(circle, transparent 48%, rgba(196, 36, 36, ${hud.hurtFlash * 0.55}) 100%)`,
          }}
        />
      )}

      {/* TITLE SCREEN OVERLAY */}
      {hud.phase === 'title' && (
        <div className="fixed inset-0 z-20 flex flex-col justify-between items-center py-10 px-6 pointer-events-none">
          {/* Calm sky gradient scrim for effortless legibility */}
          <div
            className="absolute inset-x-0 top-0 h-[44vh] pointer-events-none"
            style={{
              background: 'linear-gradient(180deg, rgba(16, 26, 36, 0.52) 0%, rgba(16, 26, 36, 0) 100%)',
            }}
          />

          <div className="relative flex flex-col items-center gap-4 mt-4">
            <TitleEmblem />
          </div>

          <div className="relative flex flex-col items-center gap-4 pointer-events-auto mb-4">
            {/* Mode segmented toggle */}
            <div className="flex items-center gap-1 p-1 rounded bg-[#181512]/80 border border-[#4a4136]">
              <button
                onClick={() => setSelectedTitleMode('survival')}
                className={`px-4 py-1.5 text-sm font-medium rounded cursor-pointer transition-colors whitespace-nowrap ${
                  selectedTitleMode === 'survival'
                    ? 'bg-[#5c9839] text-white'
                    : 'text-[#cfc5b5] hover:text-white'
                }`}
              >
                Survival
              </button>
              <button
                onClick={() => setSelectedTitleMode('creative')}
                className={`px-4 py-1.5 text-sm font-medium rounded cursor-pointer transition-colors whitespace-nowrap ${
                  selectedTitleMode === 'creative'
                    ? 'bg-[#5c9839] text-white'
                    : 'text-[#cfc5b5] hover:text-white'
                }`}
              >
                Creative
              </button>
            </div>

            <button
              onClick={() => engineRef.current?.startGame(selectedTitleMode)}
              className="voxel-btn-primary px-14 py-3.5 rounded font-display text-2xl tracking-wide text-white cursor-pointer"
            >
              Play
            </button>

            <p className="text-xs sm:text-sm text-[#f4eee0]/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] text-center">
              WASD Move · Click Mine · Right-Click Place · E Craft · Esc Pause
            </p>
          </div>
        </div>
      )}

      {/* ACTIVE PLAYING HUD (low-occlusion, pointer-events-none wrapper) */}
      {hud.phase === 'playing' && (
        <div className="fixed inset-0 z-20 pointer-events-none">
          {/* Top-left quiet world info */}
          <div className="absolute top-3.5 left-4 flex items-center gap-2.5 text-xs font-medium text-[#f6f1e5] drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] tabular-nums">
            <span className="flex items-center gap-1">
              {isDaytime ? <Sun className="w-3.5 h-3.5 text-[#ffd56b]" /> : <Moon className="w-3.5 h-3.5 text-[#b5ccff]" />}
              Day {hud.dayNumber} ({getTimePhaseLabel(hud.timeOfDay)})
            </span>
            {hud.weather !== 'clear' && (
              <>
                <span aria-hidden="true" className="opacity-60">
                  ·
                </span>
                <span className="flex items-center gap-1 text-[#dcecff]">
                  {hud.weather === 'storm' ? (
                    <CloudLightning className="w-3.5 h-3.5 text-[#ffe17d]" />
                  ) : hud.weather === 'snow' || hud.weatherLabel === 'Snow' || hud.weatherLabel === 'Blizzard' ? (
                    <Snowflake className="w-3.5 h-3.5 text-[#d9f0ff]" />
                  ) : (
                    <CloudRain className="w-3.5 h-3.5 text-[#9fd0ff]" />
                  )}
                  {hud.weatherLabel}
                </span>
              </>
            )}
            {hud.flying && (
              <>
                <span aria-hidden="true" className="opacity-60">
                  ·
                </span>
                <span className="text-[#ffe082]">Flying</span>
              </>
            )}
          </div>

          {/* Top-right compact functional actions + radar minimap */}
          <div className="absolute top-3 right-3.5 flex flex-col items-end gap-2">
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <button
                onClick={() => engineRef.current?.toggleInventory()}
                className="voxel-btn-secondary flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium text-[#f3eee2] cursor-pointer"
                title="Crafting & Blocks (E)"
              >
                <Hammer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Craft</span>
              </button>
              <button
                onClick={() => engineRef.current?.toggleThirdPerson()}
                className="voxel-btn-secondary p-1.5 rounded text-[#f3eee2] cursor-pointer"
                title="Switch Camera (V)"
                aria-label="Switch Camera"
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                onClick={() => engineRef.current?.toggleMute()}
                className="voxel-btn-secondary p-1.5 rounded text-[#f3eee2] cursor-pointer"
                title={hud.muted ? 'Unmute (M)' : 'Mute (M)'}
                aria-label="Toggle Sound"
              >
                {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => engineRef.current?.pauseGame()}
                className="voxel-btn-secondary p-1.5 rounded text-[#f3eee2] cursor-pointer"
                title="Pause (Esc)"
                aria-label="Pause"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>

            <Minimap
              coords={hud.coords}
              facing={hud.facing}
              zoomRadius={MINIMAP_ZOOMS[zoomIdx]}
              onAttachCanvas={attachMinimap}
              onCycleZoom={cycleMinimapZoom}
            />
          </div>

          {/* Center Crosshair */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-2">
            <svg
              viewBox="0 0 24 24"
              className={`w-6 h-6 transition-transform duration-75 ${
                hud.targetBlockName ? 'scale-110' : 'scale-95 opacity-80'
              }`}
              aria-hidden="true"
            >
              <path
                d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5z"
                fill="rgba(255,255,255,0.92)"
                stroke="rgba(16,16,16,0.75)"
                strokeWidth="1"
              />
            </svg>
            {hud.breakingProgress > 0.04 && hud.mode === 'survival' && (
              <div className="w-16 h-1.5 rounded-full bg-black/60 overflow-hidden border border-white/25">
                <div
                  className="h-full bg-[#f4c868]"
                  style={{ width: `${Math.min(100, Math.round(hud.breakingProgress * 100))}%` }}
                />
              </div>
            )}
          </div>

          {/* Gentle hint when not pointer-locked */}
          {!hud.pointerLocked && (
            <div className="absolute bottom-28 left-1/2 -translate-x-1/2 text-xs text-[#f6f1e5]/85 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] whitespace-nowrap">
              Click canvas to lock cursor · Drag or Arrow keys to look
            </div>
          )}

          {/* Bottom-center Survival bars + 9-slot Hotbar */}
          <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5">
            {/* Active item toast (reserved slot prevents hotbar jump) */}
            <div className="h-6 flex items-center justify-center pointer-events-none">
              {hud.itemToast && (
                <div
                  key={hud.itemToastSeq}
                  className="item-toast-anim px-2.5 py-0.5 rounded bg-[#181512]/82 border border-[#4a4136]/80 text-xs font-medium text-[#fff5da] whitespace-nowrap"
                >
                  {hud.itemToast}
                </div>
              )}
            </div>

            {/* Health & Hunger (Survival only) */}
            {hud.mode === 'survival' && (
              <div className="flex items-center justify-between w-full px-0.5 gap-6">
                <div className="flex items-center gap-0.5" aria-label={`Health ${hud.health} of ${hud.maxHealth}`}>
                  {Array.from({ length: 10 }).map((_, i) => {
                    const val = hud.health - i * 2;
                    return <HeartIcon key={i} state={val >= 2 ? 'full' : val === 1 ? 'half' : 'empty'} />;
                  })}
                </div>
                <div className="flex items-center gap-0.5" aria-label={`Hunger ${hud.hunger} of ${hud.maxHunger}`}>
                  {Array.from({ length: 10 }).map((_, i) => {
                    const val = hud.hunger - i * 2;
                    return <HungerIcon key={i} state={val >= 2 ? 'full' : val === 1 ? 'half' : 'empty'} />;
                  })}
                </div>
              </div>
            )}

            {/* 9-slot Hotbar */}
            <div className="flex items-center gap-1 p-1 rounded voxel-panel pointer-events-auto">
              {hud.hotbar.map((slot, i) => (
                <button
                  key={i}
                  onClick={() => engineRef.current?.selectSlot(i)}
                  className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded flex items-center justify-center cursor-pointer transition-transform ${
                    i === hud.selectedSlot ? 'voxel-slot-active scale-[1.05]' : 'voxel-slot hover:border-[#8c7f6d]'
                  }`}
                  title={slot ? getItemName(slot.id) : `Slot ${i + 1}`}
                >
                  {slot && (
                    <>
                      <img src={getIcon(slot.id)} alt={getItemName(slot.id)} className="w-8 h-8 pixel-art" />
                      {hud.mode === 'survival' && slot.count > 1 && (
                        <span className="absolute bottom-0.5 right-1 text-[11px] font-bold tabular-nums text-white drop-shadow-[0_1px_1px_#000]">
                          {slot.count}
                        </span>
                      )}
                    </>
                  )}
                  <span className="absolute top-0.5 left-1 text-[9px] text-[#a79c8c] tabular-nums">{i + 1}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* INVENTORY / CRAFTING MODAL */}
      {hud.phase === 'inventory' && (
        <InventoryModal
          hud={hud}
          getIcon={getIcon}
          countItem={countItem}
          onCraft={(r) => engineRef.current?.craftRecipe(r) ?? false}
          onEquipCreative={(id) => engineRef.current?.equipCreativeBlock(id)}
          onEquipCreativeItem={(id) => engineRef.current?.equipCreativeItem(id)}
          onSwapBag={(idx) => engineRef.current?.swapBagToHotbar(idx)}
          onSelectHotbar={(idx) => engineRef.current?.selectSlot(idx)}
          onClose={() => engineRef.current?.toggleInventory()}
        />
      )}

      {/* PAUSE MODAL */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4 pointer-events-auto">
          <div className="voxel-panel w-full max-w-[380px] rounded-md p-6 flex flex-col gap-4">
            <div className="text-center">
              <h2 className="font-display text-3xl text-[#f7e7c4] tracking-wide">Paused</h2>
              <p className="text-xs text-[#b5a998] mt-1 tabular-nums">
                Seed {hud.seed} · Mined {hud.blocksMined} · Placed {hud.blocksPlaced}
              </p>
            </div>

            <button
              onClick={() => engineRef.current?.resumeGame()}
              className="voxel-btn-primary w-full py-2.5 rounded font-display text-xl text-white cursor-pointer"
            >
              Resume
            </button>

            {/* Mode Switch */}
            <div className="flex items-center gap-1 p-1 rounded bg-[#14110f] border border-[#3a332a]">
              <button
                onClick={() => engineRef.current?.setMode('survival')}
                className={`flex-1 py-1.5 text-xs font-medium rounded cursor-pointer ${
                  hud.mode === 'survival' ? 'bg-[#5c9839] text-white' : 'text-[#b5a998] hover:text-white'
                }`}
              >
                Survival
              </button>
              <button
                onClick={() => engineRef.current?.setMode('creative')}
                className={`flex-1 py-1.5 text-xs font-medium rounded cursor-pointer ${
                  hud.mode === 'creative' ? 'bg-[#5c9839] text-white' : 'text-[#b5a998] hover:text-white'
                }`}
              >
                Creative
              </button>
            </div>

            {/* Time of Day quick controls */}
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: 'Dawn', t: 0.03, icon: Sunrise },
                { label: 'Noon', t: 0.25, icon: Sun },
                { label: 'Dusk', t: 0.48, icon: Sunset },
                { label: 'Night', t: 0.75, icon: Moon },
              ].map(({ label, t, icon: Icon }) => (
                <button
                  key={label}
                  onClick={() => engineRef.current?.setTimePreset(t)}
                  className="voxel-btn-secondary flex flex-col items-center gap-1 py-2 rounded text-[11px] text-[#e7dfd1] cursor-pointer"
                >
                  <Icon className="w-3.5 h-3.5 text-[#f4c868]" />
                  {label}
                </button>
              ))}
            </div>

            {/* Weather controls */}
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { label: 'Clear', w: 'clear', icon: Sun },
                  { label: 'Rain', w: 'rain', icon: CloudRain },
                  { label: 'Storm', w: 'storm', icon: CloudLightning },
                  { label: 'Snow', w: 'snow', icon: Snowflake },
                ] as Array<{ label: string; w: WeatherType; icon: React.FC<{ className?: string }> }>
              ).map(({ label, w, icon: Icon }) => {
                const active = hud.weather === w;
                return (
                  <button
                    key={w}
                    onClick={() => engineRef.current?.setWeather(w)}
                    className={`flex flex-col items-center gap-1 py-2 rounded text-[11px] cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#3d6b8f] border border-[#8fd0ff] text-white'
                        : 'voxel-btn-secondary text-[#e7dfd1]'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#e3f4ff]' : 'text-[#9fd0ff]'}`} />
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => engineRef.current?.respawnPlayer()}
                className="voxel-btn-secondary flex items-center justify-center gap-1.5 py-2 rounded text-xs font-medium text-[#e7dfd1] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Respawn
              </button>
              <button
                onClick={() => engineRef.current?.newWorld()}
                className="voxel-btn-secondary flex items-center justify-center gap-1.5 py-2 rounded text-xs font-medium text-[#e7dfd1] cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                New World
              </button>
            </div>

            <button
              onClick={() => engineRef.current?.returnToTitle()}
              className="text-xs text-[#b5a998] hover:text-white pt-1 cursor-pointer"
            >
              Return to Title
            </button>

            <div className="border-t border-[#42392f] pt-3 text-[11px] text-[#a69b8b] leading-relaxed text-center">
              WASD Move · Space Jump · Double-Space Fly (Creative) · Shift Sprint · Q/Right-Click Place · V Camera
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER MODAL */}
      {hud.phase === 'gameover' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#2a0c0c]/70 p-4 pointer-events-auto">
          <div className="voxel-panel w-full max-w-[340px] rounded-md p-6 text-center flex flex-col gap-4">
            <h2 className="font-display text-3xl text-[#f28b82]">You Fell</h2>
            <p className="text-xs text-[#c9bfb0] tabular-nums">
              Day {hud.dayNumber} · Mined {hud.blocksMined} · Placed {hud.blocksPlaced}
            </p>
            <button
              onClick={() => engineRef.current?.respawnPlayer()}
              className="voxel-btn-primary w-full py-2.5 rounded font-display text-xl text-white cursor-pointer"
            >
              Respawn at Camp
            </button>
            <button
              onClick={() => engineRef.current?.newWorld()}
              className="voxel-btn-secondary w-full py-2 rounded text-sm font-medium text-[#e7dfd1] cursor-pointer"
            >
              New World
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
