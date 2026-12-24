import { rest } from 'msw';
import { renderHook, waitFor } from '@/test/test-utils';
import { server } from '@/test/server';
import { apiUrls } from '@/services/request';
import type { ProductListParams, ProductListResponse } from '@/types/product';
import { makeProductDetail } from '@/test/product-detail';
import { useQueryProduct, useQueryProducts } from './index';

const PARAMS: ProductListParams = {
  limit: 16,
  offset: 0,
  orderBy: 'createdAt',
  sort: 'desc',
};

const makeResponse = (offset: number): ProductListResponse => ({
  total: 40,
  offset,
  limit: 16,
  items: [
    {
      id: `p${offset}`,
      slug: `san-pham-${offset}`,
      name: `Sản phẩm ${offset}`,
      category: { id: 'c1', name: 'Áo thun', slug: 'ao-thun' },
      imagePath: null,
      price: 100000,
      salePrice: null,
      inStock: true,
    },
  ],
});

const serveProducts = () => {
  const queries: Record<string, string>[] = [];
  server.use(
    rest.get(apiUrls.products, (req, res, ctx) => {
      queries.push(Object.fromEntries(req.url.searchParams));
      return res(ctx.json(makeResponse(Number(req.url.searchParams.get('offset')))));
    })
  );
  return queries;
};

describe('useQueryProducts', () => {
  it('fetches the products with the params', async () => {
    const queries = serveProducts();

    const { result } = renderHook(() => useQueryProducts({ ...PARAMS, search: 'áo' }));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(makeResponse(0));
    expect(queries).toEqual([
      {
        limit: '16',
        offset: '0',
        orderBy: 'createdAt',
        sort: 'desc',
        search: 'áo',
      },
    ]);
  });

  it('keeps the previous page while the next one loads', async () => {
    serveProducts();

    const { result, rerender } = renderHook(
      ({ offset }: { offset: number }) => useQueryProducts({ ...PARAMS, offset }),
      { initialProps: { offset: 0 } }
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    rerender({ offset: 16 });

    expect(result.current.isPlaceholderData).toBe(true);
    expect(result.current.data).toEqual(makeResponse(0));
    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
    expect(result.current.data).toEqual(makeResponse(16));
  });

  it('exposes the error when the request fails', async () => {
    server.use(rest.get(apiUrls.products, (_req, res, ctx) => res(ctx.status(500))));

    const { result } = renderHook(() => useQueryProducts(PARAMS));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.response?.status).toBe(500);
    expect(result.current.data).toBeUndefined();
  });

  it('does not fetch when disabled', () => {
    const queries = serveProducts();

    const { result } = renderHook(() => useQueryProducts(PARAMS, { enabled: false }));

    expect(result.current.fetchStatus).toBe('idle');
    expect(queries).toHaveLength(0);
  });
});

describe('useQueryProduct', () => {
  it('fetches the product by slug', async () => {
    const product = makeProductDetail();
    server.use(
      rest.get(`${apiUrls.products}/${product.slug}`, (_req, res, ctx) => res(ctx.json(product)))
    );

    const { result } = renderHook(() => useQueryProduct(product.slug));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(product);
  });

  it('encodes the slug in the path', async () => {
    const paths: string[] = [];
    server.use(
      rest.get(`${apiUrls.products}/:slug`, (req, res, ctx) => {
        paths.push(req.url.pathname);
        return res(ctx.json(makeProductDetail()));
      })
    );

    const { result } = renderHook(() => useQueryProduct('a/b'));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(paths).toEqual([`${apiUrls.products}/a%2Fb`]);
  });

  it('exposes the status when the product does not exist', async () => {
    server.use(rest.get(`${apiUrls.products}/missing`, (_req, res, ctx) => res(ctx.status(404))));

    const { result } = renderHook(() => useQueryProduct('missing'));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.response?.status).toBe(404);
  });

  it.each([400, 404])('does not retry a %i response', async (status) => {
    let requests = 0;
    server.use(
      rest.get(`${apiUrls.products}/missing`, (_req, res, ctx) => {
        requests += 1;
        return res(ctx.status(status));
      })
    );

    const { result } = renderHook(() => useQueryProduct('missing', { retryDelay: 0 }));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(requests).toBe(1);
  });

  it('retries a server error once', async () => {
    let requests = 0;
    server.use(
      rest.get(`${apiUrls.products}/p1`, (_req, res, ctx) => {
        requests += 1;
        return res(ctx.status(500));
      })
    );

    const { result } = renderHook(() => useQueryProduct('p1', { retryDelay: 0 }));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(requests).toBe(2);
  });

  it('does not fetch when disabled', () => {
    const { result } = renderHook(() => useQueryProduct('p1', { enabled: false }));

    expect(result.current.fetchStatus).toBe('idle');
  });
});
