import { Badge, type BadgeProps } from "@mantine/core";
import type { IBillStatus, IShareStatus } from "@/client/bills/bills.type";

const BILL: Record<IBillStatus, { label: string; color: string }> = {
  DRAFT: { label: "Nháp", color: "gray" },
  SENT: { label: "Đang thu", color: "orange" },
  DONE: { label: "Đã xong", color: "teal" },
};

const SHARE: Record<IShareStatus, { label: string; color: string }> = {
  PENDING: { label: "Chưa trả", color: "red" },
  CLAIMED: { label: "Chờ duyệt", color: "yellow" },
  DISPUTED: { label: "Mâu thuẫn", color: "grape" },
  REFUND: { label: "Cần hoàn", color: "blue" },
  CONFIRMED: { label: "Đã trả", color: "teal" },
};

export function BillStatusBadge({ status, ...props }: BadgeProps & { status: IBillStatus }) {
  return (
    <Badge color={BILL[status].color} {...props}>
      {BILL[status].label}
    </Badge>
  );
}

export function ShareStatusBadge({ status, ...props }: BadgeProps & { status: IShareStatus }) {
  return (
    <Badge color={SHARE[status].color} {...props}>
      {SHARE[status].label}
    </Badge>
  );
}
