import { Card, Group, Text, UnstyledButton } from "@mantine/core";
import { IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";
import { DrinkIcon } from "@/components/drink/DrinkIcon";

/** Lối vào vòng quay "Hôm nay uống gì?" ở trang chủ */
export function WheelCard() {
  return (
    <UnstyledButton component={Link} href="/wheel" className="tc-press">
      <Card>
        <Group wrap="nowrap" gap="sm">
          <Group gap={-8} wrap="nowrap" aria-hidden>
            <DrinkIcon kind="milk" size={34} />
            <DrinkIcon kind="fruit" size={34} />
            <DrinkIcon kind="cake" size={34} />
          </Group>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Text fw={700}>Hôm nay uống gì?</Text>
            <Text size="xs" c="dimmed">
              Phân vân thì quay vòng cho vui
            </Text>
          </div>
          <IconChevronRight size={18} color="var(--mantine-color-gray-5)" />
        </Group>
      </Card>
    </UnstyledButton>
  );
}
