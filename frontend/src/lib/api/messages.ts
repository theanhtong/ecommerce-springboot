import { isApiError } from "./errors";

const MESSAGES: Record<string, string> = {
  "Invalid email or password": "Email hoặc mật khẩu không đúng.",
  "Account is locked, please contact the shop": "Tài khoản đã bị khoá, vui lòng liên hệ shop.",
  "Payment link is invalid or has expired": "Liên kết thanh toán không hợp lệ hoặc đã hết hạn.",
  "Please verify your email before logging in": "Tài khoản chưa được kích hoạt. Mở email chúng tôi đã gửi và bấm liên kết xác thực để đăng nhập.",
  "Email is already registered": "Email này đã được đăng ký.",
  "Reset link is invalid or has expired": "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.",
  "Verification link is invalid or has expired": "Liên kết xác thực không hợp lệ hoặc đã hết hạn.",
  "Email is already verified": "Email đã được xác thực trước đó.",
  "Please wait a minute before requesting another verification email": "Vui lòng đợi một phút trước khi gửi lại email xác thực.",
  "Address is required": "Vui lòng chọn địa chỉ giao hàng.",
  "Address not found": "Không tìm thấy địa chỉ.",
  "Payment method is required": "Vui lòng chọn phương thức thanh toán.",
  "Bank transfer is not available right now, please choose COD": "Chuyển khoản tạm thời không khả dụng, vui lòng chọn thanh toán khi nhận hàng.",
  "Bank transfer orders must be paid before they can be confirmed": "Đơn chuyển khoản phải được thanh toán trước khi xác nhận.",
  "Order not found": "Không tìm thấy đơn hàng.",
  "Order can only be cancelled while it is pending, please contact the shop": "Chỉ huỷ được đơn đang chờ xác nhận, vui lòng liên hệ shop.",
  "Order has been paid, please contact the shop to cancel": "Đơn đã thanh toán, vui lòng liên hệ shop để huỷ.",
  "This order is paid on delivery": "Đơn này thanh toán khi nhận hàng.",
  "Cart item not found": "Không tìm thấy sản phẩm trong giỏ.",
  "Prices have changed, please review your order before placing it": "Giá sản phẩm vừa thay đổi. Vui lòng xem lại tổng tiền trước khi đặt hàng.",
  "Current password is incorrect": "Mật khẩu hiện tại không đúng.",
  "New password must be different from the current password": "Mật khẩu mới phải khác mật khẩu hiện tại.",
  "Customer not found": "Không tìm thấy khách hàng.",
  "Item not found": "Không tìm thấy sản phẩm.",
  "Payment not found": "Không tìm thấy giao dịch.",
  "Only unmatched payments can be assigned to an order": "Chỉ gán được giao dịch chưa khớp.",
  "Item needs at least one active model before it can be activated": "Sản phẩm cần ít nhất một phân loại đang bán mới bật bán được.",
  "Cannot delete the last model of an item, deactivate the item instead": "Không xoá được phân loại cuối cùng, hãy ẩn sản phẩm thay vì xoá.",
  "Model has been ordered and cannot be deleted, deactivate it instead": "Phân loại đã có đơn hàng nên không xoá được, hãy ẩn nó.",
  "Model is in customers' carts and cannot be deleted, deactivate it instead": "Phân loại đang nằm trong giỏ hàng của khách nên không xoá được, hãy tắt bán.",
  "Change must not be zero": "Số lượng thay đổi phải khác 0.",
  "Category name must contain letters or digits": "Tên danh mục phải có chữ hoặc số.",
  "No files uploaded": "Chưa chọn ảnh nào.",
  "Only REFUNDED can be set manually for now": "Hiện chỉ đặt tay được trạng thái Đã hoàn tiền.",
};

