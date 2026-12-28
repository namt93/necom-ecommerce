import { Stack, Typography } from '@mui/material';
import { COPY } from '@/constants/copy';
import { ProductList } from '@/modules/product-list/ProductList';

export default function ProductListPage() {
  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        {COPY.products.heading}
      </Typography>
      <ProductList />
    </Stack>
  );
}
