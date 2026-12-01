"use client";

import { Box, Button, Card, Divider, Group, Stack, Text } from "@mantine/core";
import { IconBellRinging, IconCheck, IconChevronRight, IconReceipt } from "@tabler/icons-react";
import Link from "next/link";
import { Fragment } from "react";
import { showSuccess } from "@/client/api";
import { useRemindDebtor, useShareAction } from "@/client/payments/payments.api";
import type { IToReceive } from "@/client/payments/payments.type";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { Flash } from "@/components/Flash";
import { REMIND_COOLDOWN_HOURS } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/date";
import { formatVnd, sum } from "@/lib/money";
import { ShareStatusBadge } from "../bill/StatusBadge";

type Person = { user: IToReceive["user"]; items: IToReceive[]; total: number; claimed: boolean };

/**
 * Nhắc được không: còn khoản chưa báo chuyển và chưa nhắc trong REMIND_COOLDOWN_HOURS giờ.
 * Trả "ready" (hiện nút Nhắc), thời điểm đã nhắc (hiện "Đã nhắc …"), hoặc null (không cần nhắc).
 */
function remindState(person: Person, now: number): "ready" | string | null {
  const open = person.items.filter((i) => i.status !== "CLAIMED");
  if (open.length === 0) return null;
  const last = Math.max(0, ...open.map((i) => (i.remindedAt ? Date.parse(i.remindedAt) : 0)));
  return now - last < REMIND_COOLDOWN_HOURS * 3_600_000 ? new Date(last).toISOString() : "ready";
}

/** Gom các khoản theo người nợ: ai đã báo "đã chuyển" lên đầu, rồi người nợ nhiều hơn */
function byPerson(items: IToReceive[]): Person[] {
  const map = new Map<number, IToReceive[]>();
  for (const item of items) map.set(item.user.id, [...(map.get(item.user.id) ?? []), item]);
  return [...map.values()]
    .map((list) => ({
      user: list[0].user,
      items: list,
      total: sum(list.map((i) => i.amount)),
      claimed: list.some((i) => i.status === "CLAIMED"),
    }))
    .sort((a, b) => Number(b.claimed) - Number(a.claimed) || b.total - a.total);
}

/**
 * Người khác cần trả tôi, gom theo từng người: tổng nợ + từng hoá đơn (tên đơn, ngày, số tiền).
 * Xác nhận "Đã nhận" riêng từng hoá đơn ngay tại đây (hoặc mở xem bill chuyển khoản).
 */
export function ToReceiveList({ items }: { items: IToReceive[] }) {
  const action = useShareAction({ onSuccess: () => showSuccess("Đã xác nhận nhận tiền") });
  const remind = useRemindDebtor({ onSuccess: ({ name }) => showSuccess(`Đã nhắc ${name} — ${name} sẽ nhận được thông báo`) });
  const now = Date.now();

  return (
    <Stack gap="sm" className="tc-stagger">
      {byPerson(items).map((person) => {
        const many = person.items.length > 1;
        const reminder = remindState(person, now);
        return (
          <Card key={person.user.id} padding="sm">
            <Group justify="space-between" wrap="nowrap" gap="sm">
              <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                <UserAvatar userId={person.user.id} name={person.user.displayName} />
                <div style={{ minWidth: 0 }}>
                  <Text fw={700} lineClamp={1}>
                    {person.user.displayName}
                  </Text>
                  <Text size="xs" c="dimmed">
                    Nợ bạn {person.items.length} hoá đơn
                  </Text>
                  {reminder === "ready" ? (
                    <Button
                      mt={4}
                      size="compact-xs"
                      variant="light"
                      color="orange"
                      radius="xl"
                      leftSection={<IconBellRinging size={14} />}
                      loading={remind.isPending && remind.variables?.userId === person.user.id}
                      onClick={() => remind.mutate({ userId: person.user.id, name: person.user.displayName })}
                    >
                      Nhắc
                    </Button>
                  ) : (
                    reminder && (
                      <Text size="xs" c="dimmed" mt={2}>
                        Đã nhắc lúc {formatDateTime(reminder)}
                      </Text>
                    )
                  )}
                </div>
              </Group>
              <Stack gap={0} align="flex-end">
                <Text fw={800} size="lg" c="teal.8" className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
                  {formatVnd(person.total)}
                </Text>
                {many && (
                  <Text size="xs" c="dimmed">
                    tổng nợ
                  </Text>
                )}
              </Stack>
            </Group>

            <Stack gap={0} mt={6}>
              {person.items.map((item) => (
                <Fragment key={item.shareId}>
                  <Divider color="var(--app-border)" my={8} />
                  <Flash value={`${item.status}:${item.amount}:${item.claimAmount}`} style={{ padding: "4px 6px", margin: "-4px -6px" }}>
                    <Group justify="space-between" wrap="nowrap" gap="sm" align="flex-start">
                      <Box
                        component={Link}
                        href={`/bills/${item.billId}`}
                        aria-label={`Mở hoá đơn ${item.billTitle}`}
                        style={{ display: "flex", gap: 8, alignItems: "flex-start", minWidth: 0, flex: 1, color: "inherit", textDecoration: "none" }}
                      >
                        <IconReceipt size={18} style={{ flex: "none", marginTop: 2, color: "var(--mantine-color-dimmed)" }} />
                        <div style={{ minWidth: 0 }}>
                          <Group gap={2} wrap="nowrap">
                            <Text size="sm" fw={600} lineClamp={1}>
                              {item.billTitle}
                            </Text>
                            <IconChevronRight size={14} style={{ flex: "none", color: "var(--mantine-color-dimmed)" }} />
                          </Group>
                          <Text size="xs" c="dimmed">
                            {formatDate(item.billDate)}
                          </Text>
                        </div>
                      </Box>
                      {many && (
                        <Text size="sm" fw={700} className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
                          {formatVnd(item.amount)}
                        </Text>
                      )}
                    </Group>
                    {item.status === "CLAIMED" && item.claimAmount !== null && item.claimAmount !== item.amount && (
                      <Text size="xs" c="orange.8" className="tabular-nums" mt={4} ml={26}>
                        Báo đã chuyển {formatVnd(item.claimAmount)}
                      </Text>
                    )}
                    <Group justify="space-between" mt={6} ml={26} gap={6}>
                      <ShareStatusBadge status={item.status} />
                      <Group gap={6} wrap="nowrap" style={{ marginLeft: "auto" }}>
                        {item.status === "CLAIMED" && (
                          <Button component={Link} href={`/bills/${item.billId}`} size="xs" variant="subtle">
                            Xem bill CK
                          </Button>
                        )}
                        <Button
                          size="xs"
                          variant={item.status === "CLAIMED" ? "filled" : "light"}
                          color="teal"
                          leftSection={<IconCheck size={16} />}
                          loading={action.isPending && action.variables?.id === item.shareId}
                          onClick={() => action.mutate({ id: item.shareId, action: "confirm" })}
                        >
                          Đã nhận
                        </Button>
                      </Group>
                    </Group>
                  </Flash>
                </Fragment>
              ))}
            </Stack>
          </Card>
        );
      })}
    </Stack>
  );
}