const PATTERNS: Array<[RegExp, (m: RegExpMatchArray) => string]> = [
  [/^(.+) \((.+)\): Out of stock$/, (m) => `${m[1]} (${m[2]}) đã hết hàng.`],
  [/^(.+) \((.+)\): Only (\d+) left in stock$/, (m) => `${m[1]} (${m[2]}) chỉ còn ${m[3]} sản phẩm.`],
  [/^(.+) \((.+)\): Product is no longer available$/, (m) => `${m[1]} (${m[2]}) không còn bán.`],
  [/^Category still has (\d+)/, (m) => `Danh mục còn ${m[1]} sản phẩm, chuyển sản phẩm sang danh mục khác trước khi xoá.`],
  [/^Cannot change order status from (\w+) to (\w+)/, () => "Không chuyển được sang trạng thái này."],
  [/^Insufficient stock for SKU (\S+)/, (m) => `Không đủ tồn kho cho ${m[1]}.`],
  [/^Slug '(.+)' /, (m) => `Slug "${m[1]}" đã được dùng.`],
  [/^Category '(.+)' /, (m) => `Danh mục "${m[1]}" đã tồn tại.`],
  [/^You can save at most (\d+)/, (m) => `Chỉ lưu được tối đa ${m[1]} địa chỉ.`],
  [/^Color '(.+)' size '(.+)' /, (m) => `Phân loại ${m[1]} / ${m[2]} đã tồn tại.`],
  [/^File '(.+)'/, (m) => `Ảnh "${m[1]}" không hợp lệ (chỉ JPG, PNG, WebP, tối đa 5MB).`],
  [/^Cart can contain at most (\d+) different products$/, (m) => `Giỏ hàng chỉ chứa tối đa ${m[1]} sản phẩm khác nhau.`],
  [/^Product option is no longer available/, () => "Phân loại này không còn bán, vui lòng xoá khỏi giỏ."],
  [/^Product option (.+) is out of stock$/, (m) => `Phân loại ${m[1]} đã hết hàng.`],
  [/^Only (\d+) left in stock for (.+)$/, (m) => `Chỉ còn ${m[1]} sản phẩm cho phân loại ${m[2]}.`],
];

const FIELD_MESSAGES: Record<string, string> = {
  "Email must not be blank": "Vui lòng nhập email.",
  "Email is not valid": "Email không hợp lệ.",
  "Email must be at most 255 characters": "Email tối đa 255 ký tự.",
  "Password must not be blank": "Vui lòng nhập mật khẩu.",
  "Password must be between 8 and 72 characters": "Mật khẩu cần từ 8 đến 72 ký tự.",
  "New password must not be blank": "Vui lòng nhập mật khẩu mới.",
  "New password must be between 8 and 72 characters": "Mật khẩu mới cần từ 8 đến 72 ký tự.",
  "Full name must not be blank": "Vui lòng nhập họ tên.",
  "Full name must be at most 100 characters": "Họ tên tối đa 100 ký tự.",
  "Phone number is not valid": "Số điện thoại không hợp lệ.",
  "Recipient name is required": "Vui lòng nhập tên người nhận.",
  "Recipient name must be at most 100 characters": "Tên người nhận tối đa 100 ký tự.",
  "Recipient phone is required": "Vui lòng nhập số điện thoại.",
  "Recipient phone must be a valid Vietnamese mobile number": "Số điện thoại không hợp lệ.",
  "Province is required": "Vui lòng nhập tỉnh / thành phố.",
  "Ward is required": "Vui lòng nhập phường / xã.",
  "Street address is required": "Vui lòng nhập số nhà, tên đường.",
  "Current password must not be blank": "Vui lòng nhập mật khẩu hiện tại.",
  "Name must not be blank": "Vui lòng nhập tên.",
  "Category name must not be blank": "Vui lòng nhập tên danh mục.",
  "Category is required": "Vui lòng chọn danh mục.",
  "Color must not be blank": "Vui lòng nhập màu.",
  "Size must not be blank": "Vui lòng nhập size.",
  "Price is required": "Vui lòng nhập giá.",
  "Price must not be negative": "Giá không được âm.",
  "Quantity must not be negative": "Số lượng không được âm.",
  "Model must have at least one image": "Cần ít nhất một ảnh.",
  "Model can have at most 10 images": "Tối đa 10 ảnh.",
  "Item must have at least one model": "Cần ít nhất một phân loại.",
  "Quantity must be at least 1": "Số lượng tối thiểu là 1.",
  "Quantity must be at most 999": "Số lượng tối đa là 999.",
};

export function errorMessage(error: unknown, fallback = "Đã có lỗi xảy ra, vui lòng thử lại."): string {
  if (!isApiError(error)) return "Không kết nối được máy chủ, vui lòng thử lại.";
  if (error.status === 429) return "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.";
  if (error.status >= 500) return fallback;
  if (MESSAGES[error.message]) return MESSAGES[error.message];
  for (const [re, fn] of PATTERNS) {
    const m = error.message.match(re);
    if (m) return fn(m);
  }
  return fallback;
}

export function fieldErrors(error: unknown): Record<string, string> {
  if (!isApiError(error)) return {};
  return Object.fromEntries(error.errors.map((e) => [e.field, FIELD_MESSAGES[e.message] ?? e.message]));
}
