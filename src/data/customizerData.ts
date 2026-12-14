import type {
  ClothingItem,
  OccasionConfig,
  OccasionTheme,
  OutfitArea,
  OutfitSlotSelection,
  OutfitState,
  ResolvedOutfitAsset,
  SwatchColor,
} from '../types/customizer';

export const BASE_MODEL_ASSET = '/assets/model/base-model.png';
export const BASE_MODEL_DIMENSIONS = { width: 896, height: 1200 } as const;

export const COLORS: SwatchColor[] = [
  // Neutrals
  { id: 'white', name: 'White', hex: '#FAF9F6', family: 'neutrals', needsBorder: true },
  { id: 'off-white', name: 'Off White', hex: '#F1EDE3', family: 'neutrals', needsBorder: true },
  { id: 'cream', name: 'Cream', hex: '#EDE6D6', family: 'neutrals', needsBorder: true },
  { id: 'beige', name: 'Beige', hex: '#D6C5AC', family: 'neutrals' },
  { id: 'silver', name: 'Silver', hex: '#C4C8CE', family: 'neutrals', needsBorder: true },
  { id: 'grey', name: 'Grey', hex: '#8F9398', family: 'neutrals' },
  { id: 'charcoal', name: 'Charcoal', hex: '#3B3E43', family: 'neutrals' },
  { id: 'black', name: 'Black', hex: '#161616', family: 'neutrals' },

  // Blue
  { id: 'light-blue', name: 'Light Blue', hex: '#A9C6E0', family: 'blue' },
  { id: 'navy', name: 'Navy', hex: '#1C2B45', family: 'blue' },
  { id: 'royal-blue', name: 'Royal Blue', hex: '#244EA6', family: 'blue' },

  // Green
  { id: 'olive', name: 'Olive', hex: '#5D6644', family: 'green' },
  { id: 'sage', name: 'Sage', hex: '#8FA38B', family: 'green' },
  { id: 'forest-green', name: 'Forest Green', hex: '#224231', family: 'green' },

  // Brown
  { id: 'tan', name: 'Tan', hex: '#C89B6E', family: 'brown' },
  { id: 'khaki', name: 'Khaki', hex: '#B9A67E', family: 'brown' },
  { id: 'camel', name: 'Camel', hex: '#C19A6B', family: 'brown' },
  { id: 'brown', name: 'Brown', hex: '#7A4B2B', family: 'brown' },
  { id: 'dark-brown', name: 'Dark Brown', hex: '#42291A', family: 'brown' },

  // Red
  { id: 'burgundy', name: 'Burgundy', hex: '#611F2A', family: 'red' },
  { id: 'maroon', name: 'Maroon', hex: '#4B151D', family: 'red' },
];

export const COLOR_MAP: Record<string, SwatchColor> = Object.fromEntries(
  COLORS.map((c) => [c.id, c]),
);

function buildAssetMap(area: OutfitArea, typeId: string, colorIds: string[]): Record<string, string> {
  return Object.fromEntries(colorIds.map((c) => [c, `/assets/${area}/${typeId}/${c}.png`]));
}

export const LAYER_Z_INDEX: Record<OutfitArea, number> = {
  bottom: 20,
  top: 30,
  shoes: 40,
  head: 50,
  watch: 60,
  bag: 70,
};

