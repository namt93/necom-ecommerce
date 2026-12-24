export type CatalogPart = { label: string; slug: string; code: string };

export type CatalogCategory = {
  name: string;
  slug: string;
  skuCode: string;
  productNamePrefix: string;
  basePrice: number;
  priceStep: number;
  descriptionTemplate: string;
  styles: CatalogPart[];
  materials: CatalogPart[];
  productCount: number;
  imageCount: number;
};

export type SpecialMarker = 'inactive' | 'noVariants' | 'noImages' | 'soldOut' | 'multiColor';

export type SpecialProduct = {
  categorySlug: string;
  productSlug: string;
  marker: SpecialMarker;
};

export type CatalogColor = { value: string; code: string; hexCode: string };

export const SUFFIX_PLACEHOLDER = '{suffix}';

export const SIZE_OPTION = {
  name: 'Size',
  values: ['S', 'M', 'L', 'XL'],
};

export const COLOR_OPTION: { name: string; values: CatalogColor[] } = {
  name: 'Màu sắc',
  values: [
    { value: 'Đen', code: 'BLK', hexCode: '#1A1A1A' },
    { value: 'Trắng', code: 'WHT', hexCode: '#FFFFFF' },
    { value: 'Xám', code: 'GRY', hexCode: '#9AA0A6' },
  ],
};

export const IMAGES_PER_COLOR = 3;

export const SALE_EVERY = 3;

export const SALE_POSITION_REMAINDER = 1;

export const SALE_PERCENT = 85;

export const PRICE_ROUNDING = 1000;

export const CATEGORIES: CatalogCategory[] = [
  {
    name: 'Áo thun nam',
    slug: 'ao-thun-nam',
    skuCode: 'TN',
    productNamePrefix: 'Áo thun nam',
    basePrice: 199000,
    priceStep: 20000,
    descriptionTemplate: 'Áo thun nam {suffix} chất liệu mềm, thoáng mát, dễ phối đồ.',
    styles: [
      { label: 'basic', slug: 'basic', code: 'BASIC' },
      { label: 'oversize', slug: 'oversize', code: 'OVERSIZE' },
      { label: 'slim fit', slug: 'slim-fit', code: 'SLIMFIT' },
      { label: 'graphic', slug: 'graphic', code: 'GRAPHIC' },
      { label: 'v-neck', slug: 'v-neck', code: 'VNECK' },
      { label: 'pocket', slug: 'pocket', code: 'POCKET' },
    ],
    materials: [
      { label: 'cotton', slug: 'cotton', code: 'COTTON' },
      { label: 'modal', slug: 'modal', code: 'MODAL' },
      { label: 'bamboo', slug: 'bamboo', code: 'BAMBOO' },
      { label: 'linen', slug: 'linen', code: 'LINEN' },
      { label: 'polyester', slug: 'polyester', code: 'POLYESTER' },
      { label: 'spandex', slug: 'spandex', code: 'SPANDEX' },
      { label: 'organic', slug: 'organic', code: 'ORGANIC' },
    ],
    productCount: 42,
    imageCount: 11,
  },
  {
    name: 'Áo khoác thể thao nam',
    slug: 'ao-khoac-the-thao-nam',
    skuCode: 'KK',
    productNamePrefix: 'Áo khoác nam',
    basePrice: 399000,
    priceStep: 40000,
    descriptionTemplate: 'Áo khoác nam {suffix} nhẹ, bền, phù hợp vận động hằng ngày.',
    styles: [
      { label: 'windbreaker', slug: 'windbreaker', code: 'WINDBREAKER' },
      { label: 'hoodie', slug: 'hoodie', code: 'HOODIE' },
      { label: 'bomber', slug: 'bomber', code: 'BOMBER' },
      { label: 'track jacket', slug: 'track-jacket', code: 'TRACKJACKET' },
      { label: 'training', slug: 'training', code: 'TRAINING' },
      { label: 'running', slug: 'running', code: 'RUNNING' },
    ],
    materials: [
      { label: 'nylon', slug: 'nylon', code: 'NYLON' },
      { label: 'polyester', slug: 'polyester', code: 'POLYESTER' },
      { label: 'fleece', slug: 'fleece', code: 'FLEECE' },
      { label: 'softshell', slug: 'softshell', code: 'SOFTSHELL' },
      { label: 'mesh', slug: 'mesh', code: 'MESH' },
      { label: 'cotton', slug: 'cotton', code: 'COTTON' },
      { label: 'ripstop', slug: 'ripstop', code: 'RIPSTOP' },
    ],
    productCount: 42,
    imageCount: 8,
  },
  {
    name: 'Áo sơ mi nam',
    slug: 'ao-so-mi-nam',
    skuCode: 'SM',
    productNamePrefix: 'Áo sơ mi nam',
    basePrice: 299000,
    priceStep: 30000,
    descriptionTemplate: 'Áo sơ mi nam {suffix} form gọn, lịch sự, phù hợp đi làm.',
    styles: [
      { label: 'oxford', slug: 'oxford', code: 'OXFORD' },
      { label: 'flannel', slug: 'flannel', code: 'FLANNEL' },
      { label: 'slim fit', slug: 'slim-fit', code: 'SLIMFIT' },
      { label: 'classic', slug: 'classic', code: 'CLASSIC' },
      { label: 'office', slug: 'office', code: 'OFFICE' },
      { label: 'short sleeve', slug: 'short-sleeve', code: 'SHORTSLEEVE' },
    ],
    materials: [
      { label: 'cotton', slug: 'cotton', code: 'COTTON' },
      { label: 'linen', slug: 'linen', code: 'LINEN' },
      { label: 'denim', slug: 'denim', code: 'DENIM' },
      { label: 'poplin', slug: 'poplin', code: 'POPLIN' },
      { label: 'chambray', slug: 'chambray', code: 'CHAMBRAY' },
      { label: 'twill', slug: 'twill', code: 'TWILL' },
      { label: 'silk', slug: 'silk', code: 'SILK' },
    ],
    productCount: 41,
    imageCount: 4,
  },
];

export const SPECIAL_PRODUCTS: SpecialProduct[] = [
  {
    categorySlug: 'ao-so-mi-nam',
    productSlug: 'oxford-silk',
    marker: 'inactive',
  },
  {
    categorySlug: 'ao-thun-nam',
    productSlug: 'pocket-cotton',
    marker: 'noVariants',
  },
  {
    categorySlug: 'ao-khoac-the-thao-nam',
    productSlug: 'running-ripstop',
    marker: 'noImages',
  },
  {
    categorySlug: 'ao-thun-nam',
    productSlug: 'v-neck-modal',
    marker: 'soldOut',
  },
  {
    categorySlug: 'ao-thun-nam',
    productSlug: 'basic-cotton',
    marker: 'multiColor',
  },
  {
    categorySlug: 'ao-thun-nam',
    productSlug: 'oversize-linen',
    marker: 'multiColor',
  },
  {
    categorySlug: 'ao-khoac-the-thao-nam',
    productSlug: 'windbreaker-nylon',
    marker: 'multiColor',
  },
  {
    categorySlug: 'ao-khoac-the-thao-nam',
    productSlug: 'hoodie-fleece',
    marker: 'multiColor',
  },
  {
    categorySlug: 'ao-so-mi-nam',
    productSlug: 'oxford-cotton',
    marker: 'multiColor',
  },
  {
    categorySlug: 'ao-so-mi-nam',
    productSlug: 'classic-linen',
    marker: 'multiColor',
  },
];
