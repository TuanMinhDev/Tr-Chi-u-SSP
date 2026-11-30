"use client";

import { ActionIcon, Group, SegmentedControl, Text } from "@mantine/core";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { monthOf } from "@/lib/calendar";
import { todayVn } from "@/lib/date";
import { isYearPeriod, periodLabel, shiftPeriod, type StatsPeriod } from "@/lib/stats";

interface Props {
  value: StatsPeriod;
  onChange: (period: StatsPeriod) => void;
}

/** Chọn kỳ thống kê: Tháng / Năm + nút ‹ › lùi tiến (không tiến quá tháng / năm hiện tại) */
export function PeriodPicker({ value, onChange }: Props) {
  const thisMonth = monthOf(todayVn());
  const year = isYearPeriod(value);
  const current = year ? thisMonth.slice(0, 4) : thisMonth;
  const next = shiftPeriod(value, 1);

  return (
    <Group justify="space-between" wrap="nowrap" gap="sm">
      <SegmentedControl
        size="sm"
        data={[
          { value: "month", label: "Tháng" },
          { value: "year", label: "Năm" },
        ]}
        value={year ? "year" : "month"}
        // Đổi Tháng → Năm giữ năm đang xem; Năm → Tháng: năm nay thì về tháng này, năm khác thì tháng 12
        onChange={(mode) => onChange(mode === "year" ? value.slice(0, 4) : value === thisMonth.slice(0, 4) ? thisMonth : `${value}-12`)}
      />
      <Group gap={4} wrap="nowrap">
        <ActionIcon variant="subtle" color="dark" radius="xl" size="lg" aria-label="Kỳ trước" onClick={() => onChange(shiftPeriod(value, -1))}>
          <IconChevronLeft size={20} />
        </ActionIcon>
        <Text fw={700} miw={110} ta="center" aria-live="polite">
          {periodLabel(value)}
        </Text>
        <ActionIcon
          variant="subtle"
          color="dark"
          radius="xl"
          size="lg"
          aria-label="Kỳ sau"
          disabled={next > current}
          onClick={() => onChange(next)}
        >
          <IconChevronRight size={20} />
        </ActionIcon>
      </Group>
    </Group>
  );
}
