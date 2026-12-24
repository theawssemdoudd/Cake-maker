import type {
  CakeCategory,
  CakeConfig,
  CakeShape,
  CakeSize,
  DripType,
  FillingType,
  FrostingFinish,
  PipingStyle,
  PlaqueStyle,
  ReadyCake,
  SpongeType,
  StandMaterial,
  ToppingId,
} from '../types/cake';

export const FREE_DELIVERY_THRESHOLD = 280;
export const STANDARD_DELIVERY_FEE = 28;

export const SHAPE_OPTIONS: { id: CakeShape; label: string; extraPrice: number }[] = [
  { id: 'round', label: 'دائري', extraPrice: 0 },
  { id: 'square', label: 'مربع', extraPrice: 15 },
  { id: 'heart', label: 'قلب', extraPrice: 25 },
  { id: 'hexagon', label: 'سداسي', extraPrice: 30 },
];

export const SIZE_OPTIONS: {
  id: CakeSize;
  label: string;
  baseServings: number;
  basePrice: number;
}[] = [
  { id: 'small', label: 'صغير', baseServings: 6, basePrice: 145 },
  { id: 'medium', label: 'وسط', baseServings: 12, basePrice: 215 },
  { id: 'large', label: 'كبير', baseServings: 20, basePrice: 295 },
];

export const SPONGE_OPTIONS: {
  id: SpongeType;
  label: string;
  note: string;
  color: string;
  extraPrice: number;
}[] = [
  { id: 'vanilla', label: 'فانيليا مدغشقر', note: 'هشة وعطرية', color: '#F2DFB4', extraPrice: 0 },
  { id: 'chocolate', label: 'شوكولاتة بلجيكية', note: 'كاكاو ٧٠٪ داكن', color: '#4A2B1D', extraPrice: 15 },
  { id: 'red_velvet', label: 'ريد فيلفت', note: 'مخملية بكاكاو خفيف', color: '#8F1D2C', extraPrice: 20 },
  { id: 'pistachio', label: 'فستق حلبي', note: 'فستق محمص طبيعي', color: '#9BB072', extraPrice: 30 },
  { id: 'lemon_berry', label: 'ليمون وتوت', note: 'منعشة بحموضة متوازنة', color: '#EFE29F', extraPrice: 15 },
  { id: 'lotus', label: 'لوتس كراميل', note: 'بسكويت متبّل بالقرفة', color: '#B77944', extraPrice: 20 },
];

export const FILLING_OPTIONS: {
  id: FillingType;
  label: string;
  color: string;
  extraPrice: number;
}[] = [
  { id: 'mascarpone', label: 'كريمة المسكربوني', color: '#FAF5EA', extraPrice: 0 },
  { id: 'ganache', label: 'غاناش شوكولاتة', color: '#381E14', extraPrice: 15 },
  { id: 'raspberry', label: 'مربى التوت البري', color: '#9C1C3E', extraPrice: 15 },
  { id: 'salted_caramel', label: 'كراميل مملح', color: '#C67B2E', extraPrice: 20 },
  { id: 'pistachio_cream', label: 'كريمة الفستق', color: '#A9BE82', extraPrice: 25 },
];

export const FROSTING_OPTIONS: {
  id: FrostingFinish;
  label: string;
  note: string;
  extraPrice: number;
}[] = [
  { id: 'fondant', label: 'ناعم مخملي', note: 'فوندان مصقول', extraPrice: 20 },
  { id: 'buttercream', label: 'كريمة زبدة مموجة', note: 'ملمس سباتولا ناعم', extraPrice: 0 },
  { id: 'semi_naked', label: 'شبه عارية', note: 'تُظهر طبقات الكيك', extraPrice: 0 },
  { id: 'glaze', label: 'طلاء لامع', note: 'مرآة غاناش حريرية', extraPrice: 30 },
];

export const BASE_COLOR_SWATCHES: { name: string; hex: string }[] = [
  { name: 'عاجي نقي', hex: '#F6F1E9' },
  { name: 'وردي باستيل', hex: '#EFC9D1' },
  { name: 'وردي عتيق', hex: '#C98A97' },
  { name: 'فستقي ناعم', hex: '#C8D6B5' },
  { name: 'أخضر مريمية', hex: '#8FA394' },
  { name: 'لافندر هادئ', hex: '#C7BEDB' },
  { name: 'أزرق سماوي', hex: '#B9CFE0' },
  { name: 'شوكولاتة داكنة', hex: '#3E2318' },
  { name: 'توتي عميق', hex: '#6B1D3A' },
  { name: 'فحمي أنيق', hex: '#2B2830' },
];

