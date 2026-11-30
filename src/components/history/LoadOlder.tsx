"use client";

import { Button, Text } from "@mantine/core";

interface Props {
  hasMore: boolean;
  loading: boolean;
  onLoad: () => void;
}

/** Cuối danh sách Lịch sử: "Xem cũ hơn" (lùi thêm 7 ngày) hoặc "Đã hết lịch sử" */
export function LoadOlder({ hasMore, loading, onLoad }: Props) {
  return hasMore ? (
    <Button variant="light" loading={loading} onClick={onLoad}>
      Xem cũ hơn
    </Button>
  ) : (
    <Text size="xs" c="dimmed" ta="center">
      Đã hết lịch sử
    </Text>
  );
}
