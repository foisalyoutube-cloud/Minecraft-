import React, { useState } from 'react';
import { X, Hammer, Layers, Sparkles, Search } from 'lucide-react';
import { AnyItemId, BlockCategory, BlockId, HudSnapshot, ItemCategory, ItemId, Recipe } from '../game/types';
import { RECIPES, getCreativeItems, getCreativePalette, getItemName } from '../game/blocks';

interface InventoryModalProps {
  hud: HudSnapshot;
  getIcon: (id: AnyItemId) => string;
  countItem: (id: AnyItemId) => number;
  onCraft: (recipe: Recipe) => boolean;
  onEquipCreative: (id: BlockId) => void;
  onEquipCreativeItem: (id: ItemId) => void;
  onSwapBag: (bagIndex: number) => void;
  onSelectHotbar: (slot: number) => void;
  onClose: () => void;
}

const CREATIVE_CATEGORIES: ReadonlyArray<'All' | BlockCategory> = [
  'All',
  'Terrain',
  'Wood',
  'Stone',
  'Ores',
  'Wool',
  'Nether',
  'Decor',
  'Light',
  'Nature',
];

const ITEM_CATEGORIES: ReadonlyArray<'All' | ItemCategory> = [
  'All',
  'Materials',
  'Tools',
  'Weapons',
  'Food',
  'Armor',
  'Utility',
];

const RECIPE_CATEGORIES: ReadonlyArray<'All' | Recipe['category']> = [
  'All',
  'Basics',
  'Tools',
  'Building',
  'Decor',
  'Food',
];

