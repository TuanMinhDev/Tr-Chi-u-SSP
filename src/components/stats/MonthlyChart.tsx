"use client";

import { Card, Text, Tooltip } from "@mantine/core";
import type { IStats } from "@/client/stats/stats.type";
import { formatVnd } from "@/lib/money";
import { compactVnd, isYearPeriod, periodLabel, type StatsPeriod } from "@/lib/stats";
import classes from "./MonthlyChart.module.css";

interface Props {
  trend: IStats["trend"];
  period: StatsPeriod;
  /** Bấm một cột → xem tháng đó */
  onPick: (month: string) => void;
}

/**
 * Tiền tiêu theo tháng (một chuỗi số, một màu). Xem theo tháng: cột tháng đang xem đậm, các tháng khác nhạt.
 * Chỉ ghi số trên cột đang xem và cột cao nhất; các cột khác rê chuột / chạm để xem.
 */
export function MonthlyChart({ trend, period, onPick }: Props) {
  const max = Math.max(...trend.map((t) => t.spent), 0);
  const peak = trend.find((t) => t.spent === max && max > 0)?.month;
  const year = isYearPeriod(period);

  return (
    <Card>
      <Text fw={700}>Tiêu theo tháng</Text>
      <Text size="xs" c="dimmed" mb="sm">
        {year ? `12 tháng năm ${period}` : "Tháng đang xem và 5 tháng trước"} · bấm cột để xem tháng đó
      </Text>
      <div className={classes.plot}>
        {trend.map((t) => {
          const active = year || t.month === period;
          const labelled = (t.month === period || t.month === peak) && t.spent > 0;
          return (
            <Tooltip key={t.month} label={`${periodLabel(t.month)} · ${formatVnd(t.spent)}`} withArrow events={{ hover: true, focus: true, touch: true }}>
              <button
                type="button"
                className={classes.slot}
                onClick={() => onPick(t.month)}
                aria-label={`${periodLabel(t.month)}: ${formatVnd(t.spent)}`}
              >
                {labelled && <span className={classes.value}>{compactVnd(t.spent)}</span>}
                <span
                  className={classes.bar}
                  data-active={active || undefined}
                  style={{ height: max > 0 ? `calc(${(t.spent / max) * 100}% - 22px)` : 0 }}
                />
              </button>
            </Tooltip>
          );
        })}
      </div>
      <div className={classes.axis} aria-hidden>
        {trend.map((t) => (
          <span key={t.month} className={classes.tick} data-active={t.month === period || undefined}>
            T{Number(t.month.slice(5))}
          </span>
        ))}
      </div>
    </Card>
  );
}
