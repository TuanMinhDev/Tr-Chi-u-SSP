"use client";

import { Anchor, Badge, Group, Image, Stack, Text, ThemeIcon } from "@mantine/core";
import Link from "next/link";
import { billImageUrl } from "@/client/bills/bills.api";
import type { IHistoryEntry } from "@/client/history/history.type";
import { IMAGE_KEEP_DAYS } from "@/lib/constants";
import { formatDate } from "@/lib/date";
import { formatTime } from "@/lib/history";
import { formatVnd } from "@/lib/money";
import { ProofImage } from "../bill/detail/ProofImage";
import { MoneyText } from "../MoneyText";
import { entryView, sentBreakdown } from "./entryView";

const fullTime = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "full", timeStyle: "medium" });

/** Báo trả tiền → kèm phần phải trả của khoản để đối chiếu */
const CLAIM_TYPES = new Set(["CLAIM", "CLAIM_NO_PROOF", "CLAIM_CASH", "RECEIVE_CASH", "CONFIRM", "AUTO_CONFIRM"]);

/** Một hoạt động: giờ · biểu tượng · ai làm gì · hoá đơn nào · số tiền · ghi chú · ảnh */
export function HistoryEntryRow({ entry, meId }: { entry: IHistoryEntry; meId: number }) {
  const view = entryView(entry, meId);
  const Icon = view.icon;
  const billHref = `/bills/${entry.bill.id}`;
  const scanImages = entry.source === "bill" && entry.type === "SCAN" ? entry.imageCount : 0;
  const liveImages = entry.source === "bill" && entry.type === "SCAN" ? entry.liveImageCount : 0;

  return (
    <Group wrap="nowrap" align="flex-start" gap="sm" py="sm">
      <Text
        component="time"
        dateTime={entry.at}
        title={fullTime.format(new Date(entry.at))}
        fw={700}
        size="sm"
        className="tabular-nums"
        w={40}
        pt={6}
        style={{ flexShrink: 0 }}
      >
        {formatTime(entry.at)}
      </Text>
      <ThemeIcon variant="light" color={view.color} radius="xl" size={32} style={{ flexShrink: 0 }}>
        <Icon size={18} />
      </ThemeIcon>

      <Stack gap={3} style={{ flex: 1, minWidth: 0 }}>
        <Group gap="xs" wrap="nowrap" justify="space-between" align="flex-start">
          <Text size="sm" fw={600} style={{ minWidth: 0 }}>
            {view.title}
          </Text>
          {view.amount !== null && (
            <MoneyText
              value={view.amount}
              size="sm"
              fw={700}
              td={view.amountStruck ? "line-through" : undefined}
              c={view.amountStruck ? "dimmed" : undefined}
              style={{ flexShrink: 0, whiteSpace: "nowrap" }}
            />
          )}
        </Group>

        <Anchor component={Link} href={billHref} size="xs" lineClamp={1}>
          {entry.bill.title} · {formatDate(entry.bill.billDate)} · {entry.bill.room}
        </Anchor>

        {(view.badge || scanImages > 0) && (
          <Group gap={6}>
            {view.badge && (
              <Badge size="xs" color={view.badge.color}>
                {view.badge.label}
              </Badge>
            )}
            {scanImages > 0 && (
              <Text size="xs" c="dimmed">
                {imageCountText(scanImages, liveImages)}
              </Text>
            )}
          </Group>
        )}

        {entry.source === "bill" && entry.type === "SENT" && (
          <Text size="xs" c="dimmed">
            {sentBreakdown(entry, meId)}
          </Text>
        )}
        {entry.source === "share" && entry.batch && (
          <Text size="xs" fw={600} c="brand.8">
            Trả gộp {entry.batch.count} hoá đơn trong 1 lần · tổng {formatVnd(entry.batch.total)}
          </Text>
        )}
        {entry.source === "share" && CLAIM_TYPES.has(entry.type) && (
          <Text size="xs" c="dimmed">
            Phần phải trả {formatVnd(entry.shareAmount)}
          </Text>
        )}
        {entry.source === "share" && entry.imageExpired && (
          <Text size="xs" c="dimmed">
            Ảnh bill đã tự xoá sau {IMAGE_KEEP_DAYS} ngày
          </Text>
        )}
        {entry.source === "share" && entry.note && !(entry.batch && entry.note.startsWith("Trả gộp")) && (
          <Text size="xs" c="dimmed" fs="italic">
            “{entry.note}”
          </Text>
        )}
      </Stack>

      {liveImages > 0 && (
        <Link href={billHref} aria-label="Xem hoá đơn" style={{ flexShrink: 0 }}>
          <Image src={billImageUrl(entry.bill.id, 0)} alt="Ảnh hoá đơn" w={44} h={44} radius="sm" fit="cover" loading="lazy" />
        </Link>
      )}
      {entry.source === "share" && entry.hasImage && (
        <div style={{ flexShrink: 0 }}>
          <ProofImage eventId={entry.eventId} size={44} />
        </div>
      )}
    </Group>
  );
}

/** "2 ảnh" · "2 ảnh · đã tự xoá sau {IMAGE_KEEP_DAYS} ngày" · "1/2 ảnh còn xem được" */
function imageCountText(total: number, live: number): string {
  if (live === total) return `${total} ảnh`;
  if (live === 0) return `${total} ảnh · đã tự xoá sau ${IMAGE_KEEP_DAYS} ngày`;
  return `${live}/${total} ảnh còn xem được`;
}
