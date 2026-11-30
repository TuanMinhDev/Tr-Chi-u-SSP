"use client";

import { Anchor, Badge, Card, Divider, Group, List, Stack, Text } from "@mantine/core";
import { IconExternalLink } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { AI_PROVIDERS, type AiProviderName } from "@/lib/aiProviders";

/** Cách lấy key miễn phí ở từng nơi (link mở tab mới) */
const STEPS: Record<AiProviderName, { steps: ReactNode[]; note: ReactNode }> = {
  GEMINI: {
    steps: [
      <>
        Mở{" "}
        <KeyLink href={AI_PROVIDERS.GEMINI.keyUrl}>aistudio.google.com/apikey</KeyLink>, đăng nhập tài khoản Google.
      </>,
      <>
        Bấm <b>Create API key</b> → copy key (bắt đầu bằng <code>AIza</code>).
      </>,
      <>
        Quay lại đây bấm <b>Thêm key</b>, chọn <b>Gemini</b>, dán key.
      </>,
    ],
    note: "Miễn phí, lượt reset 15:00 hằng ngày. Mỗi tài khoản Google tạo một key để có thêm lượt.",
  },
  OPENROUTER: {
    steps: [
      <>
        Mở{" "}
        <KeyLink href={AI_PROVIDERS.OPENROUTER.keyUrl}>openrouter.ai/settings/keys</KeyLink>, đăng nhập bằng Google,
        GitHub hoặc email.
      </>,
      <>
        Bấm <b>Create API Key</b> → copy key (bắt đầu bằng <code>sk-or-v1-</code>). Không cần nạp tiền.
      </>,
      <>
        Quay lại đây bấm <b>Thêm key</b>, chọn <b>OpenRouter</b>, dán key.
      </>,
    ],
    note: (
      <>
        Model miễn phí (đuôi <code>:free</code>): 50 lượt/ngày, nạp 10 USD một lần thì 1.000 lượt/ngày; reset 7:00 sáng.
        Nếu báo “chưa cho dùng model miễn phí” thì vào{" "}
        <KeyLink href="https://openrouter.ai/settings/privacy">openrouter.ai/settings/privacy</KeyLink> bật cho phép. Model
        miễn phí có thể giữ lại ảnh để huấn luyện.
      </>
    ),
  },
};

function KeyLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Anchor href={href} target="_blank" rel="noreferrer" fw={600} inherit>
      {children}
      <IconExternalLink size={12} style={{ marginLeft: 2, verticalAlign: -1 }} />
    </Anchor>
  );
}

export function AiKeyGuide() {
  return (
    <Card>
      <Stack gap="sm">
        <div>
          <Text fw={700}>Lấy key miễn phí ở đâu?</Text>
          <Text size="xs" c="dimmed">
            Thêm key ở cả hai nơi: hết lượt Gemini thì app tự chuyển sang OpenRouter.
          </Text>
        </div>
        {(Object.keys(STEPS) as AiProviderName[]).map((p, i) => (
          <Stack key={p} gap={6}>
            {i > 0 && <Divider color="var(--app-border)" />}
            <Group gap={6}>
              <Text fw={700} size="sm">
                {AI_PROVIDERS[p].name}
              </Text>
              <Badge size="xs" variant="light" color={p === "GEMINI" ? "brand" : "gray"}>
                {AI_PROVIDERS[p].role}
              </Badge>
            </Group>
            <List type="ordered" size="sm" spacing={2}>
              {STEPS[p].steps.map((step, n) => (
                <List.Item key={n}>{step}</List.Item>
              ))}
            </List>
            <Text size="xs" c="dimmed">
              {STEPS[p].note}
            </Text>
          </Stack>
        ))}
      </Stack>
    </Card>
  );
}
