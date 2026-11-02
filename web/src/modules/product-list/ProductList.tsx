import { Alert, Button, Stack, Typography } from '@mui/material';
import { COPY } from '@/constants/copy';
import { ProductFilters } from '@/modules/product-list/components/ProductFilters';
import { ProductGrid } from '@/modules/product-list/components/ProductGrid';
import { ProductListPagination } from '@/modules/product-list/components/ProductListPagination';
import { ProductListSkeleton } from '@/modules/product-list/components/ProductListSkeleton';
import {
  PAGE_SIZE,
  useProductListParams,
} from '@/modules/product-list/hooks/useProductListParams';
import { useQueryProducts } from '@/services/api/products';
import type { ProductListParams } from '@/types/product';

interface ResultsProps {
  params: ProductListParams;
  search: string;
  page: number;
  onPageChange: (page: number) => void;
}

function ProductListResults({
  params,
  search,
  page,
  onPageChange,
}: ResultsProps) {
  const { data, isPending, isError, refetch } = useQueryProducts(params);

  if (isPending) return <ProductListSkeleton />;

  if (isError) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={() => refetch()}>
            {COPY.products.retry}
          </Button>
        }
      >
        {COPY.products.error}
      </Alert>
    );
  }

  if (data.total === 0) {
    return (
      <Typography color="text.secondary">
        {search ? COPY.products.emptySearch : COPY.products.emptyCatalog}
      </Typography>
    );
  }

  return (
    <Stack spacing={3}>
      <ProductGrid items={data.items} />
      <ProductListPagination
        page={page}
        count={Math.ceil(data.total / PAGE_SIZE)}
        onPageChange={onPageChange}
      />
    </Stack>
  );
}

export function ProductList() {
  const { search, sort, page, params, setSearch, setSort, setPage } =
    useProductListParams();

  return (
    <Stack spacing={3}>
      <ProductFilters
        search={search}
        sort={sort}
        onSearchChange={setSearch}
        onSortChange={setSort}
      />
      <ProductListResults
        params={params}
        search={search}
        page={page}
        onPageChange={setPage}
      />
    </Stack>
  );
}
