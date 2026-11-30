"use client";

import { Card, Group, SimpleGrid, Skeleton, Text } from "@mantine/core";
import { useGetPersonSummary } from "@/client/history/history.api";
import { UserAvatar } from "../avatar/UserAvatar";
import { MoneyText } from "../MoneyText";
import { QueryState } from "../QueryState";

/** Tổng kết một người: đã chụp bao nhiêu hoá đơn, trả quán bao nhiêu, đã trả / đã nhận, còn nợ */
export function PersonSummary({ userId }: { userId: number }) {
  const summary = useGetPersonSummary(userId);
  return (
    <QueryState query={summary} loader={<Skeleton height={150} radius="lg" />}>
      {(s) => (
        <Card>
          <Group wrap="nowrap" gap="sm" mb="sm">
            <UserAvatar userId={s.person.id} name={s.person.displayName} size={44} />
            <div style={{ minWidth: 0 }}>
              <Text fw={700} lineClamp={1}>
                {s.person.isMe ? "Bạn" : s.person.displayName}
              </Text>
              <Text size="xs" c="dimmed" lineClamp={1}>
                {s.person.fullName}
              </Text>
            </div>
          </Group>
          <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm" verticalSpacing="sm">
            <Stat label="Đã chụp" value={`${s.scannedCount} hoá đơn`} />
            <Stat label={`Trả quán (${s.paidBillCount} lần)`} money={s.paidBillTotal} />
            <Stat label="Đã trả người khác" money={s.paidOut} />
            <Stat label="Đã nhận lại" money={s.received} />
          </SimpleGrid>
          <Text size="sm" mt="sm" c={s.owing > 0 ? "red.7" : "teal.7"} fw={600}>
            {s.owing > 0 ? (
              <>
                Còn nợ <MoneyText value={s.owing} inherit /> ({s.owingCount} khoản)
              </>
            ) : (
              "Không còn nợ ai"
            )}
          </Text>
        </Card>
      )}
    </QueryState>
  );
}

function Stat({ label, value, money }: { label: string; value?: string; money?: number }) {
  return (
    <div style={{ minWidth: 0 }}>
      <Text size="xs" c="dimmed" lineClamp={1}>
        {label}
      </Text>
      {money !== undefined ? (
        <MoneyText value={money} fw={700} size="md" />
      ) : (
        <Text fw={700} size="md">
          {value}
        </Text>
      )}
    </div>
  );
}
