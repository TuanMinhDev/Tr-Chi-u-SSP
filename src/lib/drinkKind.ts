/**
 * Đoán loại món theo tên để vẽ icon (trà sữa, cà phê, trà trái cây, bánh, đồ ăn, trà nóng).
 * Chỉ dùng để hiện hình — không ảnh hưởng cách chia tiền.
 */
export type DrinkKind = "milk" | "coffee" | "fruit" | "cake" | "bowl" | "tea" | "ride";

const RULES: [DrinkKind, RegExp][] = [
  ["bowl", /mì|mỳ|bún|phở|cơm|xôi|cháo|lẩu|khoai|nem|xúc xích|bánh tráng|hướng dương|ăn vặt|gà|ốc|bò|trứng nướng/],
  ["cake", /bánh|tart|cookie|croissant|kem|chè|flan|pudding|tiramisu/],
  ["coffee", /cà phê|cafe|caphe|coffee|bạc xỉu|latte|cappu|espresso|americano|mocha/],
  ["milk", /sữa|milk|trân châu|matcha|kem cheese|kem muối/],
  ["fruit", /đào|cam|chanh|tắc|quất|vải|dâu|sả|ổi|xoài|dứa|thơm|nhiệt đới|mãng cầu|chanh leo|việt quất|sinh tố|nước ép|soda/],
];

export function drinkKind(name: string, isRide = false): DrinkKind {
  if (isRide) return "ride";
  const n = name.toLowerCase();
  for (const [kind, re] of RULES) if (re.test(n)) return kind;
  return "tea";
}
