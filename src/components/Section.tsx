import { Group, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";

/** Một khối trên trang: tiêu đề đậm + chữ phụ / nút bên phải + nội dung */
export function Section({ title, action, children }: { title: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <Stack gap={8}>
      <Group justify="space-between" align="center" mih={26} wrap="nowrap" gap="sm">
        <Text fw={800} fz={15.5}>
          {title}
        </Text>
        {typeof action === "string" ? (
          <Text size="xs" c="dimmed">
            {action}
          </Text>
        ) : (
          action
        )}
      </Group>
      {children}
    </Stack>
  );
}