export const CLOTHING_ITEMS: ClothingItem[] = [
  // HEAD
  {
    id: 'no-headwear',
    area: 'head',
    name: 'None',
    category: 'None',
    supportedColors: ['black'],
    assets: {},
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.head },
    isNoneOption: true,
  },
  {
    id: 'cap',
    area: 'head',
    name: 'Baseball Cap',
    category: 'Cap',
    supportedColors: ['black', 'navy', 'beige', 'olive', 'white', 'off-white', 'charcoal', 'grey', 'tan'],
    assets: buildAssetMap('head', 'cap', ['black', 'navy', 'beige', 'olive', 'white', 'off-white', 'charcoal', 'grey', 'tan']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.head },
  },
  {
    id: 'beanie',
    area: 'head',
    name: 'Ribbed Beanie',
    category: 'Beanie',
    supportedColors: ['charcoal', 'black', 'camel', 'olive', 'navy', 'grey', 'sage', 'burgundy'],
    assets: buildAssetMap('head', 'beanie', ['charcoal', 'black', 'camel', 'olive', 'navy', 'grey', 'sage', 'burgundy']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.head },
  },

  // TOP
  {
    id: 'no-top',
    area: 'top',
    name: 'None',
    category: 'None',
    supportedColors: ['white'],
    assets: {},
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.top },
    isNoneOption: true,
  },
  {
    id: 'tshirt',
    area: 'top',
    name: 'Basic T-Shirt',
    category: 'T-Shirt',
    supportedColors: ['white', 'off-white', 'cream', 'beige', 'grey', 'charcoal', 'black', 'light-blue', 'navy', 'royal-blue', 'olive', 'sage', 'forest-green', 'burgundy', 'maroon'],
    assets: buildAssetMap('top', 'tshirt', ['white', 'off-white', 'cream', 'beige', 'grey', 'charcoal', 'black', 'light-blue', 'navy', 'royal-blue', 'olive', 'sage', 'forest-green', 'burgundy', 'maroon']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.top },
  },
  {
    id: 'polo',
    area: 'top',
    name: 'Knit Polo',
    category: 'Polo',
    supportedColors: ['white', 'off-white', 'cream', 'navy', 'royal-blue', 'black', 'olive', 'sage', 'forest-green', 'burgundy', 'maroon'],
    assets: buildAssetMap('top', 'polo', ['white', 'off-white', 'cream', 'navy', 'royal-blue', 'black', 'olive', 'sage', 'forest-green', 'burgundy', 'maroon']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.top },
  },
  {
    id: 'shirt',
    area: 'top',
    name: 'Oxford Shirt',
    category: 'Shirt',
    supportedColors: ['white', 'off-white', 'cream', 'beige', 'grey', 'charcoal', 'light-blue', 'navy', 'sage'],
    assets: buildAssetMap('top', 'shirt', ['white', 'off-white', 'cream', 'beige', 'grey', 'charcoal', 'light-blue', 'navy', 'sage']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.top },
  },
  {
    id: 'overshirt',
    area: 'top',
    name: 'Utility Overshirt',
    category: 'Overshirt',
    supportedColors: ['olive', 'sage', 'forest-green', 'navy', 'camel', 'tan', 'charcoal', 'khaki', 'brown', 'cream'],
    assets: buildAssetMap('top', 'overshirt', ['olive', 'sage', 'forest-green', 'navy', 'camel', 'tan', 'charcoal', 'khaki', 'brown', 'cream']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.top },
  },
  {
    id: 'jacket',
    area: 'top',
    name: 'Structured Blazer',
    category: 'Jacket',
    supportedColors: ['navy', 'charcoal', 'black', 'dark-brown', 'grey', 'olive', 'burgundy'],
    assets: buildAssetMap('top', 'jacket', ['navy', 'charcoal', 'black', 'dark-brown', 'grey', 'olive', 'burgundy']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.top },
  },

  // BOTTOM
  {
    id: 'no-bottom',
    area: 'bottom',
    name: 'None',
    category: 'None',
    supportedColors: ['navy'],
    assets: {},
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.bottom },
    isNoneOption: true,
  },
  {
    id: 'jeans',
    area: 'bottom',
    name: 'Selvedge Denim',
    category: 'Jeans',
    supportedColors: ['navy', 'black', 'charcoal', 'grey', 'light-blue', 'off-white'],
    assets: buildAssetMap('bottom', 'jeans', ['navy', 'black', 'charcoal', 'grey', 'light-blue', 'off-white']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.bottom },
  },
  {
    id: 'chino',
    area: 'bottom',
    name: 'Tailored Chinos',
    category: 'Chinos',
    supportedColors: ['beige', 'khaki', 'tan', 'navy', 'charcoal', 'olive', 'sage', 'forest-green', 'cream', 'black', 'grey', 'brown'],
    assets: buildAssetMap('bottom', 'chino', ['beige', 'khaki', 'tan', 'navy', 'charcoal', 'olive', 'sage', 'forest-green', 'cream', 'black', 'grey', 'brown']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.bottom },
  },
  {
    id: 'formal-pants',
    area: 'bottom',
    name: 'Formal Trousers',
    category: 'Formal Pants',
    supportedColors: ['navy', 'charcoal', 'black', 'grey', 'beige', 'khaki', 'dark-brown', 'brown'],
    assets: buildAssetMap('bottom', 'formal-pants', ['navy', 'charcoal', 'black', 'grey', 'beige', 'khaki', 'dark-brown', 'brown']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.bottom },
  },
  {
    id: 'shorts',
    area: 'bottom',
    name: 'Chino Shorts',
    category: 'Shorts',
    supportedColors: ['beige', 'khaki', 'tan', 'navy', 'olive', 'sage', 'grey', 'charcoal', 'black'],
    assets: buildAssetMap('bottom', 'shorts', ['beige', 'khaki', 'tan', 'navy', 'olive', 'sage', 'grey', 'charcoal', 'black']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.bottom },
  },

  // SHOES
  {
    id: 'no-shoes',
    area: 'shoes',
    name: 'None',
    category: 'None',
    supportedColors: ['white'],
    assets: {},
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.shoes },
    isNoneOption: true,
  },
  {
    id: 'sneakers',
    area: 'shoes',
    name: 'Minimal Sneakers',
    category: 'Sneakers',
    supportedColors: ['white', 'off-white', 'cream', 'beige', 'grey', 'black', 'navy', 'brown', 'tan'],
    assets: buildAssetMap('shoes', 'sneakers', ['white', 'off-white', 'cream', 'beige', 'grey', 'black', 'navy', 'brown', 'tan']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.shoes },
  },
  {
    id: 'loafers',
    area: 'shoes',
    name: 'Penny Loafers',
    category: 'Loafers',
    supportedColors: ['dark-brown', 'black', 'brown', 'tan', 'burgundy', 'maroon', 'camel'],
    assets: buildAssetMap('shoes', 'loafers', ['dark-brown', 'black', 'brown', 'tan', 'burgundy', 'maroon', 'camel']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.shoes },
  },
  {
    id: 'formal-shoes',
    area: 'shoes',
    name: 'Leather Oxfords',
    category: 'Formal Shoes',
    supportedColors: ['dark-brown', 'brown', 'black', 'tan', 'burgundy'],
    assets: buildAssetMap('shoes', 'formal-shoes', ['dark-brown', 'brown', 'black', 'tan', 'burgundy']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.shoes },
  },

  // WATCH
  {
    id: 'no-watch',
    area: 'watch',
    name: 'None',
    category: 'None',
    supportedColors: ['black'],
    assets: {},
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.watch },
    isNoneOption: true,
  },
  {
    id: 'metal-watch',
    area: 'watch',
    name: 'Steel Watch',
    category: 'Metal Watch',
    supportedColors: ['silver', 'grey', 'black', 'navy', 'charcoal'],
    assets: buildAssetMap('watch', 'metal-watch', ['silver', 'grey', 'black', 'navy', 'charcoal']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.watch },
  },
  {
    id: 'leather-watch',
    area: 'watch',
    name: 'Leather Strap Watch',
    category: 'Leather Watch',
    supportedColors: ['dark-brown', 'brown', 'tan', 'black'],
    assets: buildAssetMap('watch', 'leather-watch', ['dark-brown', 'brown', 'tan', 'black']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.watch },
  },

  // BAG
  {
    id: 'no-bag',
    area: 'bag',
    name: 'None',
    category: 'None',
    supportedColors: ['black'],
    assets: {},
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.bag },
    isNoneOption: true,
  },
  {
    id: 'backpack',
    area: 'bag',
    name: 'Minimal Backpack',
    category: 'Backpack',
    supportedColors: ['black', 'charcoal', 'olive', 'forest-green', 'navy', 'grey', 'brown', 'tan'],
    assets: buildAssetMap('bag', 'backpack', ['black', 'charcoal', 'olive', 'forest-green', 'navy', 'grey', 'brown', 'tan']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: 65 },
  },
  {
    id: 'tote',
    area: 'bag',
    name: 'Canvas Tote',
    category: 'Tote Bag',
    supportedColors: ['beige', 'cream', 'off-white', 'tan', 'black', 'olive', 'sage', 'navy'],
    assets: buildAssetMap('bag', 'tote', ['beige', 'cream', 'off-white', 'tan', 'black', 'olive', 'sage', 'navy']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.bag },
  },
  {
    id: 'briefcase',
    area: 'bag',
    name: 'Leather Briefcase',
    category: 'Briefcase',
    supportedColors: ['dark-brown', 'black', 'brown', 'tan', 'camel'],
    assets: buildAssetMap('bag', 'briefcase', ['dark-brown', 'black', 'brown', 'tan', 'camel']),
    placement: { position: { x: 0, y: 0 }, scale: 1, zIndex: LAYER_Z_INDEX.bag },
  },
];

