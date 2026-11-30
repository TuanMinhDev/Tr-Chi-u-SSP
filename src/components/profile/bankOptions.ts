import { BANKS } from "@/lib/banks";

/** Danh sách chọn ngân hàng: "Vietcombank — Ngân hàng TMCP Ngoại Thương…" (gõ để tìm) */
export const BANK_OPTIONS = BANKS.map((b) => ({ value: b.bin, label: `${b.shortName} — ${b.name}` }));
