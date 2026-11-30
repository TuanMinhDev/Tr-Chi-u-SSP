"use client";

import { Card, Group, SimpleGrid, Skeleton, Stack, Text } from "@mantine/core";
import { useGetDrinkSummary } from "@/client/history/history.api";
import { DrinkIcon } from "@/components/drink/DrinkIcon";
import { QueryState } from "@/components/QueryState";
import { PersonHeading, SummaryStat } from "../SummaryParts";

/** Tổng kết uống của một người: mấy ngày, mấy phần, tổng tiền, món hay uống nhất */
export function DrinkSummary({ userId }: { userId: number }) {
  const summary = useGetDrinkSummary(userId);
  return (
    <QueryState query={summary} loader={<Skeleton height={170} radius="lg" />}>
      {(s) => (
        <Card>
          <PersonHeading person={s.person} />
          <SimpleGrid cols={3} spacing="sm">
            <SummaryStat label="Đã uống" value={`${s.dayCount} ngày`} />
            <SummaryStat label="Số phần" value={`${s.portions} phần`} />
            <SummaryStat label="Tổng tiền" money={s.spent} />
          </SimpleGrid>
          {s.topItems.length > 0 && (
            <Stack gap={6} mt="sm">
              <Text size="xs" c="dimmed">
                Hay uống nhất
              </Text>
              {s.topItems.map((item) => (
                <Group key={item.name} gap="xs" wrap="nowrap">
                  <DrinkIcon name={item.name} size={28} />
                  <Text size="sm" lineClamp={1} style={{ flex: 1, minWidth: 0 }}>
                    {item.name}
                  </Text>
                  <Text size="sm" c="dimmed" style={{ flexShrink: 0 }}>
                    {item.portions} phần
                  </Text>
                </Group>
              ))}
            </Stack>
          )}
        </Card>
      )}
    </QueryState>
  );
}
