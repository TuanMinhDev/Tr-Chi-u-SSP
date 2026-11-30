"use client";

import { Group, Image, Paper, Stack, Text } from "@mantine/core";
import type { IBank } from "@/client/auth/auth.type";
import { CopyIconButton } from "@/components/CopyIconButton";
import { formatVnd } from "@/lib/money";

interface Props {
  qrUrl: string;
  bank: IBank;
  amount: number;
  note: string;
}

/** Mã VietQR + thông tin chuyển khoản, có nút chép từng dòng (khi không quét được) */
export function VietQrCard({ qrUrl, bank, amount, note }: Props) {
  return (
    <Paper radius="lg" p="md" withBorder style={{ borderColor: "var(--app-border)" }}>
      <Stack gap="sm" align="center">
        <Image src={qrUrl} alt={`Mã VietQR chuyển ${formatVnd(amount)}`} w={240} h={240} fit="contain" radius="md" />
        <Text size="xs" c="dimmed" ta="center">
          Mở app ngân hàng → Quét QR — số tiền và nội dung đã điền sẵn
        </Text>
        <Stack gap={4} w="100%">
          <CopyRow label="Ngân hàng" value={bank.shortName} />
          <CopyRow label="Số tài khoản" value={bank.accountNo} copy />
          <CopyRow label="Chủ tài khoản" value={bank.accountName} />
          <CopyRow label="Số tiền" display={formatVnd(amount)} value={String(amount)} copy />
          <CopyRow label="Nội dung" value={note} copy />
        </Stack>
      </Stack>
    </Paper>
  );
}

function CopyRow({ label, value, display, copy }: { label: string; value: string; display?: string; copy?: boolean }) {
  return (
    <Group justify="space-between" wrap="nowrap" gap="xs" mih={30}>
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Group gap={4} wrap="nowrap" style={{ minWidth: 0 }}>
        <Text size="sm" fw={600} className="tabular-nums" lineClamp={1}>
          {display ?? value}
        </Text>
        {copy && <CopyIconButton value={value} label={label} />}
      </Group>
    </Group>
  );
}