export const ITEM_MAP: Record<string, ClothingItem> = Object.fromEntries(
  CLOTHING_ITEMS.map((item) => [item.id, item]),
);

export const AREA_ITEMS_MAP: Record<OutfitArea, ClothingItem[]> = {
  head: CLOTHING_ITEMS.filter((i) => i.area === 'head' && !i.isNoneOption),
  top: CLOTHING_ITEMS.filter((i) => i.area === 'top' && !i.isNoneOption),
  bottom: CLOTHING_ITEMS.filter((i) => i.area === 'bottom' && !i.isNoneOption),
  shoes: CLOTHING_ITEMS.filter((i) => i.area === 'shoes' && !i.isNoneOption),
  watch: CLOTHING_ITEMS.filter((i) => i.area === 'watch' && !i.isNoneOption),
  bag: CLOTHING_ITEMS.filter((i) => i.area === 'bag' && !i.isNoneOption),
};

export function getAssetUrl(itemId: string, colorId: string): string | null {
  const item = ITEM_MAP[itemId];
  if (!item || item.isNoneOption) return null;
  if (item.assets[colorId]) return item.assets[colorId];
  const fallbackColor = item.supportedColors[0];
  return fallbackColor ? item.assets[fallbackColor] ?? null : null;
}

export function resolveOutfitAsset(
  area: OutfitArea,
  selection: OutfitSlotSelection,
): ResolvedOutfitAsset | null {
  const item = ITEM_MAP[selection.itemId];
  if (!item || item.isNoneOption) return null;
  const resolvedColor = item.supportedColors.includes(selection.colorId)
    ? selection.colorId
    : item.supportedColors[0];
  const asset = item.assets[resolvedColor];
  if (!asset) return null;
  return {
    id: `${item.id}-${resolvedColor}`,
    category: area,
    type: item.id,
    color: resolvedColor,
    asset,
  };
}

