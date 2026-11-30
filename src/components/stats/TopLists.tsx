"use client";

import { Card, Group, SimpleGrid, Stack, Text, ThemeIcon } from "@mantine/core";
import { IconBuildingStore } from "@tabler/icons-react";
import type { ReactNode } from "react";
import type { IStats } from "@/client/stats/stats.type";
import { DrinkIcon } from "@/components/drink/DrinkIcon";
import { formatVnd } from "@/lib/money";

/** Một dòng: icon · tên · số bên phải */
function Row({ icon, name, value }: { icon: ReactNode; name: string; value: string }) {
  return (
    <Group gap="xs" wrap="nowrap">
      {icon}
      <Text size="sm" lineClamp={1} style={{ flex: 1, minWidth: 0 }}>
        {name}
      </Text>
      <Text size="sm" c="dimmed" style={{ flexShrink: 0 }} className="tabular-nums">
        {value}
      </Text>
    </Group>
  );
}

function ListCard({ title, empty, children }: { title: string; empty: boolean; children: ReactNode }) {
  return (
    <Card>
      <Text fw={700} mb="xs">
        {title}
      </Text>
      {empty ? (
        <Text size="sm" c="dimmed">
          Chưa có
        </Text>
      ) : (
        <Stack gap={8}>{children}</Stack>
      )}
    </Card>
  );
}

/** Món hay gọi nhất (theo số phần) và quán hay đặt nhất (theo số lần) trong kỳ */
export function TopLists({ stats }: { stats: IStats }) {
  return (
    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
      <ListCard title="Món hay gọi" empty={stats.topItems.length === 0}>
        {stats.topItems.map((item) => (
          <Row key={item.name} icon={<DrinkIcon name={item.name} size={28} />} name={item.name} value={`${item.portions} phần`} />
        ))}
      </ListCard>
      <ListCard title="Quán hay đặt" empty={stats.topShops.length === 0}>
        {stats.topShops.map((shop) => (
          <Row
            key={shop.name}
            icon={
              <ThemeIcon variant="light" radius={8} size={28}>
                <IconBuildingStore size={16} />
              </ThemeIcon>
            }
            name={shop.name}
            value={`${shop.bills} lần · ${formatVnd(shop.spent)}`}
          />
        ))}
      </ListCard>
    </SimpleGrid>
  );
}
