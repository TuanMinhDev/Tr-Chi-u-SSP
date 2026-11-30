"use client";

import { RollingNumber } from "@mantine/core";
import { useEffect, useState } from "react";

/** Số tiền chạy từ 0 lên khi vừa hiện, và lăn số khi giá trị thay đổi */
export function AnimatedMoney({ value, className }: { value: number; className?: string }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(value));
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <RollingNumber
      value={shown}
      thousandSeparator="."
      decimalSeparator=","
      suffix="đ"
      tabularNumbers
      animationDuration={900}
      className={className}
    />
  );
}
