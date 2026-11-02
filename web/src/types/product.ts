export type ProductCategory = {
  id: string;
  name: string;
  slug: string;
};

export type ProductListItem = {
  id: string;
  name: string;
  category: ProductCategory;
  imagePath: string | null;
  price: number | null;
  salePrice: number | null;
  inStock: boolean;
};

export type ProductListResponse = {
  total: number;
  offset: number;
  limit: number;
  items: ProductListItem[];
};

export type ProductListParams = {
  limit: number;
  offset: number;
  search?: string;
  orderBy: 'createdAt' | 'name';
  sort: 'asc' | 'desc';
};
