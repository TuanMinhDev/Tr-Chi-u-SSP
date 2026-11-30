"use client";

import { Alert, Avatar, Badge, Button, Group, Paper, Progress, Skeleton, Stack, Text, ThemeIcon } from "@mantine/core";
import { DrinkIcon } from "@/components/drink/DrinkIcon";
import { ItemPrices } from "@/components/bill/ItemPrices";
import { IconCamera, IconCheck, IconChevronRight, IconSparkles } from "@tabler/icons-react";
import type { ScanLine, ScanState } from "@/client/bills/scanStream";
import { formatVnd } from "@/lib/money";
import classes from "./ScanProgress.module.css";

interface Props {
  scan: ScanState;
  /** Ảnh vừa chọn (object URL) để hiện ở trên */
  previews: string[];
  onRetake: () => void;
  onReview: () => void;
  retaking: boolean;
}

/** Màn AI đang đọc: ảnh ở trên, món nào đọc xong hiện ngay (ai · món gì · bao nhiêu tiền) */
export function ScanProgress({ scan, previews, onRetake, onReview, retaking }: Props) {
  const done = scan.phase === "done";
  const failed = scan.phase === "failed";
  const found = scan.items.length;
  const expected = Math.max(scan.itemCount ?? 0, found);
  const waiting = done || failed ? 0 : Math.min(3, Math.max(expected - found, expected === 0 ? 3 : 0));
  const total = scan.items.reduce((t, i) => t + i.amount, 0);
  const scanError = scan.result?.scanError ?? null;

  return (
    <Stack gap="md">
      <div className={classes.photo}>
        {previews[0] && <img src={previews[0]} alt="Ảnh hoá đơn" className={classes.image} />}
        {previews.length > 1 && <Badge className={classes.count}>{previews.length} ảnh</Badge>}
        {!done && !failed && <div className={classes.scanLine} />}
      </div>

      <Paper radius="xl" p="md" withBorder className={classes.card}>
        <Group gap="sm" wrap="nowrap" align="flex-start">
          <ThemeIcon size={40} radius="md" variant="light" color={done ? "teal" : "brand"} className={done ? "tc-pop" : classes.pulse}>
            {done ? <IconCheck size={22} /> : <IconSparkles size={22} />}
          </ThemeIcon>
          <div style={{ minWidth: 0 }}>
            <Text fw={700}>{headline(scan, found)}</Text>
            <Text size="sm" c="dimmed">
              {subline(scan, found, expected, total)}
            </Text>
          </div>
        </Group>

        <Progress
          mt="md"
          radius="xl"
          size="sm"
          color={done ? "teal" : "brand"}
          value={done ? 100 : expected > 0 ? Math.max(8, (found / expected) * 100) : 12}
          striped={!done && !failed}
          animated={!done && !failed}
        />

        {scanError && (
          <Alert mt="md" color="yellow" radius="md" p="sm">
            <Text size="sm">{scanError}</Text>
          </Alert>
        )}
        {failed && scan.error && (
          <Alert mt="md" color="red" radius="md" p="sm">
            <Text size="sm">{scan.error}</Text>
          </Alert>
        )}

        <Stack gap={10} mt="md" className="tc-stagger">
          {scan.items.map((line, i) => (
            <LineRow key={`${i}-${line.personName ?? line.name}`} line={line} showMatch={done} />
          ))}
          {Array.from({ length: waiting }, (_, i) => (
            <Group key={`s${i}`} justify="space-between">
              <Skeleton h={12} w={`${55 - i * 10}%`} radius="xl" />
              <Skeleton h={12} w={64} radius="xl" />
            </Group>
          ))}
        </Stack>
      </Paper>

      <Group gap="sm" wrap="nowrap">
        <Button variant="default" size="md" leftSection={<IconCamera size={18} />} onClick={onRetake} loading={retaking}>
          Chụp lại
        </Button>
        <Button size="md" style={{ flex: 1 }} rightSection={<IconChevronRight size={18} />} disabled={!done} onClick={onReview}>
          Kiểm tra & sửa
        </Button>
      </Group>
    </Stack>
  );
}

function LineRow({ line, showMatch }: { line: ScanLine; showMatch: boolean }) {
  const person = line.personName;
  return (
    <Group justify="space-between" wrap="nowrap" gap="sm">
      <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
        {person ? <Avatar name={person} color="initials" size={28} radius="xl" /> : <DrinkIcon name={line.name} size={30} />}
        <div style={{ minWidth: 0 }}>
          <Text size="sm" fw={person ? 600 : 500} lineClamp={1}>
            {person ?? line.name}
            {!person && line.quantity > 1 && <Text span c="dimmed"> × {line.quantity}</Text>}
          </Text>
          {person && !line.name.startsWith("Phần của") && (
            <Text size="xs" c="dimmed" lineClamp={2}>
              {line.name}
            </Text>
          )}
          <ItemPrices listPrice={line.listPrice ?? 0} salePrice={line.salePrice ?? 0} amount={line.amount} />
          {person && showMatch && (
            <Text size="xs" c={line.member ? "teal.8" : "orange.8"}>
              {line.member ? `→ ${line.member}` : "Chưa ghép được — chọn ở bước sau"}
            </Text>
          )}
        </div>
      </Group>
      <Text fw={700} className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
        {formatVnd(line.amount)}
      </Text>
    </Group>
  );
}

function headline(scan: ScanState, found: number): string {
  if (scan.phase === "uploading") return "Đang gửi ảnh…";
  if (scan.phase === "failed") return "Chưa đọc được";
  if (scan.phase === "done") return scan.result?.scanError ? "AI chưa đọc được" : `Đọc xong ${found} dòng`;
  return "AI đang đọc hoá đơn…";
}

function subline(scan: ScanState, found: number, expected: number, total: number): string {
  if (scan.phase === "uploading") return "Nén ảnh và gửi cho AI";
  if (scan.phase === "failed") return "Thử chụp lại, hoặc nhập tay";
  if (scan.phase === "done") {
    if (scan.result?.scanError) return "Ảnh đã lưu — bấm Kiểm tra & sửa để nhập tay";
    return `Tổng ${formatVnd(total)}${scan.result?.isGroupOrder ? " · đơn hàng nhóm" : ""} · kiểm tra rồi chia nhé`;
  }
  return expected > 0 ? `Đã nhận ra ${found}/${expected} dòng · còn vài giây` : "Thường mất 5–20 giây";
}
