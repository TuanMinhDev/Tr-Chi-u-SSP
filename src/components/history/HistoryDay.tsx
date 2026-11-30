"use client";

import { Card, Divider } from "@mantine/core";
import { Fragment } from "react";
import type { IHistoryEntry } from "@/client/history/history.type";
import { DaySection } from "./DaySection";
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
  return (
    <DaySection day={day} today={today} summary={daySummary(entries)}>
      <Card py={0} px="sm">
        {entries.map((entry, i) => (
          <Fragment key={entry.key}>
            {i > 0 && <Divider color="var(--app-border)" />}
            <HistoryEntryRow entry={entry} meId={meId} />
          </Fragment>
        ))}
      </Card>
    </DaySection>
  );
}
