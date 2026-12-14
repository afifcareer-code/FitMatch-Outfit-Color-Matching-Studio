import React, { useMemo, useState } from 'react';
import {
  BASE_MODEL_ASSET,
  COLOR_MAP,
  ITEM_MAP,
  resolveOutfitAsset,
} from '../data/customizerData';
import type { OccasionTheme, OutfitArea, OutfitState } from '../types/customizer';

interface ModelCanvasProps {
  occasion: OccasionTheme;
  outfit: OutfitState;
  activeArea: OutfitArea;
  onSelectArea: (area: OutfitArea) => void;
  onDropPiece: (targetArea: OutfitArea, itemId: string, colorId?: string) => boolean;
  draggedArea: OutfitArea | null;
  dropWarning: string | null;
}

interface ZoneRect {
  area: OutfitArea;
  label: string;
  left: string;
  top: string;
  width: string;
  height: string;
  zIndex: number;
}

const ANATOMICAL_ZONES: ZoneRect[] = [
  { area: 'head', label: 'Head', left: '39%', top: '4.5%', width: '22%', height: '13%', zIndex: 85 },
  { area: 'top', label: 'Top', left: '30%', top: '18%', width: '40%', height: '32%', zIndex: 82 },
  { area: 'watch', label: 'Watch', left: '59.5%', top: '48.5%', width: '10.5%', height: '7%', zIndex: 88 },
  { area: 'bag', label: 'Bag', left: '22%', top: '52%', width: '18%', height: '32%', zIndex: 86 },
  { area: 'bottom', label: 'Bottom', left: '37%', top: '46%', width: '26%', height: '42%', zIndex: 81 },
  { area: 'shoes', label: 'Shoes', left: '35%', top: '87%', width: '30%', height: '10%', zIndex: 87 },
];

export interface StudioThemeVisual {
  label: string;
  isDark: boolean;
  wallBg: string;
  spotlight: string;
  floorBg: string;
  shadowColor: string;
}

export const STUDIO_THEMES: Record<OccasionTheme, StudioThemeVisual> = {
  Office: {
    label: 'Warm Editorial Studio',
    isDark: false,
    wallBg: 'linear-gradient(180deg, #ECE8E1 0%, #E3DDD3 68%, #D6CFC3 100%)',
    spotlight: 'radial-gradient(ellipse 56% 52% at 50% 42%, rgba(255, 252, 246, 0.78) 0%, rgba(255, 252, 246, 0) 75%)',
    floorBg: 'linear-gradient(180deg, rgba(214, 207, 195, 0) 0%, rgba(196, 188, 174, 0.58) 38%, rgba(182, 173, 159, 0.72) 100%)',
    shadowColor: 'rgba(38, 33, 27, 0.34)',
  },
  Daily: {
    label: 'Daylight Studio',
    isDark: false,
    wallBg: 'linear-gradient(180deg, #F5F4F0 0%, #ECEAE4 68%, #DFDCD4 100%)',
    spotlight: 'radial-gradient(ellipse 60% 54% at 50% 40%, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0) 75%)',
    floorBg: 'linear-gradient(180deg, rgba(223, 220, 212, 0) 0%, rgba(206, 203, 194, 0.55) 40%, rgba(193, 189, 180, 0.72) 100%)',
    shadowColor: 'rgba(30, 30, 28, 0.28)',
  },
  Sport: {
    label: 'Cool Minimal Studio',
    isDark: false,
    wallBg: 'linear-gradient(180deg, #E8ECEF 0%, #DCE2E8 68%, #CBD2DA 100%)',
    spotlight: 'radial-gradient(ellipse 56% 52% at 50% 42%, rgba(255, 255, 255, 0.82) 0%, rgba(255, 255, 255, 0) 74%)',
    floorBg: 'linear-gradient(180deg, rgba(203, 210, 218, 0) 0%, rgba(185, 193, 203, 0.55) 40%, rgba(170, 179, 190, 0.72) 100%)',
    shadowColor: 'rgba(20, 28, 38, 0.30)',
  },
  Weekend: {
    label: 'Warm Lifestyle Studio',
    isDark: false,
    wallBg: 'linear-gradient(180deg, #F1EAE0 0%, #E7DDD0 68%, #D9CCBA 100%)',
    spotlight: 'radial-gradient(ellipse 58% 54% at 50% 40%, rgba(255, 249, 239, 0.85) 0%, rgba(255, 249, 239, 0) 76%)',
    floorBg: 'linear-gradient(180deg, rgba(217, 204, 186, 0) 0%, rgba(201, 185, 165, 0.58) 40%, rgba(187, 170, 148, 0.72) 100%)',
    shadowColor: 'rgba(46, 36, 24, 0.32)',
  },
  Travel: {
    label: 'Contemporary Studio',
    isDark: false,
    wallBg: 'linear-gradient(180deg, #EAEAE8 0%, #DFDFDC 68%, #CECECA 100%)',
    spotlight: 'radial-gradient(ellipse 56% 52% at 50% 42%, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0) 74%)',
    floorBg: 'linear-gradient(180deg, rgba(206, 206, 202, 0) 0%, rgba(188, 188, 183, 0.56) 40%, rgba(174, 174, 169, 0.72) 100%)',
    shadowColor: 'rgba(24, 24, 23, 0.30)',
  },
  Special: {
    label: 'Evening Studio',
    isDark: true,
    wallBg: 'linear-gradient(180deg, #27282D 0%, #1D1E22 68%, #141518 100%)',
    spotlight: 'radial-gradient(ellipse 56% 52% at 50% 42%, rgba(255, 248, 236, 0.19) 0%, rgba(255, 248, 236, 0.05) 42%, rgba(20, 21, 24, 0) 76%)',
    floorBg: 'linear-gradient(180deg, rgba(20, 21, 24, 0) 0%, rgba(15, 16, 19, 0.65) 42%, rgba(10, 11, 13, 0.85) 100%)',
    shadowColor: 'rgba(0, 0, 0, 0.68)',
  },
};

