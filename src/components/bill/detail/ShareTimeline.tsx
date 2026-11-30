import { Group, Stack, Text, Timeline } from "@mantine/core";
import type { IShareEvent } from "@/client/bills/bills.type";
import { formatDateTime } from "@/lib/date";
import { formatVnd } from "@/lib/money";
import { ProofImage } from "./ProofImage";

const LABEL: Record<IShareEvent["type"], (e: IShareEvent) => string> = {
  CLAIM: (e) => `${e.actor} báo đã chuyển ${formatVnd(e.amount ?? 0)} (có bill)`,
  CLAIM_NO_PROOF: (e) => `${e.actor} báo đã chuyển ${formatVnd(e.amount ?? 0)} (quên chụp bill)`,
  CLAIM_CASH: (e) => `${e.actor} báo đã trả tiền mặt ${formatVnd(e.amount ?? 0)}`,
  CONFIRM: (e) => `${e.actor} xác nhận đã nhận ${formatVnd(e.amount ?? 0)}`,
  RECEIVE_CASH: (e) => `${e.actor} đã nhận tiền mặt ${formatVnd(e.amount ?? 0)}`,
  AUTO_CONFIRM: (e) => `Tự duyệt ${formatVnd(e.amount ?? 0)} (quá 2 ngày)`,
  REJECT: (e) => `${e.actor} báo chưa nhận được`,
  REFUND_SENT: (e) => `${e.actor} đã hoàn lại ${formatVnd(e.amount ?? 0)}`,
  ADMIN_RESOLVE: (e) => `Admin ${e.actor} xử lý: đã nhận tổng ${formatVnd(e.amount ?? 0)}`,
  BILL_REVISED: (e) => `Admin ${e.actor} sửa hoá đơn`,
};

const COLOR: Partial<Record<IShareEvent["type"], string>> = {
  CONFIRM: "teal",
  RECEIVE_CASH: "teal",
  AUTO_CONFIRM: "teal",
  REFUND_SENT: "teal",
  REJECT: "grape",
  ADMIN_RESOLVE: "orange",
  BILL_REVISED: "orange",
};

/** Lịch sử một khoản: báo chuyển (kèm ảnh bill), duyệt, từ chối, tự duyệt, admin xử lý / sửa */
export function ShareTimeline({ events }: { events: IShareEvent[] }) {
  if (events.length === 0) return null;
  return (
    <Timeline bulletSize={12} lineWidth={2} mt="xs" ml={4}>
      {events.map((e) => (
        <Timeline.Item key={e.id} color={COLOR[e.type] ?? "brand"}>
          <Group gap="sm" wrap="nowrap" align="flex-start">
            <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
              <Text size="sm">{LABEL[e.type](e)}</Text>
              {e.note && (
                <Text size="xs" c="dimmed">
                  “{e.note}”
                </Text>
              )}
              <Text size="xs" c="dimmed">
                {formatDateTime(e.createdAt)}
              </Text>
            </Stack>
            {e.hasImage && <ProofImage eventId={e.id} size={44} />}
          </Group>
        </Timeline.Item>
      ))}
    </Timeline>
  );
}
