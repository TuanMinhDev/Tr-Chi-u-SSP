"use client";

import { Button, Text } from "@mantine/core";

interface Props {
  hasMore: boolean;
  loading: boolean;
  onLoad: () => void;
  /** Chữ trên nút (mặc định "Xem cũ hơn") */
  label?: string;
  /** Chữ khi đã hết (mặc định "Đã hết lịch sử") */
  doneLabel?: string;
}

/** Cuối danh sách Lịch sử: "Xem cũ hơn" (lùi thêm 7 ngày) hoặc "Đã hết lịch sử" */
export function LoadOlder({ hasMore, loading, onLoad, label = "Xem cũ hơn", doneLabel = "Đã hết lịch sử" }: Props) {
  return hasMore ? (
    <Button variant="light" loading={loading} onClick={onLoad}>
      {label}
    </Button>
  ) : (
    <Text size="xs" c="dimmed" ta="center">
      {doneLabel}
    </Text>
  );
}
