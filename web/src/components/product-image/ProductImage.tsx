import { useState } from 'react';
import type { ReactNode } from 'react';
import { ImageNotSupportedOutlined as ImageNotSupportedOutlinedIcon } from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import { config } from '@/config';
import { COPY } from '@/constants/copy';

export const PRODUCT_IMAGE_ASPECT_RATIO = '3 / 4';

const ImageFrame = styled('div')(({ theme }) => ({
  position: 'relative',
  aspectRatio: PRODUCT_IMAGE_ASPECT_RATIO,
  backgroundColor: theme.palette.grey[100],
  overflow: 'hidden',
}));

const Image = styled('img')({
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'cover',
});

const Placeholder = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '100%',
  height: '100%',
  color: theme.palette.grey[500],
}));

export interface Props {
  path: string | null;
  alt: string;
  loading?: 'lazy' | 'eager';
  children?: ReactNode;
}

export function ProductImage({ path, alt, loading = 'lazy', children }: Props) {
  const [failedPath, setFailedPath] = useState<string | null>(null);
  const src =
    path === null || failedPath === path ? null : `${config.assetBase}/${path.replace(/^\/+/, '')}`;

  return (
    <ImageFrame>
      {src ? (
        <Image src={src} alt={alt} loading={loading} onError={() => setFailedPath(path)} />
      ) : (
        <Placeholder role="img" aria-label={COPY.products.noImage}>
          <ImageNotSupportedOutlinedIcon fontSize="large" />
        </Placeholder>
      )}
      {children}
    </ImageFrame>
  );
}