export const ModelCanvas: React.FC<ModelCanvasProps> = ({
  occasion,
  outfit,
  activeArea,
  onSelectArea,
  onDropPiece,
  draggedArea,
  dropWarning,
}) => {
  const [hoveredArea, setHoveredArea] = useState<OutfitArea | null>(null);
  const [dragOverArea, setDragOverArea] = useState<OutfitArea | null>(null);
  const [baseFailed, setBaseFailed] = useState(false);

  const theme = STUDIO_THEMES[occasion];

  const orderedLayers = useMemo(() => {
    const areas: OutfitArea[] = ['bottom', 'top', 'shoes', 'head', 'watch', 'bag'];
    return areas
      .map((area) => {
        const resolved = resolveOutfitAsset(area, outfit[area]);
        const item = ITEM_MAP[outfit[area].itemId];
        if (!resolved || !item || item.isNoneOption) return null;

        const colorName = COLOR_MAP[resolved.color]?.name ?? resolved.color;
        return {
          id: resolved.id,
          category: resolved.category,
          src: resolved.asset,
          alt: `${colorName} ${item.name}`,
          placement: item.placement,
        };
      })
      .filter((layer): layer is NonNullable<typeof layer> => layer !== null)
      .sort((a, b) => a.placement.zIndex - b.placement.zIndex);
  }, [outfit]);

  const handleDragOver = (e: React.DragEvent, zoneArea: OutfitArea) => {
    e.preventDefault();
    e.dataTransfer.dropEffect =
      draggedArea === null || draggedArea === zoneArea ? 'copy' : 'none';
    if (dragOverArea !== zoneArea) {
      setDragOverArea(zoneArea);
    }
  };

  const handleDrop = (e: React.DragEvent, zoneArea: OutfitArea) => {
    e.preventDefault();
    setDragOverArea(null);
    const raw =
      e.dataTransfer.getData('application/x-fitmatch-piece') ||
      e.dataTransfer.getData('text/plain');
    if (!raw) return;

    try {
      const parsed = JSON.parse(raw) as { itemId?: string; colorId?: string };
      if (parsed.itemId) {
        onDropPiece(zoneArea, parsed.itemId, parsed.colorId);
      }
    } catch {
      // Ignore invalid drag payload
    }
  };

  const visibleLayersCount = orderedLayers.length;

  return (
    <div className="relative w-full h-full flex items-center justify-center select-none overflow-hidden">
      {/* Studio Ambient Spotlight behind model */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none transition-all duration-300"
        style={{ background: theme.spotlight }}
      />

      {/* Seamless Cyclorama Floor Horizon */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[24%] pointer-events-none transition-all duration-300"
        style={{ background: theme.floorBg }}
      />

      {/* Locked 896:1200 studio model rig scaled cleanly to ~80% of center studio height */}
      <div className="relative h-[92%] max-h-full max-w-full aspect-[896/1200]">
        {/* Realistic Ground Contact Shadow directly beneath model's feet */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2 pointer-events-none"
          style={{
            bottom: '4.1%',
            width: '32%',
            height: '3.6%',
            background: `radial-gradient(ellipse at center, ${theme.shadowColor} 0%, transparent 72%)`,
            filter: 'blur(4px)',
            zIndex: 5,
          }}
        />

        {/* Layer 1: Immutable Neutral Transparent-Cutout Base Model */}
        {!baseFailed ? (
          <img
            src={BASE_MODEL_ASSET}
            alt="Full-body Southeast Asian male studio model"
            className="absolute inset-0 w-full h-full object-contain pointer-events-none"
            style={{ zIndex: 10 }}
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setBaseFailed(true)}
          />
        ) : (
          <div
            className={`absolute inset-0 flex flex-col items-center justify-center text-center p-6 text-xs ${
              theme.isDark ? 'text-white/75' : 'text-[#57544D]'
            }`}
            style={{ zIndex: 10 }}
          >
            <p className="font-medium">Studio Base Unavailable</p>
            <p className="mt-1">Check /assets/model/base-model.png</p>
          </div>
        )}

        {/* Layers 2..7: Real Photographic Transparent Garment PNGs (strictly 1 per category) */}
        {orderedLayers.map((layer) => (
          <img
            key={layer.category}
            src={layer.src}
            alt={layer.alt}
            data-asset-id={layer.id}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-150"
            style={{
              zIndex: layer.placement.zIndex,
              transform: `translate(${layer.placement.position.x}px, ${layer.placement.position.y}px) scale(${layer.placement.scale})`,
            }}
            referrerPolicy="no-referrer"
            draggable={false}
          />
        ))}

        {/* Bare-model prompt when all layers are cleared */}
        {visibleLayersCount === 0 && (
          <div
            className={`absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-md text-[11px] font-medium whitespace-nowrap pointer-events-none ${
              theme.isDark
                ? 'bg-white/15 text-white border border-white/15'
                : 'bg-white/85 text-[#353430] border border-[#141413]/10'
            }`}
            style={{ zIndex: 90 }}
          >
            Click any body area or drag a piece here
          </div>
        )}

        {/* Drop incompatibility feedback */}
        {dropWarning && (
          <div
            role="status"
            className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-md bg-[#141413] text-white text-[11px] font-medium whitespace-nowrap pointer-events-none shadow-sm"
            style={{ zIndex: 95 }}
          >
            {dropWarning}
          </div>
        )}

        {/* 6 Interactive Anatomical Hit Zones (Quiet when idle; highlight & label on hover/drag) */}
        {ANATOMICAL_ZONES.map((zone) => {
          const isHovered = hoveredArea === zone.area;
          const isDragHover = dragOverArea === zone.area;
          const isDragCompatible = draggedArea !== null && draggedArea === zone.area;
          const isDragMismatch = isDragHover && draggedArea !== null && draggedArea !== zone.area;
          const isActive = activeArea === zone.area;

          let ringClass = 'border-transparent bg-transparent';
          if (isDragMismatch) {
            ringClass = 'border-amber-500/80 border-dashed bg-amber-500/10';
          } else if (isDragHover && isDragCompatible) {
            ringClass = theme.isDark
              ? 'border-white/75 bg-white/10'
              : 'border-[#141413]/75 bg-[#141413]/8';
          } else if (isDragCompatible) {
            ringClass = theme.isDark
              ? 'border-white/40 border-dashed bg-white/5'
              : 'border-[#141413]/40 border-dashed bg-white/10';
          } else if (isHovered) {
            ringClass = theme.isDark
              ? 'border-white/45 border-dashed bg-white/5'
              : 'border-[#141413]/40 border-dashed bg-white/10';
          } else if (isActive && draggedArea === null) {
            ringClass = 'border-transparent';
          }

          return (
            <button
              key={zone.area}
              type="button"
              aria-label={`Customize ${zone.label}`}
              onClick={() => onSelectArea(zone.area)}
              onMouseEnter={() => setHoveredArea(zone.area)}
              onMouseLeave={() => setHoveredArea((prev) => (prev === zone.area ? null : prev))}
              onDragOver={(e) => handleDragOver(e, zone.area)}
              onDragLeave={() => setDragOverArea((prev) => (prev === zone.area ? null : prev))}
              onDrop={(e) => handleDrop(e, zone.area)}
              className={`absolute rounded-xl border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413] cursor-pointer ${ringClass}`}
              style={{
                left: zone.left,
                top: zone.top,
                width: zone.width,
                height: zone.height,
                zIndex: zone.zIndex,
              }}
            >
              {(isHovered || (isDragHover && !isDragMismatch)) && (
                <span
                  className={`absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap shadow-xs pointer-events-none ${
                    theme.isDark
                      ? 'bg-white text-[#141413]'
                      : 'bg-[#141413] text-white'
                  }`}
                >
                  {isDragHover ? `Drop on ${zone.label}` : `Customize ${zone.label}`}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
