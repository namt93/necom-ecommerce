import { MAX_QUANTITY } from '@/constants/cart';
import { act, renderHook } from '@/test/test-utils';
import { COLOR_BLACK, COLOR_WHITE, SIZE_M, SIZE_S, makeProductDetail } from '@/test/product-detail';
import { useVariantSelection } from './useVariantSelection';

const SIZE_OPTION = 1;
const COLOR_OPTION = 2;

describe('useVariantSelection', () => {
  it('starts on the first variant that is in stock', () => {
    const product = makeProductDetail({
      variants: makeProductDetail().variants.map((variant, index) =>
        index === 0 ? { ...variant, inStock: false } : variant
      ),
    });

    const { result } = renderHook(() => useVariantSelection(product));

    expect(result.current.variant?.id).toBe('v3');
    expect(result.current.selection).toEqual({
      [SIZE_OPTION]: SIZE_M,
      [COLOR_OPTION]: COLOR_BLACK,
    });
  });

  it('starts on the cheapest variant that is in stock, counting the sale price', () => {
    const { result } = renderHook(() => useVariantSelection(makeProductDetail()));

    expect(result.current.variant?.id).toBe('v3');
  });

  it('starts on the cheapest variant when none is in stock', () => {
    const product = makeProductDetail({
      variants: makeProductDetail().variants.map((variant) => ({ ...variant, inStock: false })),
    });

    const { result } = renderHook(() => useVariantSelection(product));

    expect(result.current.variant?.id).toBe('v3');
  });

  it('breaks a price tie with the lower list price', () => {
    const [v1, , v3] = makeProductDetail().variants;
    const product = makeProductDetail({
      variants: [
        { ...v3, price: 100000, salePrice: 90000 },
        { ...v1, price: 90000, salePrice: null },
      ],
    });

    const { result } = renderHook(() => useVariantSelection(product));

    expect(result.current.variant?.id).toBe('v1');
  });

  it('breaks a full tie with the order of the option values', () => {
    const [v1, v2] = makeProductDetail().variants;
    const tied = { price: 100000, salePrice: null, inStock: true };
    const product = makeProductDetail({
      variants: [
        { ...v2, ...tied },
        { ...v1, ...tied },
      ],
    });

    const { result } = renderHook(() => useVariantSelection(product));

    expect(result.current.variant?.id).toBe('v1');
  });

  it('has no variant and an empty selection for a product without variants', () => {
    const { result } = renderHook(() =>
      useVariantSelection(makeProductDetail({ options: [], variants: [] }))
    );

    expect(result.current.variant).toBeUndefined();
    expect(result.current.selection).toEqual({});
  });

  it('shows the variant it chose when a product without options has several variants', () => {
    const product = makeProductDetail({
      options: [],
      variants: [
        {
          id: 'a',
          sku: 'SKU-A',
          price: 300000,
          salePrice: null,
          inStock: false,
          optionValueIds: [],
        },
        {
          id: 'b',
          sku: 'SKU-B',
          price: 200000,
          salePrice: null,
          inStock: true,
          optionValueIds: [],
        },
      ],
    });

    const { result } = renderHook(() => useVariantSelection(product));

    expect(result.current.variant?.id).toBe('b');
  });

  it('does not show a variant that has more values than the selection', () => {
    const product = makeProductDetail({
      options: [
        {
          id: 1,
          name: 'Size',
          values: [{ id: SIZE_S, value: 'S', hexCode: null }],
        },
        {
          id: 2,
          name: 'Màu sắc',
          values: [{ id: COLOR_BLACK, value: 'Đen', hexCode: '#1A1A1A' }],
        },
      ],
      variants: [
        {
          id: 'black',
          sku: 'B',
          price: 150000,
          salePrice: null,
          inStock: true,
          optionValueIds: [SIZE_S, COLOR_BLACK],
        },
        {
          id: 'plain',
          sku: 'A',
          price: 100000,
          salePrice: null,
          inStock: true,
          optionValueIds: [SIZE_S],
        },
      ],
    });

    const { result } = renderHook(() => useVariantSelection(product));

    expect(result.current.variant?.id).toBe('plain');
    expect(result.current.selection).toEqual({ 1: SIZE_S });
  });

  it('can still select the variant with more values', () => {
    const product = makeProductDetail({
      options: [
        { id: 1, name: 'Size', values: [{ id: SIZE_S, value: 'S', hexCode: null }] },
        {
          id: 2,
          name: 'Màu sắc',
          values: [{ id: COLOR_BLACK, value: 'Đen', hexCode: '#1A1A1A' }],
        },
      ],
      variants: [
        {
          id: 'plain',
          sku: 'A',
          price: 100000,
          salePrice: null,
          inStock: true,
          optionValueIds: [SIZE_S],
        },
        {
          id: 'black',
          sku: 'B',
          price: 150000,
          salePrice: null,
          inStock: true,
          optionValueIds: [SIZE_S, COLOR_BLACK],
        },
      ],
    });
    const { result } = renderHook(() => useVariantSelection(product));

    act(() => result.current.selectValue(2, COLOR_BLACK));

    expect(result.current.variant?.id).toBe('black');
  });

  it('uses the only variant of a product without options', () => {
    const product = makeProductDetail({
      options: [],
      variants: [
        { id: 'only', sku: 'X', price: 1000, salePrice: null, inStock: true, optionValueIds: [] },
      ],
    });

    const { result } = renderHook(() => useVariantSelection(product));

    expect(result.current.variant?.id).toBe('only');
  });

  it('switches variant when a value is selected and keeps the other choices', () => {
    const { result } = renderHook(() => useVariantSelection(makeProductDetail()));

    act(() => result.current.selectValue(SIZE_OPTION, SIZE_M));

    expect(result.current.variant?.id).toBe('v3');
    expect(result.current.selection).toEqual({
      [SIZE_OPTION]: SIZE_M,
      [COLOR_OPTION]: COLOR_BLACK,
    });
  });

  it('moves to a variant that has the chosen value when the combination does not exist', () => {
    const { result } = renderHook(() => useVariantSelection(makeProductDetail()));
    act(() => result.current.selectValue(SIZE_OPTION, SIZE_M));

    act(() => result.current.selectValue(COLOR_OPTION, COLOR_WHITE));

    expect(result.current.variant?.id).toBe('v2');
    expect(result.current.selection).toEqual({
      [SIZE_OPTION]: SIZE_S,
      [COLOR_OPTION]: COLOR_WHITE,
    });
  });

  it('keeps the selection when the chosen value belongs to no variant', () => {
    const { result } = renderHook(() => useVariantSelection(makeProductDetail()));
    const before = result.current.selection;

    act(() => result.current.selectValue(SIZE_OPTION, 999));

    expect(result.current.selection).toEqual(before);
  });

  it('marks a value unavailable when no in-stock variant has it with the other choices', () => {
    const { result } = renderHook(() => useVariantSelection(makeProductDetail()));

    expect(result.current.isValueAvailable(COLOR_OPTION, COLOR_WHITE)).toBe(false);
    expect(result.current.isValueAvailable(COLOR_OPTION, COLOR_BLACK)).toBe(true);
    expect(result.current.isValueAvailable(SIZE_OPTION, SIZE_M)).toBe(true);
  });

  describe('images', () => {
    const linkedImages = [
      { path: 'images/black.jpg', optionValueId: COLOR_BLACK },
      { path: 'images/white.jpg', optionValueId: COLOR_WHITE },
      { path: 'images/any.jpg', optionValueId: null },
    ];

    it('shows the images of the selected colour and the ones that fit every colour', () => {
      const { result } = renderHook(() =>
        useVariantSelection(makeProductDetail({ images: linkedImages }))
      );

      expect(result.current.images.map((image) => image.path)).toEqual([
        'images/black.jpg',
        'images/any.jpg',
      ]);

      act(() => result.current.selectValue(COLOR_OPTION, COLOR_WHITE));

      expect(result.current.images.map((image) => image.path)).toEqual([
        'images/white.jpg',
        'images/any.jpg',
      ]);
    });

    it('is not changed by the size', () => {
      const { result } = renderHook(() =>
        useVariantSelection(makeProductDetail({ images: linkedImages }))
      );

      act(() => result.current.selectValue(SIZE_OPTION, SIZE_S));

      expect(result.current.images.map((image) => image.path)).toEqual([
        'images/black.jpg',
        'images/any.jpg',
      ]);
    });

    it('shows every image when none is linked to a colour', () => {
      const { result } = renderHook(() => useVariantSelection(makeProductDetail()));

      expect(result.current.images).toHaveLength(2);
    });

    it('falls back to every image when the selected colour has none', () => {
      const onlyWhite = [
        { path: 'images/white.jpg', optionValueId: COLOR_WHITE },
        { path: 'images/white-2.jpg', optionValueId: COLOR_WHITE },
      ];
      const { result } = renderHook(() =>
        useVariantSelection(makeProductDetail({ images: onlyWhite }))
      );

      expect(result.current.images.map((image) => image.path)).toEqual([
        'images/white.jpg',
        'images/white-2.jpg',
      ]);
    });

    it('has no images for a product without images', () => {
      const { result } = renderHook(() => useVariantSelection(makeProductDetail({ images: [] })));

      expect(result.current.images).toEqual([]);
    });
  });

  it('starts on the variant and quantity named in the URL', () => {
    const { result } = renderHook(() => useVariantSelection(makeProductDetail()), {
      route: '/products/ao-thun?variant=v2&quantity=3',
    });

    expect(result.current.variant?.id).toBe('v2');
    expect(result.current.quantity).toBe(3);
  });

  it.each([
    ['nope', 'abc', 1],
    ['', '-4', 1],
    ['nope', '2.7', 2],
    ['nope', '1000', MAX_QUANTITY],
  ])('ignores a bad variant "%s" and limits quantity "%s"', (variant, quantity, expected) => {
    const { result } = renderHook(() => useVariantSelection(makeProductDetail()), {
      route: `/products/ao-thun?variant=${variant}&quantity=${quantity}`,
    });

    expect(result.current.variant?.id).toBe('v3');
    expect(result.current.quantity).toBe(expected);
  });

  it('keeps the quantity between 1 and the maximum', () => {
    const { result } = renderHook(() => useVariantSelection(makeProductDetail()));

    act(() => result.current.setQuantity(5));
    expect(result.current.quantity).toBe(5);

    act(() => result.current.setQuantity(0));
    expect(result.current.quantity).toBe(1);

    act(() => result.current.setQuantity(MAX_QUANTITY + 1));
    expect(result.current.quantity).toBe(MAX_QUANTITY);
  });
});
