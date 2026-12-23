import { styled } from '@mui/material/styles';
import { ProductImage } from '@/components/product-image/ProductImage';
import { COPY } from '@/constants/copy';

const Grid = styled('ul', {
  shouldForwardProp: (prop) => prop !== 'multiple',
})<{ multiple: boolean }>(({ theme, multiple }) => ({
  display: 'grid',
  gap: theme.spacing(1),
  gridTemplateColumns: 'minmax(0, 1fr)',
  listStyle: 'none',
  margin: 0,
  padding: 0,
  [theme.breakpoints.up('sm')]: {
    gridTemplateColumns: multiple ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)',
  },
}));

export interface Props {
  name: string;
  images: { path: string }[];
}

export function ProductGallery({ name, images }: Props) {
  return (
    <Grid aria-label={COPY.productDetail.gallery} multiple={images.length > 1}>
      {images.length === 0 ? (
        <li>
          <ProductImage path={null} alt={name} />
        </li>
      ) : (
        images.map((image, index) => (
          <li key={image.path}>
            <ProductImage path={image.path} alt={name} loading={index === 0 ? 'eager' : 'lazy'} />
          </li>
        ))
      )}
    </Grid>
  );
}
