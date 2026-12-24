export type AppView = 'home' | 'studio';

export type CakeShape = 'round' | 'square' | 'heart' | 'hexagon';
export type CakeSize = 'small' | 'medium' | 'large';
export type SpongeType =
  | 'vanilla'
  | 'chocolate'
  | 'red_velvet'
  | 'pistachio'
  | 'lemon_berry'
  | 'lotus';
export type FillingType =
  | 'mascarpone'
  | 'ganache'
  | 'raspberry'
  | 'salted_caramel'
  | 'pistachio_cream';
export type FrostingFinish = 'fondant' | 'buttercream' | 'semi_naked' | 'glaze';
export type DripType = 'none' | 'dark_choco' | 'white_choco' | 'caramel' | 'berry' | 'pistachio';
export type PipingStyle = 'none' | 'pearls' | 'rosettes' | 'ribbon';
export type ToppingId =
  | 'berries'
  | 'macarons'
  | 'gold_leaf'
  | 'candles'
  | 'roses'
  | 'sprinkles';
export type StandMaterial = 'marble' | 'ceramic_black' | 'walnut' | 'brass';
export type PlaqueStyle = 'none' | 'dark_choco' | 'white_fondant' | 'pink_choco';
export type CameraPreset = 'angle' | 'front' | 'top' | 'detail';

export interface CakeConfig {
  shape: CakeShape;
  tiers: 1 | 2 | 3;
  size: CakeSize;
  sponge: SpongeType;
  filling: FillingType;
  frostingFinish: FrostingFinish;
  baseColor: string;
  accentColor: string;
  drip: DripType;
  piping: PipingStyle;
  toppings: ToppingId[];
  stand: StandMaterial;
  inscription: string;
  plaqueStyle: PlaqueStyle;
}

export type CakeCategory = 'all' | 'birthday' | 'wedding' | 'occasion' | 'classic';

export interface ReadyCake {
  id: string;
  name: string;
  category: Exclude<CakeCategory, 'all'>;
  categoryLabel: string;
  shortNote: string;
  price: number;
  servings: string;
  image: string;
  config: CakeConfig;
}

export interface CartItem {
  id: string;
  isCustom: boolean;
  name: string;
  subtitle: string;
  unitPrice: number;
  quantity: number;
  thumbnail: string | null;
  config?: CakeConfig;
  readyCakeId?: string;
}

export interface SavedDesign {
  id: string;
  name: string;
  createdAt: string;
  price: number;
  config: CakeConfig;
  thumbnail: string | null;
}

export interface OrderRecord {
  orderNumber: string;
  createdAt: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  deliveryDate: string;
  paymentMethod: 'cod' | 'card';
  giftNote: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
}
