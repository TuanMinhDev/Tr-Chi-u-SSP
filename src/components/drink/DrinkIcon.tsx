import { drinkKind, type DrinkKind } from "@/lib/drinkKind";
import { DrinkArt } from "./DrinkArt";

/** Màu nền ô icon theo loại món */
export const DRINK_TILE: Record<DrinkKind, string> = {
  milk: "#f7e9dc",
  coffee: "#efe4da",
  fruit: "#fde9d9",
  cake: "#fcf0d4",
  bowl: "#fbefe2",
  tea: "#f1ebe4",
  ride: "#e3f2f4",
};

interface Props {
  /** Tên món — app tự đoán loại (trà sữa, cà phê, trà trái cây, bánh, đồ ăn…) */
  name?: string;
  kind?: DrinkKind;
  /** Cạnh ô vuông (px) */
  size?: number;
}

/** Ô icon món nhỏ cạnh tên món: chỉ để nhìn cho nhanh, không ảnh hưởng tiền */
export function DrinkIcon({ name = "", kind, size = 36 }: Props) {
  const k = kind ?? drinkKind(name);
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.3),
        background: DRINK_TILE[k],
        display: "inline-grid",
        placeItems: "center",
        flex: "none",
      }}
    >
      <svg viewBox="0 0 40 40" width={size * 0.8} height={size * 0.8}>
        <DrinkArt kind={k} />
      </svg>
    </span>
  );
}
