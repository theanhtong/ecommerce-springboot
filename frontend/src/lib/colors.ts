const COLOR_HEX: Record<string, string> = {
  "đen": "#1f1f1f",
  "trắng": "#f4f1ea",
  "xám": "#8a8a8a",
  "ghi": "#9a9a95",
  "xanh": "#3d5a80",
  "xanh navy": "#1f2f4f",
  "navy": "#1f2f4f",
  "xanh dương": "#2f5d9e",
  "xanh lá": "#4f7a4a",
  "rêu": "#6b7045",
  "be": "#d8c3a5",
  "kem": "#efe6d2",
  "nâu": "#7a5136",
  "đỏ": "#9b2c2c",
  "hồng": "#e7a6b4",
  "vàng": "#d9b44a",
  "cam": "#d9773b",
  "tím": "#6b4c8a",
};


export function colorHex(name: string): string {
  return COLOR_HEX[name.trim().toLowerCase()] ?? "#c9c9c9";
}

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];

export function sortSizes(sizes: string[]): string[] {
  const rank = (s: string) => {
    const i = SIZE_ORDER.indexOf(s.toUpperCase());
    return i === -1 ? SIZE_ORDER.length + (Number(s) || 0) : i;
  };
  return [...sizes].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}
