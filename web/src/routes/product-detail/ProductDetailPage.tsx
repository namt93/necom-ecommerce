import { useEffect } from 'react';
import { useParams } from 'react-router';
import { ProductDetail } from '@/modules/product-detail/ProductDetail';
import NotFound from '@/routes/not-found';

export default function ProductDetailPage() {
  const { slug } = useParams();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [slug]);

  if (!slug) return <NotFound />;

  return <ProductDetail key={slug} productSlug={slug} />;
}