export const ACCENT_COLOR_SWATCHES: { name: string; hex: string }[] = [
  { name: 'أبيض كريمي', hex: '#FAF6F0' },
  { name: 'ذهبي دافئ', hex: '#C9A255' },
  { name: 'توتي داكن', hex: '#6B1D3A' },
  { name: 'وردي ناعم', hex: '#E5A8B8' },
  { name: 'فستقي', hex: '#94AD76' },
  { name: 'كراميل', hex: '#B6773E' },
  { name: 'كاكاو', hex: '#4B2A1C' },
  { name: 'أزرق رمادي', hex: '#6D869E' },
];

export const DRIP_OPTIONS: {
  id: DripType;
  label: string;
  color: string;
  extraPrice: number;
}[] = [
  { id: 'none', label: 'بدون صوص', color: 'transparent', extraPrice: 0 },
  { id: 'dark_choco', label: 'شوكولاتة داكنة', color: '#2E170E', extraPrice: 18 },
  { id: 'white_choco', label: 'شوكولاتة بيضاء', color: '#F3EAD8', extraPrice: 18 },
  { id: 'caramel', label: 'كراميل ذهبي', color: '#B56620', extraPrice: 20 },
  { id: 'berry', label: 'توت وردي', color: '#8E2043', extraPrice: 20 },
  { id: 'pistachio', label: 'فستق', color: '#8DA962', extraPrice: 22 },
];

export const PIPING_OPTIONS: { id: PipingStyle; label: string; extraPrice: number }[] = [
  { id: 'none', label: 'بدون حواف', extraPrice: 0 },
  { id: 'pearls', label: 'لآلئ كريمة', extraPrice: 15 },
  { id: 'rosettes', label: 'وردات كلاسيكية', extraPrice: 25 },
  { id: 'ribbon', label: 'شريط ساتان', extraPrice: 20 },
];

export const TOPPING_OPTIONS: { id: ToppingId; label: string; extraPrice: number }[] = [
  { id: 'berries', label: 'فراولة وتوت طازج', extraPrice: 25 },
  { id: 'macarons', label: 'حبات ماكارون', extraPrice: 30 },
  { id: 'roses', label: 'ورد سكري', extraPrice: 35 },
  { id: 'gold_leaf', label: 'أوراق ذهب', extraPrice: 28 },
  { id: 'candles', label: 'شموع احتفالية', extraPrice: 15 },
  { id: 'sprinkles', label: 'حبيبات ملونة', extraPrice: 12 },
];

export const STAND_OPTIONS: {
  id: StandMaterial;
  label: string;
  swatch: string;
}[] = [
  { id: 'marble', label: 'رخام أبيض', swatch: '#E9E9EC' },
  { id: 'ceramic_black', label: 'سيراميك أسود', swatch: '#28262C' },
  { id: 'walnut', label: 'خشب جوز', swatch: '#6A4730' },
  { id: 'brass', label: 'نحاس ذهبي', swatch: '#C6A154' },
];

export const PLAQUE_OPTIONS: {
  id: PlaqueStyle;
  label: string;
  bg: string;
  text: string;
}[] = [
  { id: 'dark_choco', label: 'شوكولاتة داكنة', bg: '#2F1910', text: '#F2D89B' },
  { id: 'white_fondant', label: 'فوندان أبيض', bg: '#F7F3EC', text: '#4B2A36' },
  { id: 'pink_choco', label: 'شوكولاتة وردية', bg: '#E7B9C4', text: '#FFFFFF' },
  { id: 'none', label: 'بدون لوحة', bg: 'transparent', text: '#17141A' },
];

export const DEFAULT_CAKE_CONFIG: CakeConfig = {
  shape: 'round',
  tiers: 2,
  size: 'medium',
  sponge: 'vanilla',
  filling: 'raspberry',
  frostingFinish: 'buttercream',
  baseColor: '#F6F1E9',
  accentColor: '#6B1D3A',
  drip: 'dark_choco',
  piping: 'pearls',
  toppings: ['berries', 'macarons', 'gold_leaf'],
  stand: 'marble',
  inscription: 'عيد ميلاد سعيد',
  plaqueStyle: 'dark_choco',
};

