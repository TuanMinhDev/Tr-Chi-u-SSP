"use client";

import { Text } from "@mantine/core";
import { IconMinus, IconPlus } from "@tabler/icons-react";
import type { IRoomMemberOfBill } from "@/client/bills/bills.type";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { formatVnd } from "@/lib/money";
import classes from "./PartsPicker.module.css";
import { useSplitPreview } from "./useSplitPreview";

type Part = { userId: number; parts: number };

const MAX_PARTS = 99;

interface Props {
  /** Người tham gia hoá đơn */
  members: IRoomMemberOfBill[];
  /** Ai trả nhiều hơn 1 phần (không có = 1 phần) */
  parts: Part[];
  onChange: (parts: Part[]) => void;
}

/**
 * Chia đều: mỗi người một dòng — số phần (mặc định 1, −/+ để đổi) và số tiền tính lại ngay.
 * Ví dụ 250.000đ, 4 người: mỗi người 62.500đ; Huy lên 2 phần → chia 5 phần, Huy 100.000đ, còn lại 50.000đ.
 */
export function PartsPicker({ members, parts, onChange }: Props) {
  const { result, payerId } = useSplitPreview();
  const partsOf = (userId: number) => parts.find((p) => p.userId === userId)?.parts ?? 1;
  const amountOf = (userId: number) => result?.shares.find((s) => s.userId === userId)?.amount;
  const set = (userId: number, value: number) => {
    const rest = parts.filter((p) => p.userId !== userId);
    onChange(value > 1 ? [...rest, { userId, parts: Math.min(value, MAX_PARTS) }] : rest);
  };
  const total = members.reduce((t, m) => t + partsOf(m.id), 0);

  if (members.length === 0) {
    return (
      <Text size="xs" c="dimmed">
        Chọn người tham gia ở trên trước nhé.
      </Text>
    );
  }

  return (
    <div>
      <Text size="xs" c="dimmed">
        Mỗi người 1 phần. Ai trả hộ bạn thì bấm + để tính thêm phần, số tiền tự tính lại.
      </Text>
      <div className={classes.list}>
        {members.map((m) => {
          const mine = partsOf(m.id);
          const amount = amountOf(m.id);
          const isPayer = m.id === payerId;
          const sub = [isPayer && "Trả quán", mine > 1 && `${mine} phần`].filter(Boolean).join(" · ");
          return (
            <div key={m.id} className={classes.row} data-extra={mine > 1 || undefined} data-payer={isPayer || undefined}>
              <UserAvatar userId={m.id} name={m.displayName} size={34} />
              <div className={classes.who}>
                <b>{m.displayName}</b>
                {sub && <small>{sub}</small>}
              </div>
              <div className={classes.stepper}>
                <button
                  type="button"
                  className={classes.step}
                  aria-label={`Bớt 1 phần của ${m.displayName}`}
                  disabled={mine <= 1}
                  onClick={() => set(m.id, mine - 1)}
                >
                  <IconMinus size={12} stroke={2.6} />
                </button>
                <span className={classes.count} aria-label={`${m.displayName}: ${mine} phần`}>
                  {mine}
                </span>
                <button
                  type="button"
                  className={classes.step}
                  aria-label={`Thêm 1 phần cho ${m.displayName}`}
                  disabled={mine >= MAX_PARTS}
                  onClick={() => set(m.id, mine + 1)}
                >
                  <IconPlus size={12} stroke={2.6} />
                </button>
              </div>
              {/* key đổi theo số tiền → số mới "nảy" lên khi tính lại */}
              <span key={amount ?? "none"} className={`${classes.amount} tc-pop`}>
                {amount === undefined ? "—" : formatVnd(amount)}
              </span>
            </div>
          );
        })}
      </div>
      {total > members.length && (
        <Text size="xs" mt={4} c="brand.8" fw={600}>
          Chia làm {total} phần cho {members.length} người
        </Text>
      )}
    </div>
  );
}
