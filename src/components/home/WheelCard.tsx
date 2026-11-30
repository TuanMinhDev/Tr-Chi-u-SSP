import { Card, Group, Text, ThemeIcon, UnstyledButton } from "@mantine/core";
import { IconChevronRight, IconRefresh } from "@tabler/icons-react";
import Link from "next/link";

/** Lối vào vòng quay ý kiến của phòng ở trang chủ */
export function WheelCard() {
  return (
    <UnstyledButton component={Link} href="/wheel" className="tc-press">
      <Card>
        <Group wrap="nowrap" gap="sm">
          <ThemeIcon size={40} radius="xl" variant="light" aria-hidden>
            <IconRefresh size={22} />
          </ThemeIcon>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Text fw={700}>Vòng quay</Text>
            <Text size="xs" c="dimmed">
              Cả phòng góp ý rồi quay — ai cũng thấy kết quả
            </Text>
          </div>
          <IconChevronRight size={18} color="var(--mantine-color-gray-5)" />
        </Group>
      </Card>
    </UnstyledButton>
  );
}
