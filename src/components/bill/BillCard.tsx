import { Card, Group, Image, Stack, Text } from "@mantine/core";
import { IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";
import type { IBillSummary } from "@/client/bills/bills.type";
import { formatDate } from "@/lib/date";
import { formatVnd } from "@/lib/money";
import { BillStatusBadge, ShareStatusBadge } from "./StatusBadge";

/** Một dòng hoá đơn trong danh sách: ảnh đơn thu nhỏ, tên quán, ngày, phòng, tổng, phần của tôi */
export function BillCard({ bill, showRoom = true }: { bill: IBillSummary; showRoom?: boolean }) {
  const href = bill.status === "DRAFT" ? `/bills/${bill.id}/edit` : `/bills/${bill.id}`;
  const mine = bill.myShare && !bill.isPayer && bill.status !== "DRAFT" ? bill.myShare : null;

  return (
    <Card className="tc-press" component={Link} href={href} padding="sm" style={{ textDecoration: "none" }}>
      <Group justify="space-between" wrap="nowrap" gap="sm">
        {bill.hasImage && (
          <Image src={`/api/bills/${bill.id}/images/0`} alt="" w={44} h={56} radius="md" fit="cover" loading="lazy" style={{ flex: "none", border: "1px solid var(--app-border)" }} />
        )}
        <Stack gap={2} style={{ minWidth: 0, flex: 1 }}>
          <Group gap={6} wrap="nowrap">
            <Text fw={600} lineClamp={1}>
              {bill.title}
            </Text>
          </Group>
          <Text size="xs" c="dimmed" lineClamp={1}>
            {formatDate(bill.billDate)}
            {showRoom && ` · ${bill.room.name}`} · {bill.isPayer ? "Bạn trả" : `${bill.payer.displayName} trả`}
          </Text>
          <Group gap={6} mt={4}>
            <BillStatusBadge status={bill.status} size="sm" />
            {mine && <ShareStatusBadge status={mine.status} size="sm" />}
          </Group>
        </Stack>
        <Group gap={4} wrap="nowrap">
          <Stack gap={0} align="flex-end">
            <Text fw={700} className="tabular-nums">
              {formatVnd(mine ? (mine.outstanding > 0 ? mine.outstanding : mine.amount) : bill.total)}
            </Text>
            <Text size="xs" c="dimmed" style={{ whiteSpace: "nowrap" }}>
              {mine ? (mine.outstanding > 0 && mine.outstanding < mine.amount ? "bạn còn nợ" : "phần của bạn") : `${bill.participantCount} người`}
            </Text>
          </Stack>
          <IconChevronRight size={18} color="var(--mantine-color-gray-5)" />
        </Group>
      </Group>
    </Card>
  );
}
