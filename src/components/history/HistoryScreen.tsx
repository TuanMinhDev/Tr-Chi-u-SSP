"use client";

import { CloseButton, SegmentedControl, Stack, TextInput } from "@mantine/core";
import { IconCalendar } from "@tabler/icons-react";
import { useState } from "react";
import { useGetMe } from "@/client/auth/auth.api";
import type { HistoryFilter, HistoryTab } from "@/client/history/history.type";
import { todayVn } from "@/lib/date";
import { PageHeader } from "../layout/PageHeader";
import { DrinkFeed } from "./drinks/DrinkFeed";
import { DrinkSummary } from "./drinks/DrinkSummary";
import { HistoryFeed } from "./HistoryFeed";
import { PersonFilter } from "./PersonFilter";
import { PersonSummary } from "./PersonSummary";

const KIND_OPTIONS: { value: HistoryTab; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "scan", label: "Hoá đơn" },
  { value: "pay", label: "Trả tiền" },
  { value: "drinks", label: "Đã uống" },
];

/** Link màn Lịch sử theo bộ lọc (bỏ giá trị mặc định cho gọn) */
export function historyHref({ userId, kind, until }: Partial<HistoryFilter>): string {
  const params = new URLSearchParams();
  if (userId) params.set("user", String(userId));
  if (kind && kind !== "all") params.set("kind", kind);
  if (until) params.set("until", until);
  const query = params.toString();
  return query ? `/history?${query}` : "/history";
}

/**
 * Lịch sử: ai chụp hoá đơn, ai trả tiền cho ai — theo từng ngày, từng giờ; lọc theo người / loại / ngày.
 * Mục "Đã uống": ai uống gì mỗi ngày (theo ngày trên hoá đơn), cùng bộ lọc người / ngày.
 */
export function HistoryScreen({ initial }: { initial: HistoryFilter }) {
  const meId = useGetMe().data?.id ?? 0;
  const [filter, setFilter] = useState(initial);
  const today = todayVn();

  const update = (patch: Partial<HistoryFilter>) => {
    const next = { ...filter, ...patch };
    setFilter(next);
    // Giữ bộ lọc trên link để tải lại / gửi link vẫn đúng
    window.history.replaceState(null, "", historyHref(next));
  };

  return (
    <Stack gap="md">
      <PageHeader
        title="Lịch sử"
        subtitle={filter.kind === "drinks" ? "Ai uống gì mỗi ngày" : "Theo từng ngày, từng giờ"}
        actions={
          <TextInput
            type="date"
            size="sm"
            w={filter.until ? 200 : 180}
            max={today}
            value={filter.until ?? ""}
            onChange={(e) => update({ until: e.currentTarget.value || null })}
            aria-label="Xem từ ngày này trở về trước"
            leftSection={<IconCalendar size={16} />}
            rightSection={filter.until ? <CloseButton size="sm" aria-label="Bỏ chọn ngày" onClick={() => update({ until: null })} /> : null}
            // 16px để iPhone không tự phóng to khi bấm vào
            styles={{ input: { fontSize: 16 } }}
          />
        }
      />

      <Stack gap="sm">
        <PersonFilter value={filter.userId} onChange={(userId) => update({ userId })} />
        <SegmentedControl fullWidth data={KIND_OPTIONS} value={filter.kind} onChange={(kind) => update({ kind: kind as HistoryTab })} />
      </Stack>

      {filter.kind === "drinks" ? (
        <>
          {filter.userId !== null && <DrinkSummary userId={filter.userId} />}
          <DrinkFeed userId={filter.userId} until={filter.until} meId={meId} />
        </>
      ) : (
        <>
          {filter.userId !== null && <PersonSummary userId={filter.userId} />}
          <HistoryFeed filter={{ ...filter, kind: filter.kind }} meId={meId} />
        </>
      )}
    </Stack>
  );
}