export const EMPTY_OUTFIT: OutfitState = {
  head: { itemId: 'no-headwear', colorId: 'black' },
  top: { itemId: 'no-top', colorId: 'white' },
  bottom: { itemId: 'no-bottom', colorId: 'navy' },
  shoes: { itemId: 'no-shoes', colorId: 'white' },
  watch: { itemId: 'no-watch', colorId: 'black' },
  bag: { itemId: 'no-bag', colorId: 'black' },
};

export const OCCASIONS: OccasionConfig[] = [
  {
    id: 'Office',
    name: 'Office',
    tagline: 'Sharp tailoring, disciplined neutrals, professional poise.',
    preferredColors: ['white', 'navy', 'charcoal', 'grey', 'black', 'dark-brown', 'light-blue'],
    defaultOutfit: {
      head: { itemId: 'no-headwear', colorId: 'black' },
      top: { itemId: 'shirt', colorId: 'white' },
      bottom: { itemId: 'formal-pants', colorId: 'navy' },
      shoes: { itemId: 'loafers', colorId: 'dark-brown' },
      watch: { itemId: 'leather-watch', colorId: 'dark-brown' },
      bag: { itemId: 'briefcase', colorId: 'dark-brown' },
    },
  },
  {
    id: 'Daily',
    name: 'Daily',
    tagline: 'Effortless everyday styling with comfortable clean lines.',
    preferredColors: ['white', 'beige', 'navy', 'black', 'olive', 'grey'],
    defaultOutfit: {
      head: { itemId: 'cap', colorId: 'black' },
      top: { itemId: 'tshirt', colorId: 'olive' },
      bottom: { itemId: 'chino', colorId: 'beige' },
      shoes: { itemId: 'sneakers', colorId: 'white' },
      watch: { itemId: 'no-watch', colorId: 'black' },
      bag: { itemId: 'tote', colorId: 'beige' },
    },
  },
  {
    id: 'Sport',
    name: 'Sport',
    tagline: 'Breathable silhouettes and high-contrast athletic tones.',
    preferredColors: ['black', 'white', 'grey', 'navy', 'olive'],
    defaultOutfit: {
      head: { itemId: 'cap', colorId: 'navy' },
      top: { itemId: 'polo', colorId: 'cream' },
      bottom: { itemId: 'shorts', colorId: 'navy' },
      shoes: { itemId: 'sneakers', colorId: 'white' },
      watch: { itemId: 'metal-watch', colorId: 'black' },
      bag: { itemId: 'backpack', colorId: 'black' },
    },
  },
  {
    id: 'Weekend',
    name: 'Weekend',
    tagline: 'Relaxed earth tones in olive, cream, and textured cotton.',
    preferredColors: ['cream', 'beige', 'olive', 'navy', 'white', 'brown'],
    defaultOutfit: {
      head: { itemId: 'beanie', colorId: 'charcoal' },
      top: { itemId: 'overshirt', colorId: 'olive' },
      bottom: { itemId: 'chino', colorId: 'cream' },
      shoes: { itemId: 'sneakers', colorId: 'grey' },
      watch: { itemId: 'leather-watch', colorId: 'brown' },
      bag: { itemId: 'backpack', colorId: 'black' },
    },
  },
  {
    id: 'Travel',
    name: 'Travel',
    tagline: 'Wrinkle-resistant tones that mix effortlessly on the go.',
    preferredColors: ['charcoal', 'grey', 'navy', 'olive', 'beige', 'white'],
    defaultOutfit: {
      head: { itemId: 'beanie', colorId: 'charcoal' },
      top: { itemId: 'overshirt', colorId: 'navy' },
      bottom: { itemId: 'chino', colorId: 'grey' },
      shoes: { itemId: 'sneakers', colorId: 'white' },
      watch: { itemId: 'metal-watch', colorId: 'silver' },
      bag: { itemId: 'backpack', colorId: 'olive' },
    },
  },
  {
    id: 'Special',
    name: 'Special',
    tagline: 'Sophisticated evening layering and structured blazers.',
    preferredColors: ['black', 'charcoal', 'white', 'burgundy', 'dark-brown'],
    defaultOutfit: {
      head: { itemId: 'no-headwear', colorId: 'black' },
      top: { itemId: 'jacket', colorId: 'navy' },
      bottom: { itemId: 'jeans', colorId: 'charcoal' },
      shoes: { itemId: 'formal-shoes', colorId: 'dark-brown' },
      watch: { itemId: 'metal-watch', colorId: 'silver' },
      bag: { itemId: 'no-bag', colorId: 'black' },
    },
  },
];

export const OCCASION_MAP: Record<OccasionTheme, OccasionConfig> = Object.fromEntries(
  OCCASIONS.map((occ) => [occ.id, occ]),
) as Record<OccasionTheme, OccasionConfig>;
