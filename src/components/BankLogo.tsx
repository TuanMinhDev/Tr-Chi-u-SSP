"use client";

import { useState } from "react";
import { bankLogoUrl, findBank } from "@/lib/banks";

/** Logo ngân hàng (CDN của VietQR); không tải được thì hiện ô chữ tên viết tắt */
export function BankLogo({ bin, size = 28 }: { bin: string | null | undefined; size?: number }) {
  const [failed, setFailed] = useState(false);
  const bank = findBank(bin);
  if (!bank) return null;
  const url = bankLogoUrl(bank.bin);
  const box = { width: size, height: size, borderRadius: Math.round(size * 0.28), flex: "none" as const };

  if (url && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- ảnh ngoài (VietQR), không qua bộ tối ưu ảnh của Next
      <img
        src={url}
        alt={bank.shortName}
        onError={() => setFailed(true)}
        // Logo VietQR là hình chữ nhật dài → ô rộng gấp đôi cho dễ đọc
        style={{ ...box, width: size * 2, objectFit: "contain", padding: 2, background: "#fff", border: "1px solid var(--app-border)" }}
      />
    );
  }
  return (
    <span
      aria-label={bank.shortName}
      style={{
        ...box,
        display: "inline-grid",
        placeItems: "center",
        background: "var(--mantine-color-brand-7)",
        color: "#fff",
        fontSize: Math.max(8, Math.round(size * 0.3)),
        fontWeight: 800,
      }}
    >
      {(bank.code ?? bank.shortName).slice(0, 4)}
    </span>
  );
}