export const HERO_SHOWCASE_CONFIGS: { label: string; config: CakeConfig }[] = [
  {
    label: 'غاناش وتوت',
    config: DEFAULT_CAKE_CONFIG,
  },
  {
    label: 'قلب وردي',
    config: {
      shape: 'heart',
      tiers: 1,
      size: 'medium',
      sponge: 'red_velvet',
      filling: 'mascarpone',
      frostingFinish: 'buttercream',
      baseColor: '#E5B7C1',
      accentColor: '#FAF6F0',
      drip: 'none',
      piping: 'rosettes',
      toppings: ['roses', 'sprinkles'],
      stand: 'marble',
      inscription: 'أجمل التهاني',
      plaqueStyle: 'white_fondant',
    },
  },
  {
    label: 'فستق وماكارون',
    config: {
      shape: 'hexagon',
      tiers: 2,
      size: 'medium',
      sponge: 'pistachio',
      filling: 'pistachio_cream',
      frostingFinish: 'fondant',
      baseColor: '#C8D6B5',
      accentColor: '#E5A8B8',
      drip: 'white_choco',
      piping: 'pearls',
      toppings: ['macarons', 'gold_leaf'],
      stand: 'brass',
      inscription: '',
      plaqueStyle: 'none',
    },
  },
];

export const CATEGORY_FILTERS: { id: CakeCategory; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'birthday', label: 'أعياد ميلاد' },
  { id: 'wedding', label: 'زفاف' },
  { id: 'occasion', label: 'مناسبات' },
  { id: 'classic', label: 'كلاسيك' },
];

export const READY_CAKES: ReadyCake[] = [
  {
    id: 'belgian-ganache',
    name: 'تورتة غاناش الشوكولاتة الداكنة',
    category: 'classic',
    categoryLabel: 'كلاسيك',
    shortNote: 'شوكولاتة بلجيكية ٧٠٪ وتوت بري طازج',
    price: 235,
    servings: '١٠–١٢ شخصاً',
    image: '/src/assets/images/cake_chocolate_ganache_1798141916607.jpg',
    config: {
      shape: 'round',
      tiers: 1,
      size: 'medium',
      sponge: 'chocolate',
      filling: 'ganache',
      frostingFinish: 'semi_naked',
      baseColor: '#3E2318',
      accentColor: '#C9A255',
      drip: 'dark_choco',
      piping: 'none',
      toppings: ['berries', 'gold_leaf'],
      stand: 'marble',
      inscription: '',
      plaqueStyle: 'none',
    },
  },
  {
    id: 'vanilla-garden-berry',
    name: 'كعكة الفانيليا والورد السكري',
    category: 'birthday',
    categoryLabel: 'أعياد ميلاد',
    shortNote: 'فانيليا مدغشقر وكريمة زبدة مع فراولة طازجة',
    price: 215,
    servings: '١٠–١٢ شخصاً',
    image: '/src/assets/images/cake_vanilla_berry_1798141916243.jpg',
    config: {
      shape: 'round',
      tiers: 1,
      size: 'medium',
      sponge: 'vanilla',
      filling: 'mascarpone',
      frostingFinish: 'buttercream',
      baseColor: '#F6F1E9',
      accentColor: '#FAF6F0',
      drip: 'none',
      piping: 'none',
      toppings: ['berries', 'roses'],
      stand: 'marble',
      inscription: '',
      plaqueStyle: 'none',
    },
  },
  {
    id: 'pistachio-rose-macaron',
    name: 'كعكة الفستق الحلبي والماكارون',
    category: 'occasion',
    categoryLabel: 'مناسبات',
    shortNote: 'إسفنجة فستق طبيعي مع حبات ماكارون وردية',
    price: 260,
    servings: '١٠–١٢ شخصاً',
    image: '/src/assets/images/cake_pistachio_rose_1798141916692.jpg',
    config: {
      shape: 'round',
      tiers: 1,
      size: 'medium',
      sponge: 'pistachio',
      filling: 'pistachio_cream',
      frostingFinish: 'semi_naked',
      baseColor: '#C8D6B5',
      accentColor: '#E5A8B8',
      drip: 'none',
      piping: 'none',
      toppings: ['macarons', 'roses'],
      stand: 'marble',
      inscription: '',
      plaqueStyle: 'none',
    },
  },
  {
    id: 'ivory-pearl-wedding',
    name: 'كعكة اللؤلؤ العاجي بطبقتين',
    category: 'wedding',
    categoryLabel: 'زفاف',
    shortNote: 'فوندان ناعم مزين بلآلئ الكريمة وأوراق الذهب',
    price: 520,
    servings: '٢٥–٣٠ شخصاً',
    image: '/src/assets/images/cake_wedding_tiers_1798141916439.jpg',
    config: {
      shape: 'round',
      tiers: 2,
      size: 'large',
      sponge: 'vanilla',
      filling: 'mascarpone',
      frostingFinish: 'fondant',
      baseColor: '#F6F1E9',
      accentColor: '#FAF6F0',
      drip: 'none',
      piping: 'pearls',
      toppings: ['gold_leaf'],
      stand: 'marble',
      inscription: '',
      plaqueStyle: 'none',
    },
  },
  {
    id: 'crimson-red-velvet',
    name: 'ريد فيلفت مخملية شبه عارية',
    category: 'classic',
    categoryLabel: 'كلاسيك',
    shortNote: 'طبقات مخملية حمراء مع وردات كريمة الجبن',
    price: 225,
    servings: '١٠–١٢ شخصاً',
    image: '/src/assets/images/cake_red_velvet_1798141916512.jpg',
    config: {
      shape: 'round',
      tiers: 1,
      size: 'medium',
      sponge: 'red_velvet',
      filling: 'mascarpone',
      frostingFinish: 'semi_naked',
      baseColor: '#FAF5EA',
      accentColor: '#FAF5EA',
      drip: 'none',
      piping: 'rosettes',
      toppings: [],
      stand: 'marble',
      inscription: '',
      plaqueStyle: 'none',
    },
  },
  {
    id: 'vintage-rose-heart',
    name: 'كعكة القلب الوردي الكلاسيكية',
    category: 'birthday',
    categoryLabel: 'أعياد ميلاد',
    shortNote: 'تشكيل قلب بحواف كريمة فينتج ولآلئ سكرية',
    price: 245,
    servings: '٨–١٠ أشخاص',
    image: '/src/assets/images/cake_heart_vintage_1798141918358.jpg',
    config: {
      shape: 'heart',
      tiers: 1,
      size: 'medium',
      sponge: 'vanilla',
      filling: 'raspberry',
      frostingFinish: 'buttercream',
      baseColor: '#E5B7C1',
      accentColor: '#C98A97',
      drip: 'none',
      piping: 'rosettes',
      toppings: ['roses', 'sprinkles'],
      stand: 'marble',
      inscription: '',
      plaqueStyle: 'none',
    },
  },
];