export const InventoryModal: React.FC<InventoryModalProps> = ({
  hud,
  getIcon,
  countItem,
  onCraft,
  onEquipCreative,
  onEquipCreativeItem,
  onSwapBag,
  onSelectHotbar,
  onClose,
}) => {
  const [creativeCat, setCreativeCat] = useState<'All' | BlockCategory>('All');
  const [itemCat, setItemCat] = useState<'All' | ItemCategory>('All');
  const [recipeCat, setRecipeCat] = useState<'All' | Recipe['category']>('All');
  const [tab, setTab] = useState<'craft' | 'blocks' | 'items'>(hud.mode === 'creative' ? 'blocks' : 'craft');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const palette = getCreativePalette().filter(
    (b) => (creativeCat === 'All' || b.category === creativeCat) && (!q || b.name.toLowerCase().includes(q))
  );
  const items = getCreativeItems().filter(
    (it) => (itemCat === 'All' || it.category === itemCat) && (!q || it.name.toLowerCase().includes(q))
  );
  const recipes = RECIPES.filter(
    (r) =>
      (recipeCat === 'All' || r.category === recipeCat) &&
      (!q || r.name.toLowerCase().includes(q) || r.ingredients.some((i) => getItemName(i.id).toLowerCase().includes(q)))
  );

  const heading = tab === 'craft' ? 'Crafting Bench' : tab === 'blocks' ? 'Block Palette' : 'Items & Gear';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4 pointer-events-auto">
      <div className="voxel-panel w-full max-w-[820px] max-h-[88vh] flex flex-col rounded-md overflow-hidden text-[#f3eee2]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#4a4136] bg-[#1e1a16]">
          <div className="flex items-center gap-4 flex-wrap">
            <h2 className="font-display text-2xl tracking-wide text-[#f7e7c4]">{heading}</h2>
            <div className="flex items-center gap-1 bg-[#14110f] p-1 rounded border border-[#3a332a]">
              <button
                onClick={() => setTab('craft')}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded whitespace-nowrap cursor-pointer transition-colors ${
                  tab === 'craft' ? 'bg-[#4f4438] text-[#f8e7bf]' : 'text-[#a89e90] hover:text-[#f3eee2]'
                }`}
              >
                <Hammer className="w-3.5 h-3.5" />
                Crafting
              </button>
              <button
                onClick={() => setTab('blocks')}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded whitespace-nowrap cursor-pointer transition-colors ${
                  tab === 'blocks' ? 'bg-[#4f4438] text-[#f8e7bf]' : 'text-[#a89e90] hover:text-[#f3eee2]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Blocks
              </button>
              <button
                onClick={() => setTab('items')}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded whitespace-nowrap cursor-pointer transition-colors ${
                  tab === 'items' ? 'bg-[#4f4438] text-[#f8e7bf]' : 'text-[#a89e90] hover:text-[#f3eee2]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Items
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8f8577] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                className="w-36 sm:w-44 pl-8 pr-2.5 py-1 rounded bg-[#14110f] border border-[#3a332a] text-xs text-[#f3eee2] placeholder-[#7f7568] focus:outline-none focus:border-[#f4c868]"
              />
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded text-[#b9ae9e] hover:text-white hover:bg-[#3a3229] cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'craft' && (
            <>
              <div className="flex items-center gap-1.5 flex-wrap">
                {RECIPE_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => setRecipeCat(c)}
                    className={`px-3 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                      recipeCat === c
                        ? 'bg-[#63a13b] text-white'
                        : 'bg-[#2c2621] text-[#b9ae9e] hover:bg-[#3b332c]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              {recipes.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#9b9182]">No recipes match &ldquo;{query}&rdquo;</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {recipes.map((recipe) => {
                    const canAfford =
                      hud.mode === 'creative' ||
                      recipe.ingredients.every((ing) => countItem(ing.id) >= ing.count);

                    return (
                      <button
                        key={recipe.id}
                        onClick={() => canAfford && onCraft(recipe)}
                        disabled={!canAfford}
                        className={`flex items-center gap-3 p-2.5 rounded border text-left transition-colors ${
                          canAfford
                            ? 'bg-[#2b2520] border-[#52483c] hover:bg-[#383028] hover:border-[#f4c868] cursor-pointer'
                            : 'bg-[#1c1916] border-[#312b24] opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <div className="w-11 h-11 voxel-slot rounded flex items-center justify-center shrink-0 relative">
                          <img
                            src={getIcon(recipe.output.id)}
                            alt={recipe.name}
                            className="w-8 h-8 pixel-art"
                          />
                          {recipe.output.count > 1 && (
                            <span className="absolute bottom-0.5 right-1 text-[11px] font-bold tabular-nums text-white drop-shadow-[0_1px_1px_#000]">
                              {recipe.output.count}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-[#f5eedf] truncate">
                            {recipe.name}
                          </div>
                          <div className="text-[11px] text-[#b5a998] truncate">
                            {recipe.ingredients.map((ing, i) => {
                              const owned = countItem(ing.id);
                              const ok = hud.mode === 'creative' || owned >= ing.count;
                              return (
                                <span key={ing.id} className={ok ? 'text-[#9bd474]' : 'text-[#df7c72]'}>
                                  {i > 0 ? ' · ' : ''}
                                  {ing.count} {getItemName(ing.id)}
                                  {hud.mode === 'survival' ? ` (${owned})` : ''}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'blocks' && (
            <>
              <div className="flex items-center gap-1.5 flex-wrap">
                {CREATIVE_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCreativeCat(c)}
                    className={`px-3 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                      creativeCat === c
                        ? 'bg-[#63a13b] text-white'
                        : 'bg-[#2c2621] text-[#b9ae9e] hover:bg-[#3b332c]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
                <span className="ml-auto text-[11px] text-[#8f8577] tabular-nums">
                  {palette.length} blocks
                </span>
              </div>
              {palette.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#9b9182]">No blocks match &ldquo;{query}&rdquo;</div>
              ) : (
                <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-8 gap-2">
                  {palette.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => onEquipCreative(b.id)}
                      title={b.name}
                      className="group flex flex-col items-center gap-1 p-2 rounded voxel-slot hover:border-[#f4c868] hover:bg-[#3f372e] cursor-pointer"
                    >
                      <img src={getIcon(b.id)} alt={b.name} className="w-9 h-9 pixel-art group-hover:scale-105 transition-transform" />
                      <span className="text-[10px] text-[#c9bfb0] truncate w-full text-center">
                        {b.name.replace(' Block', '')}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'items' && (
            <>
              <div className="flex items-center gap-1.5 flex-wrap">
                {ITEM_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => setItemCat(c)}
                    className={`px-3 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                      itemCat === c
                        ? 'bg-[#63a13b] text-white'
                        : 'bg-[#2c2621] text-[#b9ae9e] hover:bg-[#3b332c]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
                <span className="ml-auto text-[11px] text-[#8f8577] tabular-nums">
                  {items.length} items
                </span>
              </div>
              {items.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#9b9182]">No items match &ldquo;{query}&rdquo;</div>
              ) : (
                <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-8 gap-2">
                  {items.map((it) => (
                    <button
                      key={it.id}
                      onClick={() => onEquipCreativeItem(it.id)}
                      title={`${it.name} (Stack ${it.stackMax})`}
                      className="group flex flex-col items-center gap-1 p-2 rounded voxel-slot hover:border-[#f4c868] hover:bg-[#3f372e] cursor-pointer"
                    >
                      <img src={getIcon(it.id)} alt={it.name} className="w-9 h-9 pixel-art group-hover:scale-105 transition-transform" />
                      <span className="text-[10px] text-[#c9bfb0] truncate w-full text-center">
                        {it.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Bag slots */}
          <div className="pt-3 border-t border-[#42392f]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#b9ae9e]">
                Backpack — click any item to swap with active hotbar slot
              </span>
            </div>
            <div className="grid grid-cols-9 gap-1.5">
              {hud.bag.map((slot, i) => (
                <button
                  key={i}
                  onClick={() => onSwapBag(i)}
                  className="aspect-square voxel-slot rounded flex items-center justify-center relative hover:border-[#f4c868] cursor-pointer"
                  title={slot ? getItemName(slot.id) : 'Empty slot'}
                >
                  {slot && (
                    <>
                      <img src={getIcon(slot.id)} alt={getItemName(slot.id)} className="w-8 h-8 pixel-art" />
                      {slot.count > 1 && (
                        <span className="absolute bottom-0.5 right-1 text-[11px] font-bold tabular-nums text-white drop-shadow-[0_1px_1px_#000]">
                          {slot.count}
                        </span>
                      )}
                    </>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Hotbar mirror */}
          <div>
            <div className="text-xs font-medium text-[#b9ae9e] mb-2">Active Hotbar</div>
            <div className="grid grid-cols-9 gap-1.5">
              {hud.hotbar.map((slot, i) => (
                <button
                  key={i}
                  onClick={() => onSelectHotbar(i)}
                  className={`aspect-square rounded flex items-center justify-center relative cursor-pointer ${
                    i === hud.selectedSlot ? 'voxel-slot-active' : 'voxel-slot hover:border-[#8e7f6b]'
                  }`}
                  title={slot ? getItemName(slot.id) : `Slot ${i + 1}`}
                >
                  {slot && (
                    <>
                      <img src={getIcon(slot.id)} alt={getItemName(slot.id)} className="w-8 h-8 pixel-art" />
                      {slot.count > 1 && (
                        <span className="absolute bottom-0.5 right-1 text-[11px] font-bold tabular-nums text-white drop-shadow-[0_1px_1px_#000]">
                          {slot.count}
                        </span>
                      )}
                    </>
                  )}
                  <span className="absolute top-0.5 left-1 text-[9px] text-[#9b9182] tabular-nums">{i + 1}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
