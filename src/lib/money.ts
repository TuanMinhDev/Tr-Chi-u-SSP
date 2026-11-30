const vnd = new Intl.NumberFormat("vi-VN");

/** 45000 → "45.000đ" */
export function formatVnd(amount: number): string {
  return `${vnd.format(amount)}đ`;
}

/** Làm tròn đến bội số gần nhất của `unit` (vd 1.000đ) */
export function roundToUnit(amount: number, unit: number): number {
  return Math.round(amount / unit) * unit;
}

/** Làm tròn xuống bội số của `unit` */
export function floorToUnit(amount: number, unit: number): number {
  return Math.floor(amount / unit) * unit;
}

export function sum(values: number[]): number {
  return values.reduce((total, v) => total + v, 0);
}
