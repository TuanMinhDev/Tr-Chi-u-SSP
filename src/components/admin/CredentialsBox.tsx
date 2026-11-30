"use client";

import { Alert, Button, Code, Stack, Text } from "@mantine/core";
import { IconCopy, IconKey } from "@tabler/icons-react";
import { showSuccess } from "@/client/api";
import { copyText } from "@/lib/copyText";

/** Sau khi tạo / reset: hiện tên đăng nhập + mật khẩu tạm để admin gửi cho người dùng */
export function CredentialsBox({ phone, password, onDone }: { phone: string; password: string; onDone: () => void }) {
  const message = [
    "Tài khoản Trà Chiều SSP 🍵",
    `Vào: ${window.location.origin}`,
    `Số điện thoại: ${phone}`,
    `Mật khẩu tạm: ${password}`,
    "(Lần đầu đăng nhập sẽ được yêu cầu đổi mật khẩu)",
  ].join("\n");

  return (
    <Stack gap="md" className="tc-stagger">
      <Alert color="teal" radius="md" icon={<IconKey size={18} />} title="Gửi thông tin này cho người dùng">
        <Text size="sm">Mật khẩu tạm chỉ hiện một lần. Người dùng sẽ phải đổi khi đăng nhập lần đầu.</Text>
      </Alert>
      <Code block style={{ whiteSpace: "pre-wrap", fontSize: 13 }}>
        {message}
      </Code>
      <Button
        leftSection={<IconCopy size={18} />}
        onClick={() => {
          copyText(message);
          showSuccess("Đã chép — dán vào Zalo gửi cho họ nhé");
        }}
      >
        Chép để gửi
      </Button>
      <Button variant="subtle" color="gray" onClick={onDone}>
        Xong
      </Button>
    </Stack>
  );
}

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** Mật khẩu tạm 8 ký tự, bỏ các ký tự dễ nhầm (0/o, 1/l/i) */
export function randomPassword(length = 8): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}
