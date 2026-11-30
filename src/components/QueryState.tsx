"use client";

import { Alert, Button, Skeleton, Stack } from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { ApiError } from "@/client/api";

interface Props<T> {
  query: UseQueryResult<T, ApiError>;
  children: (data: T) => ReactNode;
  /** Khung chờ khi đang tải — mặc định vài thẻ xám */
  loader?: ReactNode;
}

/** Bọc phần hiện dữ liệu: tự hiện khung chờ / lỗi + nút thử lại */
export function QueryState<T>({ query, children, loader }: Props<T>) {
  if (query.isPending) return <>{loader ?? <CardSkeleton />}</>;
  if (query.isError) {
    return (
      <Alert color="red" radius="lg" icon={<IconAlertCircle />} title="Không tải được dữ liệu">
        {query.error.message}
        <Button mt="sm" size="xs" variant="white" color="red" onClick={() => query.refetch()}>
          Thử lại
        </Button>
      </Alert>
    );
  }
  return <>{children(query.data)}</>;
}

export function CardSkeleton({ count = 3, height = 72 }: { count?: number; height?: number }) {
  return (
    <Stack gap="sm">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} height={height} radius="lg" />
      ))}
    </Stack>
  );
}
