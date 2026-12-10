const vnd = (raw: string) => `${raw.replace(/\D/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".")}₫`;

const EXACT: Record<string, string> = {
  "Order placed": "Đặt hàng thành công",
  "Cancelled by customer": "Khách huỷ đơn",
  "Payment not received in time": "Quá hạn thanh toán, đơn tự huỷ",
  "Payment refunded": "Đã hoàn tiền",
};

const PATTERNS: Array<[RegExp, (m: RegExpMatchArray) => string]> = [
  [/^Bank transfer of ([\d.]+)(?: VND)? received, order is paid(?: \(overpaid by ([\d.]+)(?: VND)?\))?(?: \(short by ([\d.]+)(?: VND)? within tolerance\))?$/, (m) => `Đã nhận chuyển khoản ${vnd(m[1])}${m[2] ? `, dư ${vnd(m[2])}` : ""}${m[3] ? `, thiếu ${vnd(m[3])} được bỏ qua` : ""}`],
  [/^Partial bank transfer of ([\d.]+)(?: VND)? received, ([\d.]+)(?: VND)? remaining$/, (m) => `Đã nhận ${vnd(m[1])}, còn thiếu ${vnd(m[2])}`],
  [/^Partial payment of ([\d.]+)(?: VND)? was received, refund required$/, (m) => `Đã nhận trước ${vnd(m[1])}, cần hoàn tiền cho khách`],
  [/^Extra bank transfer of ([\d.]+)(?: VND)? received, refund required$/, (m) => `Nhận thêm chuyển khoản ${vnd(m[1])}, cần hoàn tiền`],
  [/^Bank transfer of ([\d.]+)(?: VND)? received after the order was closed, refund required$/, (m) => `Nhận chuyển khoản ${vnd(m[1])} sau khi đơn đã đóng, cần hoàn tiền`],
  [/^Payment refunded: (.+)$/, (m) => `Đã hoàn tiền: ${m[1]}`],
  [/^Admin changed shipping address from \[.*\] to \[(.*)\]$/, (m) => `Shop đổi địa chỉ giao thành ${m[1]}`],
  [/^Admin updated items: .*, total ([\d.]+)(?: VND)? -> ([\d.]+)(?: VND)?$/, (m) => `Shop cập nhật số lượng sản phẩm, tổng tiền ${vnd(m[1])} → ${vnd(m[2])}`],
];

export function translateNote(note: string | null | undefined): string | null {
  if (!note) return null;
  const [main, extra] = note.split(/\. Note: /);
  let text = EXACT[main];
  if (!text) {
    for (const [re, fn] of PATTERNS) {
      const m = main.match(re);
      if (m) {
        text = fn(m);
        break;
      }
    }
  }
  text ??= main;
  return extra ? `${text}. Ghi chú: ${extra}` : text;
}
