"use client";

import { Button, Stack, Text } from "@mantine/core";
import { IconHistory } from "@tabler/icons-react";
import { useGetHistory } from "@/client/history/history.api";
import type { HistoryFilter } from "@/client/history/history.type";
import { todayVn } from "@/lib/date";
import { groupByDay } from "@/lib/history";
import { EmptyState } from "../EmptyState";
import { CardSkeleton, QueryState } from "../QueryState";
import { HistoryDay } from "./HistoryDay";

/** Danh sách hoạt động gom theo ngày, bấm "Xem cũ hơn" để lùi thêm 7 ngày có hoạt động */
export function HistoryFeed({ filter, meId }: { filter: HistoryFilter; meId: number }) {
  const history = useGetHistory(filter);
  const today = todayVn();

  return (
    <QueryState query={history} loader={<CardSkeleton count={3} height={140} />}>
      {(entries) =>
        entries.length === 0 ? (
          <EmptyState
            icon={<IconHistory size={28} />}
            title="Chưa có hoạt động nào"
            description={
              filter.userId !== null || filter.kind !== "all" || filter.until
                ? "Thử bỏ bớt bộ lọc (người, loại, ngày) để xem thêm."
                : "Chụp hoá đơn và trả tiền xong, mọi thứ sẽ được ghi lại ở đây theo từng ngày giờ."
            }
          />
        ) : (
          <Stack gap="lg">
            {groupByDay(entries).map((group) => (
              <HistoryDay key={group.day} day={group.day} today={today} entries={group.entries} meId={meId} />
            ))}
            {history.hasNextPage ? (
              <Button variant="light" loading={history.isFetchingNextPage} onClick={() => history.fetchNextPage()}>
                Xem cũ hơn
              </Button>
            ) : (
              <Text size="xs" c="dimmed" ta="center">
                Đã hết lịch sử
              </Text>
            )}
          </Stack>
        )
      }
    </QueryState>
  );
}
