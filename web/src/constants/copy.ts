type PaginationItemType =
  'page' | 'first' | 'last' | 'next' | 'previous' | 'start-ellipsis' | 'end-ellipsis';

export const COPY = {
  brand: 'Necom',
  footer: 'Necom - đơn giản phong cách',
  loading: 'Đang tải',
  header: {
    login: 'Đăng nhập',
    logout: 'Đăng xuất',
    cart: 'Giỏ hàng',
  },
  auth: {
    redirecting: 'Đang chuyển đến trang đăng nhập',
  },
  products: {
    heading: 'Sản phẩm',
    searchPlaceholder: 'Tìm sản phẩm theo tên',
    searchLabel: 'Tìm kiếm sản phẩm',
    clearSearch: 'Xóa tìm kiếm',
    sortLabel: 'Sắp xếp',
    sortOptions: {
      newest: 'Mới nhất',
      'name-asc': 'Tên A-Z',
      'name-desc': 'Tên Z-A',
    },
    outOfStock: 'Hết hàng',
    priceUnavailable: 'Chưa có giá',
    noImage: 'Chưa có ảnh',
    loading: 'Đang tải sản phẩm',
    error: 'Không thể tải danh sách sản phẩm. Vui lòng thử lại.',
    retry: 'Thử lại',
    emptyCatalog: 'Chưa có sản phẩm nào.',
    emptySearch: 'Không tìm thấy sản phẩm nào phù hợp với tìm kiếm của bạn.',
    pagination: 'Phân trang',
    discount: (percent: number) => `-${percent}%`,
    paginationItem: (type: PaginationItemType, page: number | null, selected: boolean): string => {
      switch (type) {
        case 'page':
          return selected ? `Trang ${page}, trang hiện tại` : `Trang ${page}`;
        case 'first':
          return 'Trang đầu';
        case 'last':
          return 'Trang cuối';
        case 'next':
          return 'Trang sau';
        case 'previous':
          return 'Trang trước';
        case 'start-ellipsis':
        case 'end-ellipsis':
          return 'Các trang khác';
      }
    },
  },
  productDetail: {
    backToList: 'Quay lại danh sách sản phẩm',
    loading: 'Đang tải sản phẩm',
    error: 'Không thể tải sản phẩm. Vui lòng thử lại.',
    retry: 'Thử lại',
    notFoundTitle: 'Không tìm thấy sản phẩm',
    notFoundMessage: 'Sản phẩm bạn tìm không tồn tại hoặc đã ngừng bán.',
    gallery: 'Hình ảnh sản phẩm',
    zoomImage: 'Xem ảnh toàn màn hình',
    showImage: (current: number, total: number) => `Xem ảnh ${current} trên ${total}`,
    imageCounter: (current: number, total: number) => `${current} / ${total}`,
    closeImage: 'Đóng',
    previousImage: 'Ảnh trước',
    nextImage: 'Ảnh sau',
    productCode: 'Mã sản phẩm',
    description: 'Mô tả sản phẩm',
    quantity: 'Số lượng',
    increaseQuantity: 'Tăng số lượng',
    decreaseQuantity: 'Giảm số lượng',
    addToCart: 'Thêm vào giỏ hàng',
    cartComingSoon: 'Tính năng giỏ hàng sắp ra mắt.',
    quickBuy: 'Mua nhanh',
  },
  notFound: {
    title: 'Không tìm thấy trang',
    message: 'Trang bạn tìm không tồn tại hoặc đã bị di chuyển.',
    backHome: 'Về trang chủ',
  },
  errorBoundary: {
    title: 'Đã xảy ra lỗi',
    message: 'Có lỗi không mong muốn. Vui lòng tải lại trang.',
    reload: 'Tải lại trang',
  },
} as const;
