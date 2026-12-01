"use client";

import { Badge, Button, Text } from "@mantine/core";
import { IconBellRinging, IconCheck } from "@tabler/icons-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { showSuccess } from "@/client/api";
import { useRemindDebtor, useShareAction } from "@/client/payments/payments.api";
import type { IPayTo, IToPay, IToReceive } from "@/client/payments/payments.type";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { Flash } from "@/components/Flash";
import { REMIND_COOLDOWN_HOURS } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/date";
import { formatVnd, sum } from "@/lib/money";
import { ShareStatusBadge } from "../bill/StatusBadge";
import { PayAllSheet } from "./PayAllSheet";

type PayGroup = { group: IPayTo; list: IToPay[]; total: number };
type Debtor = { user: IToReceive["user"]; items: IToReceive[]; total: number; claimed: boolean };

/** Khoản tôi cần trả, gom theo người nhận (một mã QR tổng cho mọi hoá đơn còn nợ người đó) — người nhiều tiền lên đầu */
function payGroups(items: IToPay[], payTo: IPayTo[]): PayGroup[] {
  return payTo
    .map((group) => {
      const list = items.filter((i) => i.payer.id === group.payer.id);
      return { group, list, total: sum(list.map((i) => i.amount)) };
    })
    .filter((g) => g.list.length > 0)
    .sort((a, b) => b.group.total - a.group.total || b.total - a.total);
}

/** Người nợ tôi, gom theo người: ai đã báo "đã chuyển" lên đầu, rồi người nợ nhiều hơn */
function debtors(items: IToReceive[]): Debtor[] {
  const map = new Map<number, IToReceive[]>();
  for (const item of items) map.set(item.user.id, [...(map.get(item.user.id) ?? []), item]);
  return [...map.values()]
    .map((list) => ({ user: list[0].user, items: list, total: sum(list.map((i) => i.amount)), claimed: list.some((i) => i.status === "CLAIMED") }))
    .sort((a, b) => Number(b.claimed) - Number(a.claimed) || b.total - a.total);
}

/** Nhắc được không: còn khoản chưa báo chuyển và chưa nhắc trong REMIND_COOLDOWN_HOURS giờ → "ready" / lúc đã nhắc / null */
function remindState(person: Debtor, now: number): "ready" | string | null {
  const open = person.items.filter((i) => i.status !== "CLAIMED");
  if (open.length === 0) return null;
  const last = Math.max(0, ...open.map((i) => (i.remindedAt ? Date.parse(i.remindedAt) : 0)));
  return now - last < REMIND_COOLDOWN_HOURS * 3_600_000 ? new Date(last).toISOString() : "ready";
}

/** Số việc trong "Việc cần làm" (mỗi người một việc) */
export function todoCount(toPay: IToPay[], payTo: IPayTo[], toReceive: IToReceive[]) {
  return payGroups(toPay, payTo).length + debtors(toReceive).length;
}

/** Một hoá đơn trong việc gộp nhiều hoá đơn: tên · ngày · trạng thái · số tiền (bấm mở hoá đơn) */
function BillLine({ href, title, date, badge, amount, extra }: { href: string; title: string; date: string; badge?: ReactNode; amount: number; extra?: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, paddingLeft: 48, paddingBottom: 8 }}>
      <Link href={href} style={{ flex: 1, minWidth: 0, color: "inherit", textDecoration: "none", display: "flex", alignItems: "center", gap: 6 }}>
        <Text size="xs" fw={600} lineClamp={1} style={{ minWidth: 0 }}>
          {title}
        </Text>
        <Text size="xs" c="dimmed" style={{ flex: "none" }}>
          · {date}
        </Text>
        {badge}
      </Link>
      <Text size="xs" fw={700} className="tabular-nums" style={{ flex: "none" }}>
        {formatVnd(amount)}
      </Text>
      {extra}
    </div>
  );
}

/**
 * "Việc cần làm" của Trang chủ: một thẻ gom mọi phòng — trả ai (nút Trả mở mã QR tổng),
 * ai báo đã chuyển (Đã nhận), ai còn nợ (Nhắc). Việc nhiều hoá đơn kèm từng hoá đơn bên dưới.
 */
