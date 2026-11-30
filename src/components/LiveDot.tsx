import { Group, Text } from "@mantine/core";

/** Chấm xanh "Trực tiếp" (đỏ khi mất kết nối) — cho biết màn này tự cập nhật, không cần tải lại */
export function LiveDot({ offline, label = "Trực tiếp" }: { offline: boolean; label?: string }) {
  return (
    <Group gap={6} wrap="nowrap">
      <span
        aria-hidden
        style={{
          width: 8,
          height: 8,
          borderRadius: 99,
          flex: "none",
          background: offline ? "var(--mantine-color-red-6)" : "var(--mantine-color-teal-6)",
          animation: offline ? undefined : "tc-blink 1.6s ease-in-out infinite",
        }}
      />
      <Text size="xs" c={offline ? "red.7" : "dimmed"}>
        {offline ? "Mất kết nối, đang thử lại…" : label}
      </Text>
    </Group>
  );
}
