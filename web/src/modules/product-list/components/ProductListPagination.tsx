import { Box, Pagination } from '@mui/material';
import { COPY } from '@/constants/copy';

export interface Props {
  page: number;
  count: number;
  onPageChange: (page: number) => void;
}

export function ProductListPagination({ page, count, onPageChange }: Props) {
  if (count <= 1) return null;

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
      <Pagination
        aria-label={COPY.products.pagination}
        count={count}
        page={page}
        getItemAriaLabel={COPY.products.paginationItem}
        onChange={(_event, nextPage) => {
          onPageChange(nextPage);
          window.scrollTo({ top: 0 });
        }}
      />
    </Box>
  );
}
