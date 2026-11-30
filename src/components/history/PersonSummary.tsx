"use client";

import { Card, SimpleGrid, Skeleton, Text } from "@mantine/core";
import { useGetPersonSummary } from "@/client/history/history.api";
import { MoneyText } from "../MoneyText";
import { QueryState } from "../QueryState";
import { PersonHeading, SummaryStat } from "./SummaryParts";

/** Tổng kết một người: đã chụp bao nhiêu hoá đơn, trả quán bao nhiêu, đã trả / đã nhận, còn nợ */
export function PersonSummary({ userId }: { userId: number }) {
  const summary = useGetPersonSummary(userId);
  return (
    <QueryState query={summary} loader={<Skeleton height={150} radius="lg" />}>
      {(s) => (
        <Card>
          <PersonHeading person={s.person} />
          <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm" verticalSpacing="sm">
            <SummaryStat label="Đã chụp" value={`${s.scannedCount} hoá đơn`} />
            <SummaryStat label={`Trả quán (${s.paidBillCount} lần)`} money={s.paidBillTotal} />
            <SummaryStat label="Đã trả người khác" money={s.paidOut} />
            <SummaryStat label="Đã nhận lại" money={s.received} />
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
