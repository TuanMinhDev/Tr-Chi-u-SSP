"use client";

import { Button, Card, Group, Text } from "@mantine/core";
import { IconCopy, IconShare } from "@tabler/icons-react";
import { showSuccess } from "@/client/api";
import { copyText } from "@/lib/copyText";
import { shareRegisterLink } from "./shareRegisterLink";

/** Cỡ chữ mã phòng theo độ dài: ≤6 ký tự to nhất, 7–9 vừa, 10–12 nhỏ (đo ở màn 390px) */
function codeSize(length: number) {
  if (length <= 6) return { fontSize: 24, letterSpacing: "0.16em" };
  if (length <= 9) return { fontSize: 20, letterSpacing: "0.1em" };
  return { fontSize: 17, letterSpacing: "0.06em" };
}

/** Mã vào phòng + nút chép / gửi link đăng ký có sẵn mã (người mới nhập mã là vào thẳng phòng) */
export function RoomCodeCard({ code, roomName }: { code: string | null; roomName: string }) {
  if (!code) return null;
  const share = () => shareRegisterLink(code, roomName);

  return (
    <Card bg="brand.0" style={{ borderColor: "var(--mantine-color-brand-2)", borderStyle: "dashed", borderWidth: 1.5 }}>
      <Group wrap="nowrap" gap="sm">
        <div style={{ flex: 1, minWidth: 0 }}>
          <Text size="xs" c="dimmed">
            Mã phòng · nhập lúc đăng ký là vào thẳng phòng
          </Text>
          {/* Mã dài (tới 12 ký tự) thu nhỏ chữ để vẫn một dòng cạnh nút Chép trên điện thoại */}
          <Text fw={800} c="brand.9" className="tabular-nums" style={{ ...codeSize(code.length), overflowWrap: "anywhere" }}>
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
