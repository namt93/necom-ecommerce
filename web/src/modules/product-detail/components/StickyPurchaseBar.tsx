import { Box, Container, Paper, Stack, Typography } from '@mui/material';
import { PriceTag } from '@/components/price-tag/PriceTag';
import { ProductImage } from '@/components/product-image/ProductImage';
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
}

export function StickyPurchaseBar({ product, selection, addToCart }: Props) {
  const { variant, quantity, setQuantity } = selection;

  return (
    <Paper
      component="section"
      aria-label={COPY.productDetail.quickBuy}
      elevation={4}
      square
      sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: (theme) => theme.zIndex.appBar + 1,
      }}
    >
      <Container maxWidth="lg" sx={{ py: 1.5 }}>
        <Stack direction="row" spacing={{ xs: 1.5, md: 3 }} alignItems="center">
          <Stack
            direction="row"
            spacing={1.5}
            alignItems="center"
            sx={{ minWidth: 0, flex: 1, overflow: 'hidden' }}
          >
            <Box sx={{ width: 56, flexShrink: 0, display: { xs: 'none', sm: 'block' } }}>
              <ProductImage path={selection.images[0]?.path ?? null} alt={product.name} />
            </Box>
            <Stack sx={{ minWidth: 0 }}>
              <Typography variant="subtitle2" noWrap>
                {product.name}
              </Typography>
              <PriceTag price={variant?.price ?? null} salePrice={variant?.salePrice ?? null} />
            </Stack>
          </Stack>
          <Stack direction="row" spacing={3} sx={{ display: { xs: 'none', md: 'flex' } }}>
            {product.options.map((option) => (
              <OptionPicker
                key={option.id}
                option={option}
                selectedValueId={selection.selection[option.id]}
                isAvailable={(value) => selection.isValueAvailable(option.id, value.id)}
                onSelect={(value) => selection.selectValue(option.id, value.id)}
              />
            ))}
          </Stack>
          <Box sx={{ width: { sm: 320 }, flexShrink: 0 }}>
            <PurchaseActions
              onAdd={() => variant && addToCart.add(variant.id, quantity)}
              adding={addToCart.isBusy}
              quantity={quantity}
              onQuantityChange={setQuantity}
              inStock={variant?.inStock ?? false}
              compact
            />
          </Box>
        </Stack>
      </Container>
    </Paper>
  );
}