export function TodoList({ toPay, payTo, toReceive }: { toPay: IToPay[]; payTo: IPayTo[]; toReceive: IToReceive[] }) {
  const [paying, setPaying] = useState<number | null>(null);
  const confirm = useShareAction({ onSuccess: () => showSuccess("Đã xác nhận nhận tiền") });
  const remind = useRemindDebtor({ onSuccess: ({ name }) => showSuccess(`Đã nhắc ${name} — ${name} sẽ nhận được thông báo`) });
  const pays = payGroups(toPay, payTo);
  const owes = debtors(toReceive);
  const open = pays.find((g) => g.group.payer.id === paying);
  const now = Date.now();

  // "line": nút nhỏ trên dòng hoá đơn
  const confirmButton = (item: IToReceive, look: "row" | "line" = "row") => (
    <Button
      size={look === "line" ? "compact-xs" : "compact-sm"}
      radius="xl"
      color="teal"
      variant={item.status === "CLAIMED" ? "filled" : "light"}
      leftSection={look === "row" ? <IconCheck size={14} /> : undefined}
      loading={confirm.isPending && confirm.variables?.id === item.shareId}
      onClick={() => confirm.mutate({ id: item.shareId, action: "confirm" })}
    >
      Đã nhận
    </Button>
  );

  return (
    <div className="tc-list tc-stagger">
      {pays.map(({ group, list, total }) => {
        const single = list.length === 1 ? list[0] : null;
        return (
          <Flash key={`pay-${group.payer.id}`} value={list.map((i) => `${i.status}:${i.amount}`).join()} className="tc-row" style={{ flexWrap: "wrap", borderRadius: 0 }}>
            <UserAvatar userId={group.payer.id} name={group.payer.displayName} size={38} />
            <div className="tc-row-text">
              <b>Trả {group.payer.displayName}</b>
              {single ? (
                <Link href={`/bills/${single.billId}`} style={{ color: "inherit", textDecoration: "none", minWidth: 0 }}>
                  <small style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 12.5, color: "var(--app-muted)" }}>
                    {single.billTitle} · {formatDate(single.billDate)}
                  </small>
                </Link>
              ) : (
                <small>{list.length} hoá đơn</small>
              )}
            </div>
            <div className="tc-row-end">
              <span className="tc-money" style={{ color: "var(--app-red)" }}>
                {formatVnd(total)}
              </span>
              {group.total > 0 ? (
                <Button size="compact-sm" radius="xl" px={14} onClick={() => setPaying(group.payer.id)}>
                  Trả
                </Button>
              ) : (
                single && <ShareStatusBadge status={single.status} size="sm" />
              )}
            </div>
            {!single && (
              <div style={{ flexBasis: "100%" }}>
                {list.map((item) => (
                  <BillLine
                    key={item.shareId}
                    href={`/bills/${item.billId}`}
                    title={item.billTitle}
                    date={formatDate(item.billDate)}
                    badge={item.status !== "PENDING" ? <ShareStatusBadge status={item.status} size="xs" /> : undefined}
                    amount={item.amount}
                  />
                ))}
                {group.total > 0 && group.total < total && (
                  <Text size="xs" c="dimmed" pl={48} pb={6}>
                    Nút Trả chỉ gồm hoá đơn chưa báo chuyển
                  </Text>
                )}
              </div>
            )}
          </Flash>
        );
      })}

      {owes.map((person) => {
        const single = person.items.length === 1 ? person.items[0] : null;
        const reminder = remindState(person, now);
        const claimedOne = single?.status === "CLAIMED" ? single : null;
        const twoButtons = reminder === "ready" && single !== null && claimedOne === null;
        const actions = (
          <div style={{ display: "flex", gap: 6 }}>
            {reminder === "ready" && (
              <Button
                size="compact-sm"
                radius="xl"
                variant="light"
                leftSection={<IconBellRinging size={14} />}
                loading={remind.isPending && remind.variables?.userId === person.user.id}
                onClick={() => remind.mutate({ userId: person.user.id, name: person.user.displayName })}
              >
                Nhắc
              </Button>
            )}
            {claimedOne ? confirmButton(claimedOne) : single && confirmButton(single)}
          </div>
        );
        return (
          <Flash
            key={`owe-${person.user.id}`}
            value={person.items.map((i) => `${i.status}:${i.amount}:${i.claimAmount}`).join()}
            className="tc-row"
            style={{ flexWrap: "wrap", borderRadius: 0 }}
          >
            <UserAvatar userId={person.user.id} name={person.user.displayName} size={38} />
            <div className="tc-row-text">
              <b>{person.claimed ? `${person.user.displayName} báo đã chuyển` : `${person.user.displayName} còn nợ bạn`}</b>
              {single ? (
                <Link href={`/bills/${single.billId}`} style={{ color: "inherit", textDecoration: "none", minWidth: 0 }}>
                  <small style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 12.5, color: "var(--app-muted)" }}>
                    {single.billTitle} · {formatDate(single.billDate)}
                    {single.status === "CLAIMED" && single.claimAmount !== null && single.claimAmount !== single.amount && ` · báo ${formatVnd(single.claimAmount)}`}
                  </small>
                </Link>
              ) : (
                <small>{person.items.length} hoá đơn</small>
              )}
              {reminder && reminder !== "ready" && (
                <Text size="xs" c="dimmed">
                  Đã nhắc lúc {formatDateTime(reminder)}
                </Text>
              )}
            </div>
            <div className="tc-row-end">
              <span className="tc-money" style={{ color: "var(--app-teal)" }}>
                {formatVnd(person.total)}
              </span>
              {!twoButtons && actions}
            </div>
            {/* Hai nút (Nhắc + Đã nhận) thì xuống hàng riêng cho tên người không bị cắt */}
            {twoButtons && <div style={{ flexBasis: "100%", display: "flex", justifyContent: "flex-end", gap: 6 }}>{actions}</div>}
            {!single && (
              <div style={{ flexBasis: "100%" }}>
                {person.items.map((item) => (
                  <BillLine
                    key={item.shareId}
                    href={`/bills/${item.billId}`}
                    title={item.billTitle}
                    date={formatDate(item.billDate)}
                    badge={item.status === "CLAIMED" ? <Badge size="xs" color="yellow">Báo đã chuyển</Badge> : undefined}
                    amount={item.status === "CLAIMED" && item.claimAmount !== null ? item.claimAmount : item.amount}
                    extra={confirmButton(item, "line")}
                  />
                ))}
              </div>
            )}
          </Flash>
        );
      })}
      {open && <PayAllSheet opened={paying !== null} onClose={() => setPaying(null)} group={open.group} items={open.list} />}
    </div>
  );
}
