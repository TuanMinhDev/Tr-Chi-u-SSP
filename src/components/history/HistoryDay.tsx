"use client";

import { Card, Divider, Group, Stack, Text } from "@mantine/core";
import { Fragment } from "react";
import type { IHistoryEntry } from "@/client/history/history.type";
import { dayHeading } from "@/lib/history";
import { daySummary } from "./entryView";
import { HistoryEntryRow } from "./HistoryEntryRow";

interface Props {
  day: string;
  today: string;
  entries: IHistoryEntry[];
  meId: number;
}

/** Một ngày: "Hôm nay · Thứ Sáu, 27/11/2026" + các hoạt động theo giờ (mới → cũ) */
export function HistoryDay({ day, today, entries, meId }: Props) {
  const heading = dayHeading(day, today);
  return (
    <Stack gap={6} component="section" aria-label={`${heading.weekday}, ${heading.date}`}>
      {/* Màn hẹp không đủ chỗ thì dòng thống kê tự xuống dưới, không cắt ngày */}
      <Group justify="space-between" align="baseline" gap={2} style={{ columnGap: "var(--mantine-spacing-sm)" }}>
        <Group gap={6} align="baseline" wrap="nowrap">
          <Text fw={700} style={{ whiteSpace: "nowrap" }}>
            {heading.relative ?? heading.weekday}
          </Text>
          <Text size="sm" c="dimmed" style={{ whiteSpace: "nowrap" }}>
            {heading.relative ? `${heading.weekday}, ${heading.date}` : heading.date}
          </Text>
        </Group>
        <Text size="xs" c="dimmed">
          {daySummary(entries)}
        </Text>
      </Group>
      <Card py={0} px="sm">
        {entries.map((entry, i) => (
          <Fragment key={entry.key}>
            {i > 0 && <Divider color="var(--app-border)" />}
            <HistoryEntryRow entry={entry} meId={meId} />
          </Fragment>
        ))}
      </Card>
    </Stack>
  );
}
