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
    cartWithCount: (count: number) => `Giỏ hàng, ${count} sản phẩm`,
    addresses: 'Sổ địa chỉ',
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
    addedToCart: 'Đã thêm vào giỏ hàng.',
    viewCart: 'Xem giỏ hàng',
    addError: 'Không thể thêm vào giỏ hàng. Vui lòng thử lại.',
    soldOutError: 'Sản phẩm này vừa hết hàng.',
    cartFullError: 'Giỏ hàng đã đầy. Hãy xóa bớt sản phẩm để thêm mới.',
    quickBuy: 'Mua nhanh',
  },
  cart: {
    heading: 'Giỏ hàng',
    loading: 'Đang tải giỏ hàng',
    error: 'Không thể tải giỏ hàng. Vui lòng thử lại.',
    retry: 'Thử lại',
    empty: 'Giỏ hàng của bạn đang trống.',
    browse: 'Xem sản phẩm',
    unavailable: 'Sản phẩm không còn bán',
    remove: 'Xóa',
    removeLabel: (name: string) => `Xóa ${name} khỏi giỏ hàng`,
    quantityLabel: (name: string) => `Số lượng ${name}`,
    updateError: 'Không thể đổi số lượng. Vui lòng thử lại.',
    removeError: 'Không thể xóa sản phẩm. Vui lòng thử lại.',
    summary: 'Tóm tắt giỏ hàng',
    subtotal: 'Tạm tính',
    excluded: 'Không tính sản phẩm đã hết hàng hoặc không còn bán.',
    checkout: 'Đặt hàng',
    checkoutComingSoon: 'Tính năng đặt hàng sắp ra mắt.',
  },
  addresses: {
    heading: 'Sổ địa chỉ',
    add: 'Thêm địa chỉ',
    loading: 'Đang tải địa chỉ',
    error: 'Không thể tải địa chỉ. Vui lòng thử lại.',
    retry: 'Thử lại',
    empty: 'Bạn chưa có địa chỉ nào. Thêm địa chỉ để nhận hàng.',
    limitReached: (limit: number) =>
      `Bạn đã lưu tối đa ${limit} địa chỉ. Hãy xóa bớt để thêm địa chỉ mới.`,
    defaultBadge: 'Mặc định',
    edit: 'Sửa',
    remove: 'Xóa',
    setDefault: 'Đặt làm mặc định',
    editLabel: (name: string) => `Sửa địa chỉ của ${name}`,
    removeLabel: (name: string) => `Xóa địa chỉ của ${name}`,
    setDefaultLabel: (name: string) => `Đặt địa chỉ của ${name} làm mặc định`,
    keepDefaultHint: 'Muốn xóa địa chỉ này, hãy đặt một địa chỉ khác làm mặc định trước.',
    setDefaultError: 'Không thể đổi địa chỉ mặc định. Vui lòng thử lại.',
    form: {
      createTitle: 'Thêm địa chỉ',
      editTitle: 'Sửa địa chỉ',
      promptTitle: 'Thêm địa chỉ giao hàng',
      promptMessage: 'Lưu một địa chỉ để đặt hàng nhanh hơn.',
      recipientName: 'Họ và tên người nhận',
      phone: 'Số điện thoại',
      addressLine: 'Số nhà, tên đường',
      ward: 'Phường / Xã',
      province: 'Tỉnh / Thành phố',
      isDefault: 'Đặt làm địa chỉ mặc định',
      save: 'Lưu địa chỉ',
      cancel: 'Hủy',
      later: 'Để sau',
      saveError: 'Không thể lưu địa chỉ. Vui lòng thử lại.',
      required: 'Vui lòng nhập thông tin này.',
      tooLong: (max: number) => `Tối đa ${max} ký tự.`,
      invalidCharacters: 'Không được chứa ký tự điều khiển hoặc xuống dòng.',
      invalidPhone: 'Số điện thoại gồm 10 chữ số và bắt đầu bằng 0.',
    },
    removeDialog: {
      title: 'Xóa địa chỉ?',
      message: (name: string, address: string) => `Địa chỉ của ${name} tại ${address} sẽ bị xóa.`,
      confirm: 'Xóa địa chỉ',
      cancel: 'Giữ lại',
      error: 'Không thể xóa địa chỉ. Vui lòng thử lại.',
    },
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
