"use client";

import { Button, Card, Group, Text } from "@mantine/core";
import { IconCopy, IconShare } from "@tabler/icons-react";
import { showSuccess } from "@/client/api";
import { copyText } from "@/lib/copyText";

/** Mã vào phòng + nút chép / gửi link đăng ký có sẵn mã (người mới nhập mã là vào thẳng phòng) */
export function RoomCodeCard({ code, roomName }: { code: string | null; roomName: string }) {
  if (!code) return null;
  const link = () => `${window.location.origin}/register?code=${code}`;
  const share = async () => {
    const text = `Vào ${roomName} trên Trà Chiều SSP: ${link()}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Trà Chiều SSP", text });
        return;
      } catch {
        // Người dùng huỷ chia sẻ → chép link cho chắc
      }
    }
    copyText(text);
    showSuccess("Đã chép link đăng ký kèm mã — gửi vào nhóm Zalo nhé");
  };

  return (
    <Card bg="brand.0" style={{ borderColor: "var(--mantine-color-brand-2)", borderStyle: "dashed", borderWidth: 1.5 }}>
      <Group wrap="nowrap" gap="sm">
        <div style={{ flex: 1, minWidth: 0 }}>
          <Text size="xs" c="dimmed">
            Mã phòng · nhập lúc đăng ký là vào thẳng phòng
          </Text>
          <Text fw={800} c="brand.9" className="tabular-nums" style={{ fontSize: 24, letterSpacing: "0.16em" }}>
            {code}
          </Text>
        </div>
        <Button
          variant="light"
          size="sm"
          leftSection={<IconCopy size={16} />}
          onClick={() => {
            copyText(code);
            showSuccess(`Đã chép mã ${code}`);
          }}
        >
          Chép
        </Button>
        <Button variant="default" size="sm" px={10} aria-label="Gửi link đăng ký kèm mã" onClick={share}>
          <IconShare size={18} />
        </Button>
      </Group>
    </Card>
  );
}
