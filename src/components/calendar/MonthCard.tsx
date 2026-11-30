"use client";

import { Text } from "@mantine/core";
import type { ICalendarMonth } from "@/client/history/history.type";
import { monthGrid, monthTitle, WEEKDAY_SHORT } from "@/lib/calendar";
import classes from "./Calendar.module.css";
import { DayCell } from "./DayCell";

interface Props {
  month: ICalendarMonth;
  today: string;
  canAdd: boolean;
  onOpen: (day: string) => void;
}

/** "8 ngày · 14 phần" — số ngày có uống và tổng số phần trong tháng */
function monthSummary(month: ICalendarMonth): string {
  if (month.days.length === 0) return "Chưa uống ngày nào";
  const portions = month.days.reduce((t, d) => t + d.items.reduce((s, i) => s + i.portions, 0), 0);
  return [`${month.days.length} ngày`, portions > 0 && `${portions} phần`].filter(Boolean).join(" · ");
}

/** Một tháng trên lịch: tiêu đề + hàng thứ (T2…CN) + lưới ngày */
export function MonthCard({ month, today, canAdd, onOpen }: Props) {
  const byDay = new Map(month.days.map((d) => [d.day, d]));
  return (
    <section className={classes.month} aria-label={monthTitle(month.month)}>
      <div className={classes.monthHead}>
        <Text fw={800} size="lg">
          {monthTitle(month.month)}
        </Text>
        <Text size="xs" c="dimmed">
          {monthSummary(month)}
        </Text>
      </div>
      <div className={classes.grid}>
        {WEEKDAY_SHORT.map((w) => (
          <div key={w} className={classes.weekday} aria-hidden>
            {w}
          </div>
        ))}
        {monthGrid(month.month)
          .flat()
          .map((day, i) =>
            day ? (
              <DayCell key={day} day={day} today={today} data={byDay.get(day)} canAdd={canAdd} onOpen={onOpen} />
            ) : (
              <div key={`pad-${i}`} className={classes.cell} />
            ),
          )}
      </div>
    </section>
  );
}
