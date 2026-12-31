import type { RefObject } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { PriceTag } from '@/components/price-tag/PriceTag';
import { COPY } from '@/constants/copy';
import { OptionPicker } from './OptionPicker';
import { PurchaseActions } from './PurchaseActions';
import type { VariantSelection } from '@/modules/product-detail/hooks/useVariantSelection';
import type { AddToCart } from '@/modules/product-detail/hooks/useAddToCart';
import type { ProductDetail } from '@/types/product';

export interface Props {
  product: ProductDetail;
  selection: VariantSelection;
  addToCart: AddToCart;
  actionsRef: RefObject<HTMLDivElement>;
}

export function ProductSummary({ product, selection, addToCart, actionsRef }: Props) {
  const { variant, quantity, setQuantity } = selection;

  return (
    <Stack spacing={3}>
      <Stack spacing={1}>
        <Typography variant="h4" component="h1">
          {product.name}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {product.category.name}
        </Typography>
        {variant && (
          <Typography variant="body2" color="text.secondary">
            {COPY.productDetail.productCode}: {variant.sku}
          </Typography>
        )}
      </Stack>
      <PriceTag
        price={variant?.price ?? null}
        salePrice={variant?.salePrice ?? null}
        size="large"
      />
      {product.options.map((option) => (
        <OptionPicker
          key={option.id}
          option={option}
          selectedValueId={selection.selection[option.id]}
          isAvailable={(value) => selection.isValueAvailable(option.id, value.id)}
          onSelect={(value) => selection.selectValue(option.id, value.id)}
        />
      ))}
      <Box ref={actionsRef}>
        <PurchaseActions
          onAdd={() => variant && addToCart.add(variant.id, quantity)}
          adding={addToCart.isBusy}
          quantity={quantity}
          onQuantityChange={setQuantity}
          inStock={variant?.inStock ?? false}
        />
      </Box>
      {product.description && (
        <Stack spacing={1}>
          <Typography variant="h6" component="h2">
            {COPY.productDetail.description}
          </Typography>
          <Typography color="text.secondary" sx={{ whiteSpace: 'pre-line' }}>
            {product.description}
          </Typography>
        </Stack>
      )}
    </Stack>
  );
}
