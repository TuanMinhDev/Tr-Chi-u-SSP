import { Group, Text } from "@mantine/core";
import Image from "next/image";

/** Logo + tên app */
export function BrandMark({ size = 32, withText = true }: { size?: number; withText?: boolean }) {
  return (
    <Group gap={10} wrap="nowrap">
      <Image src="/icon.svg" alt="" width={size} height={size} priority style={{ borderRadius: size * 0.22 }} />
      {withText && (
        <Text fw={800} size={size > 40 ? "xl" : "md"} c="brand.9" style={{ letterSpacing: "-0.01em" }}>
          Trà Chiều SSP
        </Text>
      )}
    </Group>
  );
}
