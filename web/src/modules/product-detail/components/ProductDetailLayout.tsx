import type { ReactNode } from 'react';
import { Box } from '@mui/material';

export interface Props {
  gallery: ReactNode;
  summary: ReactNode;
}

export function ProductDetailLayout({ gallery, summary }: Props) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: { xs: 3, md: 5 },
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 7fr) minmax(0, 5fr)' },
        alignItems: 'start',
      }}
    >
      <Box>{gallery}</Box>
      <Box sx={{ position: { md: 'sticky' }, top: { md: 24 } }}>{summary}</Box>
    </Box>
  );
}
