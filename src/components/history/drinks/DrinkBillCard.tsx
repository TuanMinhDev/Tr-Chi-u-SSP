"use client";

import { Anchor, Card, Divider, Group, Stack, Text } from "@mantine/core";
import Link from "next/link";
import { Fragment } from "react";
import type { IDrinkBill } from "@/client/history/history.type";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { DrinkIcon } from "@/components/drink/DrinkIcon";
import { MoneyText } from "@/components/MoneyText";

type Person = IDrinkBill["people"][number];

/** "Trà sữa trân châu ×2" (1 phần thì không ghi ×1) */
export const itemLabel = (item: { name: string; portions: number }) => (item.portions > 1 ? `${item.name} ×${item.portions}` : item.name);

/** Một hoá đơn trong mục "Đã uống": tên quán · phòng · ai trả quán, rồi từng người uống gì + phần tiền */
export function DrinkBillCard({ bill, meId }: { bill: IDrinkBill; meId: number }) {
  // Mình lên đầu cho dễ thấy
  const people = [...bill.people].sort((a, b) => Number(b.userId === meId) - Number(a.userId === meId));
  return (
    <Card py="xs" px="sm">
      <Stack gap={0}>
        <Anchor component={Link} href={`/bills/${bill.id}`} fw={700} size="sm" lineClamp={1}>
          {bill.title}
        </Anchor>
        <Text size="xs" c="dimmed" lineClamp={1}>
          {bill.room} · {bill.payer.id === meId ? "Bạn" : bill.payer.displayName} trả quán
        </Text>
      </Stack>
      {people.map((person) => (
        <Fragment key={person.userId}>
          <Divider color="var(--app-border)" mt="xs" />
          <PersonRow person={person} isMe={person.userId === meId} hasShared={bill.sharedItems.length > 0} />
        </Fragment>
      ))}
      {bill.sharedItems.length > 0 && (
        <Text size="xs" c="dimmed" mt="xs">
          Món chung (chia đều): {bill.sharedItems.map(itemLabel).join(", ")}
        </Text>
      )}
    </Card>
  );
}

/** Một người: avatar · tên · phần tiền, dưới là các món đã uống / ăn */
function PersonRow({ person, isMe, hasShared }: { person: Person; isMe: boolean; hasShared: boolean }) {
  return (
    <Group wrap="nowrap" align="flex-start" gap="sm" pt="xs">
      <UserAvatar userId={person.userId} name={person.displayName} size={32} />
      <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
        <Group justify="space-between" wrap="nowrap" gap="xs">
          <Text size="sm" fw={600} lineClamp={1}>
            {isMe ? "Bạn" : person.displayName}
          </Text>
          <MoneyText value={person.amount} size="sm" fw={700} style={{ flexShrink: 0 }} />
        </Group>
        {person.items.map((item) => (
          <Group key={item.name} gap={6} wrap="nowrap">
            <DrinkIcon name={item.name} size={22} />
            <Text size="sm" lineClamp={1}>
              {itemLabel(item)}
            </Text>
          </Group>
        ))}
        {person.rode && (
          <Group gap={6} wrap="nowrap">
            <DrinkIcon kind="ride" size={22} />
            <Text size="xs" c="dimmed">
              Tiền xe (đã cộng vào)
            </Text>
          </Group>
        )}
        {person.items.length === 0 && !person.rode && (
          <Text size="xs" c="dimmed">
            {hasShared ? "Uống món chung" : "Chưa ghi món"}
          </Text>
        )}
      </Stack>
    </Group>
  );
}