export function getCakeServings(config: CakeConfig): number {
  const sizeObj = SIZE_OPTIONS.find((s) => s.id === config.size) ?? SIZE_OPTIONS[1];
  const tierMultiplier = config.tiers === 1 ? 1 : config.tiers === 2 ? 1.75 : 2.6;
  return Math.round(sizeObj.baseServings * tierMultiplier);
}

export function calculateCakePrice(config: CakeConfig): number {
  const sizeObj = SIZE_OPTIONS.find((s) => s.id === config.size) ?? SIZE_OPTIONS[1];
  const shapeObj = SHAPE_OPTIONS.find((s) => s.id === config.shape) ?? SHAPE_OPTIONS[0];
  const spongeObj = SPONGE_OPTIONS.find((s) => s.id === config.sponge) ?? SPONGE_OPTIONS[0];
  const fillingObj = FILLING_OPTIONS.find((s) => s.id === config.filling) ?? FILLING_OPTIONS[0];
  const frostingObj =
    FROSTING_OPTIONS.find((s) => s.id === config.frostingFinish) ?? FROSTING_OPTIONS[0];
  const dripObj = DRIP_OPTIONS.find((s) => s.id === config.drip) ?? DRIP_OPTIONS[0];
  const pipingObj = PIPING_OPTIONS.find((s) => s.id === config.piping) ?? PIPING_OPTIONS[0];

  const tierMultiplier = config.tiers === 1 ? 1 : config.tiers === 2 ? 1.65 : 2.35;
  const toppingsTotal = config.toppings.reduce((sum, id) => {
    const t = TOPPING_OPTIONS.find((opt) => opt.id === id);
    return sum + (t ? t.extraPrice : 0);
  }, 0);
  const plaqueFee = config.plaqueStyle !== 'none' && config.inscription.trim().length > 0 ? 15 : 0;

  const raw =
    (sizeObj.basePrice + shapeObj.extraPrice + spongeObj.extraPrice + fillingObj.extraPrice) *
      tierMultiplier +
    frostingObj.extraPrice * config.tiers +
    dripObj.extraPrice * (config.tiers > 1 ? 1.4 : 1) +
    pipingObj.extraPrice * (config.tiers > 1 ? 1.3 : 1) +
    toppingsTotal +
    plaqueFee;

  return Math.round(raw / 5) * 5;
}

export function describeCakeSummary(config: CakeConfig): string {
  const shape = SHAPE_OPTIONS.find((s) => s.id === config.shape)?.label ?? '';
  const sponge = SPONGE_OPTIONS.find((s) => s.id === config.sponge)?.label ?? '';
  const filling = FILLING_OPTIONS.find((s) => s.id === config.filling)?.label ?? '';
  const tiersLabel =
    config.tiers === 1 ? 'طبقة واحدة' : config.tiers === 2 ? 'طبقتان' : '٣ طبقات';
  return `${shape} · ${tiersLabel} · ${sponge} وحشوة ${filling}`;
}

export function formatPrice(amount: number): string {
  return `${amount.toLocaleString('en-US')} ر.س`;
}
