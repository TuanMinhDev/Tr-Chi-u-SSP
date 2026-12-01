"use client";

import { Text } from "@mantine/core";
import type { ReactNode } from "react";
import type { IBank } from "@/client/auth/auth.type";
import { BankLogo } from "@/components/BankLogo";
import { CopyIconButton } from "@/components/CopyIconButton";
import { formatVnd } from "@/lib/money";
import classes from "./Pay.module.css";

interface Props {
  qrUrl: string;
  bank: IBank;
  amount: number;
  note: string;
}

/**
 * Mã VietQR (ảnh VietQR có logo ngân hàng, như app cũ) bên trái + thông tin chuyển khoản bên phải, có nút chép.
 * Chạm vào mã mở ảnh to (lưu ảnh / quét bằng máy khác). Khung rộng (máy tính) thì mã to hơn, thông tin chia 2 cột.
 */
export function VietQrCard({ qrUrl, bank, amount, note }: Props) {
  return (
    <div className={classes.qrWrap}>
      <div className={classes.qrBox}>
        <a href={qrUrl} target="_blank" rel="noreferrer" className={classes.qrLink} aria-label="Mở mã QR cỡ lớn">
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh ngoài (VietQR), không qua bộ tối ưu ảnh của Next */}
          <img src={qrUrl} alt={`Mã VietQR chuyển ${formatVnd(amount)}`} className={classes.qrImg} />
        </a>
        <div className={classes.kvs}>
          <Kv label="Ngân hàng">
            <BankLogo bin={bank.bin} size={18} />
            {bank.shortName}
          </Kv>
          <Kv label="Số tài khoản" copy={bank.accountNo}>
            {bank.accountNo}
          </Kv>
          <Kv label="Chủ tài khoản">{bank.accountName}</Kv>
          <Kv label="Số tiền" copy={String(amount)}>
            {formatVnd(amount)}
          </Kv>
          <Kv label="Nội dung" copy={note}>
            {note}
          </Kv>
        </div>
      </div>
      <Text size="xs" c="dimmed">
        Mở app ngân hàng → Quét QR — số tiền và nội dung đã điền sẵn
      </Text>
    </div>
  );
}

function Kv({ label, copy, children }: { label: string; copy?: string; children: ReactNode }) {
  return (
    <div className={classes.kv}>
      <small>{label}</small>
      <div className={classes.kvValue}>
        <span className={classes.kvText}>{children}</span>
        {copy && <CopyIconButton value={copy} label={label} />}
      </div>
    </div>
  );
}
