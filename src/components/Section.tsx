import { Group, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";

/** Một khối trên trang: tiêu đề nhỏ + nút phụ bên phải + nội dung */
export function Section({ title, action, children }: { title: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <Stack gap="xs">
      <Group justify="space-between" align="center" mih={28}>
        <Text fw={700} size="md">
          {title}
        </Text>
        {action}
      </Group>
      {children}
    </Stack>
  );
}
