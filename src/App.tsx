import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  ChevronRight,
  GripVertical,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  CLOTHING_ITEMS,
  COLOR_MAP,
  EMPTY_OUTFIT,
  getAssetUrl,
  ITEM_MAP,
  OCCASION_MAP,
  OCCASIONS,
} from './data/customizerData';
import {
  calculateOutfitScore,
  getActiveItemColorOptions,
  getMatchingRecommendations,
  styleRemainingOutfit,
} from './engine/matchingEngine';
import type {
  ClothingItem,
  OccasionTheme,
  OutfitArea,
  OutfitState,
  SavedCustomLook,
} from './types/customizer';
import { ModelCanvas, STUDIO_THEMES } from './components/ModelCanvas';

const AREA_LIST: OutfitArea[] = ['head', 'top', 'bottom', 'shoes', 'watch', 'bag'];

const AREA_LABELS: Record<OutfitArea, string> = {
  head: 'Head',
  top: 'Top',
  bottom: 'Bottom',
  shoes: 'Shoes',
  watch: 'Watch',
  bag: 'Bag',
};

/** Focus framing per body region so 896x1200 transparent PNG assets render cleanly in compact tiles */
const THUMB_VIEW: Record<OutfitArea, { scale: number; origin: string }> = {
  head: { scale: 4.1, origin: '50% 9.5%' },
  top: { scale: 2.2, origin: '50% 34%' },
  bottom: { scale: 1.9, origin: '50% 68%' },
  shoes: { scale: 3.4, origin: '50% 93%' },
  watch: { scale: 7.0, origin: '63.8% 50.5%' },
  bag: { scale: 2.9, origin: '33% 68%' },
};

const SAVED_KEY = 'fitmatch_custom_looks_v3';

