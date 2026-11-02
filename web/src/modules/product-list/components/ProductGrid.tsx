import { ProductGridList } from '@/modules/product-list/components/ProductGridList';
import { ProductCard } from '@/components/product-card/ProductCard';
import type { ProductListItem } from '@/types/product';

export interface Props {
  items: ProductListItem[];
}

export function ProductGrid({ items }: Props) {
  return (
    <ProductGridList>
      {items.map((item) => (
        <li key={item.id}>
          <ProductCard product={item} />
        </li>
      ))}
    </ProductGridList>
  );
}
