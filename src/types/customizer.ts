export type OutfitArea = 'head' | 'top' | 'bottom' | 'shoes' | 'watch' | 'bag';

export type OccasionTheme = 'Office' | 'Daily' | 'Sport' | 'Weekend' | 'Travel' | 'Special';

export type ColorFamily = 'neutrals' | 'blue' | 'green' | 'brown' | 'red';

export interface SwatchColor {
  id: string;
  name: string;
  hex: string;
  family: ColorFamily;
  needsBorder?: boolean;
}

export interface LayerPlacement {
  position: { x: number; y: number };
  scale: number;
  zIndex: number;
}

export interface ClothingItem {
  id: string;
  area: OutfitArea;
  name: string;
  category: string;
  supportedColors: string[];
  /** Explicit URL map for every supported color PNG layer (/assets/<area>/<type>/<color>.png) */
  assets: Record<string, string>;
  /** Deterministic canvas placement metadata aligned to 896x1200 studio model coordinates */
  placement: LayerPlacement;
  isNoneOption?: boolean;
}

export interface OutfitSlotSelection {
  itemId: string;
  colorId: string;
}

export interface ResolvedOutfitAsset {
  id: string;
  category: OutfitArea;
  type: string;
  color: string;
  asset: string;
}

export interface OccasionConfig {
  id: OccasionTheme;
  name: string;
  tagline: string;
  preferredColors: string[];
  defaultOutfit: Record<OutfitArea, OutfitSlotSelection>;
}

export type OutfitState = Record<OutfitArea, OutfitSlotSelection>;

export interface SavedCustomLook {
  id: string;
  title: string;
  occasion: OccasionTheme;
  outfit: OutfitState;
  score: number;
  createdAt: string;
}