export default function App() {
  const [occasion, setOccasion] = useState<OccasionTheme>('Office');
  const [activeArea, setActiveArea] = useState<OutfitArea>('top');
  const [leftView, setLeftView] = useState<'overview' | 'items'>('overview');
  const [mobilePanel, setMobilePanel] = useState<'studio' | 'pieces' | 'colors'>('studio');
  const [expandedCats, setExpandedCats] = useState<Partial<Record<OutfitArea, boolean>>>({});
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);

  const [outfit, setOutfit] = useState<OutfitState>(() => OCCASION_MAP['Office'].defaultOutfit);
  const [draggedArea, setDraggedArea] = useState<OutfitArea | null>(null);
  const [dropWarning, setDropWarning] = useState<string | null>(null);
  const [styledFeedback, setStyledFeedback] = useState(false);

  const [savedLooks, setSavedLooks] = useState<SavedCustomLook[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_KEY);
      return raw ? (JSON.parse(raw) as SavedCustomLook[]) : [];
    } catch {
      return [];
    }
  });
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(savedLooks));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedLooks]);

  const occConfig = OCCASION_MAP[occasion];
  const studioTheme = STUDIO_THEMES[occasion];
  const outfitScore = calculateOutfitScore(outfit, occasion);
  const activeItemColorOptions = getActiveItemColorOptions(activeArea, outfit, occasion);
  const completeLook = getMatchingRecommendations(outfit, {
    activeArea,
    occasion,
    maxPerCategory: 8,
  });

  const activePaletteEntries = AREA_LIST.flatMap((area) => {
    const sel = outfit[area];
    const item = ITEM_MAP[sel.itemId];
    const color = COLOR_MAP[sel.colorId];
    if (!item || item.isNoneOption || !color) return [];
    return [{ area, color }];
  });

  const areaItems = CLOTHING_ITEMS.filter((item) => item.area === activeArea);
  const draggableItems = areaItems.filter((item) => !item.isNoneOption);
  const noneItem = areaItems.find((item) => item.isNoneOption);

  const handleOccasionChange = (nextOcc: OccasionTheme) => {
    setOccasion(nextOcc);
    setOutfit(OCCASION_MAP[nextOcc].defaultOutfit);
    setActiveArea('top');
    setDropWarning(null);
  };

  const handleSelectAreaFromCanvas = (area: OutfitArea) => {
    setActiveArea(area);
    setLeftView('items');
  };

  const applyItemSelection = (area: OutfitArea, item: ClothingItem, preferredColorId?: string) => {
    setOutfit((prev) => {
      const currentColor = preferredColorId ?? prev[area].colorId;
      const nextColor = item.supportedColors.includes(currentColor)
        ? currentColor
        : item.supportedColors[0];

      return {
        ...prev,
        [area]: {
          itemId: item.id,
          colorId: nextColor,
        },
      };
    });
    setActiveArea(area);
  };

  const applyCategoryColorRecommendation = (
    category: OutfitArea,
    targetItemId: string,
    colorId: string,
  ) => {
    const targetItem = ITEM_MAP[targetItemId];
    if (!targetItem || targetItem.isNoneOption) return;
    const nextColor = targetItem.supportedColors.includes(colorId)
      ? colorId
      : targetItem.supportedColors[0];

    setOutfit((prev) => ({
      ...prev,
      [category]: {
        itemId: targetItem.id,
        colorId: nextColor,
      },
    }));
  };

  const handleDropPiece = (targetArea: OutfitArea, itemId: string, colorId?: string): boolean => {
    setDraggedArea(null);
    const item = ITEM_MAP[itemId];
    if (!item) return false;

    if (item.area !== targetArea) {
      setDropWarning(`${item.name} belongs in the ${AREA_LABELS[item.area]} area`);
      setTimeout(() => setDropWarning(null), 2400);
      return false;
    }

    setDropWarning(null);
    applyItemSelection(targetArea, item, colorId);
    return true;
  };

  const handleStyleMyLook = () => {
    setOutfit((prev) => styleRemainingOutfit(activeArea, prev, occasion));
    setStyledFeedback(true);
    setTimeout(() => setStyledFeedback(false), 1800);
  };

  const handleResetLook = () => {
    setOutfit(EMPTY_OUTFIT);
    setDropWarning(null);
  };

  const handleSaveLook = () => {
    const topItem = ITEM_MAP[outfit.top.itemId];
    const bottomItem = ITEM_MAP[outfit.bottom.itemId];
    const topCol = COLOR_MAP[outfit.top.colorId];
    const botCol = COLOR_MAP[outfit.bottom.colorId];

    const topLabel = topItem?.isNoneOption ? 'Base' : `${topCol?.name ?? ''} ${topItem?.name ?? ''}`.trim();
    const botLabel = bottomItem?.isNoneOption ? '' : ` · ${botCol?.name ?? ''} ${bottomItem?.name ?? ''}`.trim();
    const title = `${occasion} — ${topLabel}${botLabel}`;

    const newLook: SavedCustomLook = {
      id: `look-${Date.now()}`,
      title,
      occasion,
      outfit,
      score: outfitScore.score,
      createdAt: new Date().toISOString(),
    };

    setSavedLooks((prev) => [newLook, ...prev].slice(0, 12));
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handleDeleteSaved = (id: string) => {
    setSavedLooks((prev) => prev.filter((look) => look.id !== id));
  };

  const activeSelection = outfit[activeArea];
  const activeItem = ITEM_MAP[activeSelection.itemId];
  const activeColor = COLOR_MAP[activeSelection.colorId];

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#F6F5F1] text-[#141413] flex flex-col">
      {/* COMPACT HEADER (3-zone contract: wordmark — nav links — primary action) */}
      <header className="h-12 shrink-0 bg-[#F6F5F1] border-b border-[#141413]/8 px-4 lg:px-6 flex items-center justify-between gap-8">
        <a
          href="#studio"
          className="font-display text-base font-bold tracking-tight text-[#141413] whitespace-nowrap shrink-0"
        >
          FitMatch
        </a>

        <nav
          aria-label="Studio navigation"
          className="hidden md:flex items-center gap-6 text-xs font-medium text-[#57544D]"
        >
          <button
            type="button"
            onClick={() => {
              setLeftView('overview');
              setMobilePanel('pieces');
            }}
            className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Outfit Pieces
          </button>
          <button
            type="button"
            onClick={() => setMobilePanel('studio')}
            className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Your Look
          </button>
          <button
            type="button"
            onClick={() => setSavedDrawerOpen(true)}
            className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Saved Looks{savedLooks.length > 0 ? ` (${savedLooks.length})` : ''}
          </button>
        </nav>

        <button
          type="button"
          onClick={handleSaveLook}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#141413] text-white hover:bg-[#2B2B29] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Bookmark className="w-3.5 h-3.5" />
          <span>{savedToast ? 'Saved' : 'Save Look'}</span>
        </button>
      </header>

      {/* COMPACT OCCASION BAR */}
      <section
        aria-label="Occasion selector"
        className="shrink-0 bg-white border-b border-[#141413]/8 px-4 lg:px-6 py-2 flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="text-[11px] font-medium text-[#6B6860] mr-1.5 shrink-0">
            Occasion
          </span>
          {OCCASIONS.map((occ) => {
            const selected = occ.id === occasion;
            return (
              <button
                key={occ.id}
                type="button"
                onClick={() => handleOccasionChange(occ.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.04em] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selected
                    ? 'bg-[#141413] text-white border-[#141413]'
                    : 'bg-[#FAF9F7] text-[#57544D] border-[#141413]/10 hover:border-[#141413]/25 hover:text-[#141413]'
                }`}
              >
                {occ.name}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-[#6B6860] hidden lg:block whitespace-nowrap shrink-0">
          Build your look. Match your colors.
        </p>
      </section>

      {/* MOBILE / TABLET PANEL TABS (< 1024px) */}
      <div className="lg:hidden shrink-0 bg-[#FAF9F7] border-b border-[#141413]/8 px-4 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-[#EFECE6] p-0.5 rounded-lg">
          {(
            [
              ['studio', 'Your Look'],
              ['pieces', 'Outfit Pieces'],
              ['colors', 'Complete Look'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMobilePanel(key)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                mobilePanel === key
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#57544D]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setSavedDrawerOpen(true)}
          className="text-xs font-medium text-[#57544D] hover:text-[#141413] whitespace-nowrap cursor-pointer"
        >
          Saved ({savedLooks.length})
        </button>
      </div>

      {/* MAIN 3-COLUMN SINGLE-VIEWPORT FASHION STUDIO (27% / 43% / 30%) */}
      <main
        id="studio"
        className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[27%_43%_30%]"
      >
        {/* LEFT PANEL: OUTFIT PIECES (~27%) */}
        <aside
          aria-label="Outfit Pieces"
          className={`${
            mobilePanel === 'pieces' ? 'flex' : 'hidden'
          } lg:flex flex-col h-full min-h-0 bg-[#FAF9F7] lg:border-r border-[#141413]/8`}
        >
          {/* Left Panel Header */}
          <div className="px-4 py-3 border-b border-[#141413]/8 flex items-center justify-between gap-2 shrink-0">
            {leftView === 'overview' ? (
              <>
                <h2 className="font-display text-xs font-bold uppercase tracking-[0.07em] text-[#141413]">
                  Outfit Pieces
                </h2>
                <span className="text-[11px] text-[#6B6860]">Select category</span>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setLeftView('overview')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413] hover:text-[#57544D] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>All Pieces</span>
                </button>
                <span className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#6B6860]">
                  {AREA_LABELS[activeArea]}
                </span>
              </>
            )}
          </div>

          {/* Left Panel Body (Internal scroll only when needed) */}
          <div className="flex-1 min-h-0 overflow-y-auto studio-scroll px-4 py-3">
            {leftView === 'overview' ? (
              <div className="space-y-2">
                {AREA_LIST.map((area) => {
                  const sel = outfit[area];
                  const item = ITEM_MAP[sel.itemId];
                  const col = COLOR_MAP[sel.colorId];
                  const isSelected = activeArea === area;
                  const isNone = Boolean(item?.isNoneOption);
                  const thumbUrl = !isNone ? getAssetUrl(sel.itemId, sel.colorId) : null;
                  const thumbStyle = THUMB_VIEW[area];

                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => {
                        setActiveArea(area);
                        setLeftView('items');
                      }}
                      className={`w-full text-left rounded-lg px-2.5 py-2 border transition-colors flex items-center justify-between gap-2.5 cursor-pointer ${
                        isSelected
                          ? 'bg-white border-[#141413]'
                          : 'bg-white/60 border-[#141413]/8 hover:border-[#141413]/25 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-md bg-[#EAE8E2] overflow-hidden shrink-0 flex items-center justify-center">
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={item?.name ?? area}
                              className="w-full h-full object-contain pointer-events-none"
                              style={{
                                transform: `scale(${thumbStyle.scale})`,
                                transformOrigin: thumbStyle.origin,
                              }}
                              referrerPolicy="no-referrer"
                              draggable={false}
                            />
                          ) : (
                            <span className="text-[10px] text-[#75726B]">—</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-[#75726B] block">
                            {AREA_LABELS[area]}
                          </span>
                          <p className="text-xs font-semibold text-[#141413] truncate">
                            {isNone ? 'None' : item?.name}
                          </p>
                          {!isNone && col && (
                            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#57544D] mt-0.5">
                              <span
                                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                  col.needsBorder ? 'border border-[#141413]/25' : ''
                                }`}
                                style={{ backgroundColor: col.hex }}
                              />
                              <span className="truncate">{col.name}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <ChevronRight className="w-3.5 h-3.5 text-[#75726B] shrink-0" />
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3.5">
                {/* Active Item Color Picker inside left panel */}
                {!activeItem?.isNoneOption && activeItemColorOptions.length > 0 && (
                  <div className="pb-3 border-b border-[#141413]/8">
                    <div className="flex items-baseline justify-between mb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#57544D]">
                        Color
                      </span>
                      <span className="text-[11px] font-medium text-[#141413]">
                        {activeColor?.name}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeItemColorOptions.map((opt) => {
                        const col = COLOR_MAP[opt.colorId];
                        if (!col) return null;
                        const isApplied = activeSelection.colorId === opt.colorId;
                        return (
                          <button
                            key={opt.colorId}
                            type="button"
                            onClick={() => {
                              setOutfit((prev) => ({
                                ...prev,
                                [activeArea]: { ...prev[activeArea], colorId: opt.colorId },
                              }));
                            }}
                            title={`${col.name} · ${opt.score}`}
                            aria-label={`Set ${AREA_LABELS[activeArea]} color to ${col.name}`}
                            className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${
                              isApplied
                                ? 'ring-2 ring-[#141413] ring-offset-2 scale-105'
                                : 'hover:scale-105'
                            } ${col.needsBorder ? 'border border-[#141413]/25' : ''}`}
                            style={{ backgroundColor: col.hex }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Visual Draggable Garment Item List */}
                <div className="space-y-2">
                  {draggableItems.map((item) => {
                    const previewColorId =
                      outfit[activeArea].itemId === item.id &&
                      item.supportedColors.includes(outfit[activeArea].colorId)
                        ? outfit[activeArea].colorId
                        : item.supportedColors[0];
                    const previewUrl = getAssetUrl(item.id, previewColorId);
                    const isActive = outfit[activeArea].itemId === item.id;
                    const thumbStyle = THUMB_VIEW[item.area];

                    return (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedArea(item.area);
                          e.dataTransfer.setData(
                            'application/x-fitmatch-piece',
                            JSON.stringify({ itemId: item.id, colorId: previewColorId }),
                          );
                          e.dataTransfer.setData(
                            'text/plain',
                            JSON.stringify({ itemId: item.id, colorId: previewColorId }),
                          );
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        onDragEnd={() => setDraggedArea(null)}
                        onClick={() => applyItemSelection(activeArea, item)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            applyItemSelection(activeArea, item);
                          }
                        }}
                        className={`group rounded-lg border p-2 transition-colors flex items-center gap-3 cursor-grab active:cursor-grabbing ${
                          isActive
                            ? 'bg-white border-[#141413]'
                            : 'bg-white/65 border-[#141413]/10 hover:border-[#141413]/30 hover:bg-white'
                        }`}
                      >
                        <div className="relative w-14 h-14 rounded-md bg-[#EAE8E2] overflow-hidden shrink-0 flex items-center justify-center">
                          {previewUrl ? (
                            <img
                              src={previewUrl}
                              alt={item.name}
                              className="w-full h-full object-contain pointer-events-none"
                              style={{
                                transform: `scale(${thumbStyle.scale})`,
                                transformOrigin: thumbStyle.origin,
                              }}
                              referrerPolicy="no-referrer"
                              draggable={false}
                            />
                          ) : (
                            <span className="text-[11px] text-[#6B6860]">{item.category}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#141413] truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#6B6860]">
                            {item.supportedColors.length} colors · Drag or click
                          </p>
                        </div>
                        <GripVertical className="w-3.5 h-3.5 text-[#75726B]/60 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </div>
                    );
                  })}

                  {noneItem && (
                    <button
                      type="button"
                      onClick={() => applyItemSelection(activeArea, noneItem)}
                      className={`w-full text-left rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        activeSelection.itemId === noneItem.id
                          ? 'bg-[#141413] text-white border-[#141413]'
                          : 'bg-white/60 text-[#57544D] border-[#141413]/10 hover:border-[#141413]/25'
                      }`}
                    >
                      Remove {AREA_LABELS[activeArea]} (None)
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Left Panel Compact Footer */}
          <div className="px-4 py-2.5 border-t border-[#141413]/8 shrink-0 flex items-center justify-between">
            <button
              type="button"
              onClick={handleResetLook}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#57544D] hover:text-[#141413] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Look</span>
            </button>
            <span className="text-[11px] text-[#75726B]">
              {activePaletteEntries.length} of 6 worn
            </span>
          </div>
        </aside>

        {/* CENTER: ADAPTIVE FASHION STUDIO (~43%) */}
        <section
          aria-label="Your Look Fashion Studio"
          className={`${
            mobilePanel === 'studio' ? 'flex' : 'hidden'
          } lg:flex flex-col h-full min-h-[540px] lg:min-h-0 relative overflow-hidden transition-all duration-300`}
          style={{ background: studioTheme.wallBg }}
        >
          {/* Top Studio Header + Discreet Score */}
          <div className="relative z-20 px-5 pt-3.5 flex items-start justify-between gap-4 shrink-0 pointer-events-none">
            <div>
              <h1
                className={`font-display text-xs font-bold uppercase tracking-[0.09em] ${
                  studioTheme.isDark ? 'text-white' : 'text-[#141413]'
                }`}
              >
                Your Look
              </h1>
              <p
                className={`text-[11px] mt-0.5 ${
                  studioTheme.isDark ? 'text-white/65' : 'text-[#57544D]'
                }`}
              >
                {occConfig.name} · {studioTheme.label}
              </p>
            </div>

            <div className="text-right">
              <div
                className={`font-mono text-base font-semibold tabular-nums leading-none ${
                  studioTheme.isDark ? 'text-white' : 'text-[#141413]'
                }`}
              >
                {outfitScore.score}{' '}
                <span
                  className={`text-xs font-normal ${
                    studioTheme.isDark ? 'text-white/55' : 'text-[#6B6860]'
                  }`}
                >
                  / 100
                </span>
              </div>
              <p
                className={`text-[10px] mt-1 ${
                  studioTheme.isDark ? 'text-white/65' : 'text-[#6B6860]'
                }`}
              >
                Palette Match
              </p>
            </div>
          </div>

          {/* Model Hero Stage (75-85% of center studio height, full body visible) */}
          <div className="flex-1 min-h-0 w-full relative">
            <ModelCanvas
              occasion={occasion}
              outfit={outfit}
              activeArea={activeArea}
              onSelectArea={handleSelectAreaFromCanvas}
              onDropPiece={handleDropPiece}
              draggedArea={draggedArea}
              dropWarning={dropWarning}
            />
          </div>

          {/* Bottom Studio Bar: YOUR PALETTE + Style My Look */}
          <div
            className={`relative z-20 px-5 py-2.5 border-t shrink-0 flex items-center justify-between gap-3 backdrop-blur-sm ${
              studioTheme.isDark
                ? 'bg-black/25 border-white/10 text-white'
                : 'bg-white/45 border-[#141413]/8 text-[#141413]'
            }`}
          >
            <div className="min-w-0 flex items-center gap-3 flex-wrap">
              <span
                className={`text-[10px] font-bold uppercase tracking-[0.08em] shrink-0 ${
                  studioTheme.isDark ? 'text-white/70' : 'text-[#57544D]'
                }`}
              >
                Your Palette
              </span>

              {activePaletteEntries.length > 0 ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {activePaletteEntries.map(({ area, color }) => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => handleSelectAreaFromCanvas(area)}
                      className={`inline-flex items-center gap-1.5 text-[11px] font-medium transition-opacity hover:opacity-75 cursor-pointer ${
                        studioTheme.isDark ? 'text-white' : 'text-[#141413]'
                      }`}
                      title={`${AREA_LABELS[area]}: ${color.name}`}
                    >
                      <span
                        className={`w-3 h-3 rounded-full shrink-0 ${
                          color.needsBorder
                            ? studioTheme.isDark
                              ? 'border border-white/35'
                              : 'border border-[#141413]/25'
                            : ''
                        }`}
                        style={{ backgroundColor: color.hex }}
                      />
                      <span>{color.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <span
                  className={`text-[11px] ${
                    studioTheme.isDark ? 'text-white/60' : 'text-[#6B6860]'
                  }`}
                >
                  Select any item to build your palette
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleStyleMyLook}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                studioTheme.isDark
                  ? 'bg-white text-[#141413] hover:bg-white/90'
                  : 'bg-[#141413] text-white hover:bg-[#2B2B29]'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>{styledFeedback ? 'Matched' : 'Style My Look'}</span>
            </button>
          </div>
        </section>

        {/* RIGHT PANEL: COMPLETE YOUR LOOK (~30%) */}
        <aside
          aria-label="Complete Your Look"
          className={`${
            mobilePanel === 'colors' ? 'flex' : 'hidden'
          } lg:flex flex-col h-full min-h-0 bg-white lg:border-l border-[#141413]/8`}
        >
          {/* Right Panel Header */}
          <div className="px-4 py-3 border-b border-[#141413]/8 shrink-0">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-xs font-bold uppercase tracking-[0.07em] text-[#141413]">
                Complete Your Look
              </h2>
              <span className="text-[11px] text-[#6B6860] shrink-0">Palette match</span>
            </div>
            <p className="text-xs font-semibold text-[#141413] mt-1">
              {completeLook.contextHeadline}
            </p>
            <p className="text-[11px] text-[#6B6860]">
              Colors that work with your current outfit
            </p>
            <div className="mt-2 pt-2 border-t border-[#141413]/6 flex items-center justify-between text-[11px]">
              <span className="font-semibold uppercase tracking-[0.05em] text-[#6B6860]">
                {AREA_LABELS[activeArea]}
              </span>
              <span className="font-medium text-[#141413] truncate ml-2">
                {activeItem?.isNoneOption
                  ? 'None selected'
                  : `${activeColor?.name ?? ''} ${activeItem?.name ?? ''}`.trim()}
              </span>
            </div>
          </div>

          {/* Right Panel Contextual Recommendations (Default 3 per category, internal scroll if expanded) */}
          <div className="flex-1 min-h-0 overflow-y-auto studio-scroll px-4 py-3 space-y-3.5">
            {completeLook.groups.map((group) => {
              if (group.recommendations.length === 0) return null;
              const isExpanded = Boolean(expandedCats[group.category]);
              const visibleRecs = isExpanded
                ? group.recommendations
                : group.recommendations.slice(0, 3);
              const hasMore = group.recommendations.length > 3;

              return (
                <div key={group.category} className="space-y-1.5">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#141413]">
                      {AREA_LABELS[group.category]}
                    </h3>
                    {hasMore ? (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCats((prev) => ({
                            ...prev,
                            [group.category]: !prev[group.category],
                          }))
                        }
                        className="text-[11px] font-medium text-[#57544D] hover:text-[#141413] hover:underline underline-offset-2 cursor-pointer"
                      >
                        {isExpanded ? 'Show less' : `View all (${group.recommendations.length})`}
                      </button>
                    ) : (
                      <span className="text-[10px] text-[#75726B]">
                        {group.isMissingPiece ? 'Empty' : 'Best match'}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    {visibleRecs.map((rec) => {
                      const col = COLOR_MAP[rec.colorId];
                      if (!col) return null;
                      const targetItem = ITEM_MAP[rec.targetItemId];

                      return (
                        <button
                          key={`${group.category}-${rec.colorId}`}
                          type="button"
                          onClick={() =>
                            applyCategoryColorRecommendation(
                              group.category,
                              rec.targetItemId,
                              rec.colorId,
                            )
                          }
                          className={`w-full text-left rounded-lg px-2.5 py-1.5 border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            rec.isCurrentlyActive
                              ? 'bg-[#141413] text-white border-[#141413]'
                              : 'bg-[#FAF9F7] text-[#141413] border-[#141413]/8 hover:border-[#141413]/30'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-3.5 h-3.5 rounded-full shrink-0 ${
                                col.needsBorder ? 'border border-[#141413]/25' : ''
                              }`}
                              style={{ backgroundColor: col.hex }}
                            />
                            <span className="text-xs font-medium truncate">
                              {col.name}
                            </span>
                            {(rec.willSwitchPiece || group.isMissingPiece) && targetItem && (
                              <span
                                className={`text-[10px] truncate ${
                                  rec.isCurrentlyActive ? 'text-white/70' : 'text-[#75726B]'
                                }`}
                              >
                                · {targetItem.name}
                              </span>
                            )}
                          </div>

                          <span
                            className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${
                              rec.isCurrentlyActive ? 'text-white' : 'text-[#141413]'
                            }`}
                          >
                            {rec.score}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Panel Compact Footer */}
          <div className="px-4 py-2.5 border-t border-[#141413]/8 shrink-0 text-[11px] text-[#6B6860] truncate">
            {outfitScore.summary}
          </div>
        </aside>
      </main>

      {/* SAVED LOOKS DRAWER (Keeps 100vh workspace completely clutter-free) */}
      {savedDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[1px] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Saved Looks"
          onClick={() => setSavedDrawerOpen(false)}
        >
          <div
            className="w-full max-w-sm h-full bg-white border-l border-[#141413]/10 flex flex-col shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#141413]/8 flex items-center justify-between">
              <div>
                <h2 className="font-display text-sm font-bold text-[#141413]">
                  Saved Looks
                </h2>
                <p className="text-[11px] text-[#6B6860] mt-0.5">
                  {savedLooks.length} saved locally
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSavedDrawerOpen(false)}
                aria-label="Close Saved Looks"
                className="p-1.5 rounded-lg text-[#57544D] hover:text-[#141413] hover:bg-[#FAF9F7] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-2">
              {savedLooks.length === 0 ? (
                <p className="text-xs text-[#6B6860] leading-relaxed">
                  Click Save Look in the top bar to bookmark your favorite outfit combinations here.
                </p>
              ) : (
                savedLooks.map((look) => (
                  <div
                    key={look.id}
                    className="rounded-lg bg-[#FAF9F7] border border-[#141413]/8 p-3 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setOccasion(look.occasion);
                        setOutfit(look.outfit);
                        setSavedDrawerOpen(false);
                      }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-[#141413] truncate">
                        {look.title}
                      </p>
                      <p className="text-[11px] text-[#6B6860] font-mono tabular-nums mt-0.5">
                        Score {look.score}/100
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(look.id)}
                      aria-label={`Delete ${look.title}`}
                      className="p-1.5 text-[#6B6860] hover:text-[#141413] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
