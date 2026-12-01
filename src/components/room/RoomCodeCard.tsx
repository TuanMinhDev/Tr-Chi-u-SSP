"use client";

import { Button, Card, Group, Text } from "@mantine/core";
import { IconCopy, IconShare } from "@tabler/icons-react";
import { showSuccess } from "@/client/api";
import { copyText } from "@/lib/copyText";
import { shareRegisterLink } from "./shareRegisterLink";

/** Cỡ chữ mã phòng theo độ dài: ≤6 ký tự to nhất, 7–9 vừa, 10–12 nhỏ (đo ở màn 390px) */
function codeSize(length: number) {
  if (length <= 6) return { fontSize: 22, letterSpacing: "0.14em" };
  if (length <= 9) return { fontSize: 18, letterSpacing: "0.08em" };
  return { fontSize: 15, letterSpacing: "0.04em" };
}

/** Mã vào phòng + nút chép / gửi link đăng ký có sẵn mã (người mới nhập mã là vào thẳng phòng) */
export function RoomCodeCard({ code, roomName }: { code: string | null; roomName: string }) {
  if (!code) return null;
  const share = () => shareRegisterLink(code, roomName);

  return (
    <Card bg="brand.0" padding="sm" pl="md" style={{ borderColor: "var(--mantine-color-brand-2)", borderStyle: "dashed", borderWidth: 1.5 }}>
      <Group wrap="nowrap" gap="sm">
        <div style={{ flex: 1, minWidth: 0 }}>
          <Text size="xs" c="dimmed">
            Mã phòng
          </Text>
          {/* Mã dài (tới 12 ký tự) thu nhỏ chữ để vẫn một dòng cạnh nút Chép trên điện thoại */}
          <Text fw={800} c="brand.9" className="tabular-nums" style={{ ...codeSize(code.length), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {code}
          </Text>
        </div>
        <Button
          variant="light"
          size="xs"
          leftSection={<IconCopy size={14} />}
          onClick={() => {
            copyText(code);
            showSuccess(`Đã chép mã ${code}`);
          }}
        >
          Chép
        </Button>
        <Button variant="default" size="xs" leftSection={<IconShare size={14} />} aria-label="Gửi link đăng ký kèm mã" onClick={share}>
          Gửi link
        </Button>
      </Group>
    </Card>
  );
}
