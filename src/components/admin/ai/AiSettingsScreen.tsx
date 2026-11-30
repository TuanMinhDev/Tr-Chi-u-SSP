"use client";

import { Alert, Badge, Button, Card, Divider, Group, Stack, Text } from "@mantine/core";
import { IconInfoCircle, IconKey, IconPlus } from "@tabler/icons-react";
import { Fragment, useState } from "react";
import { useGetAiKeys, useGetAiSettings, useReorderAiKeys } from "@/client/ai/ai.api";
import type { IAiKey } from "@/client/ai/ai.type";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { QueryState } from "@/components/QueryState";
import { AI_PROVIDER_ORDER, AI_PROVIDERS, type AiProviderName } from "@/lib/aiProviders";
import { AiKeyFormSheet } from "./AiKeyFormSheet";
import { AiKeyGuide } from "./AiKeyGuide";
import { AiKeyRow } from "./AiKeyRow";
import { AiModelCard } from "./AiModelCard";

/** Admin: model + key Gemini (dùng trước) và key OpenRouter (dự phòng), cách lấy key miễn phí */
export function AiSettingsScreen() {
  const settings = useGetAiSettings();
  const keys = useGetAiKeys();
  const reorder = useReorderAiKeys();
  const [adding, setAdding] = useState<AiProviderName | null>(null);

  const list = keys.data ?? [];
  const groups = AI_PROVIDER_ORDER.map((provider) => ({ provider, keys: list.filter((k) => k.provider === provider) }));
  const counts = Object.fromEntries(groups.map((g) => [g.provider, g.keys.length])) as Record<AiProviderName, number>;

  /** Đổi thứ tự trong một nhóm; gửi cả danh sách (Gemini trước, OpenRouter sau) */
  const move = (provider: AiProviderName, from: number, to: number) => {
    const ids = groups.flatMap((g) => {
      const groupIds = g.keys.map((k) => k.id);
      if (g.provider === provider) groupIds.splice(to, 0, ...groupIds.splice(from, 1));
      return groupIds;
    });
    reorder.mutate(ids);
  };

  return (
    <Stack gap="md">
      <PageHeader title="Cài đặt AI" subtitle="Gemini đọc hoá đơn, OpenRouter dự phòng" backHref="/profile" />

      <Stack gap="md" className="tc-stagger">
        <Alert color="brand" variant="light" radius="md" p="xs" icon={<IconInfoCircle size={18} />}>
          <Text size="xs">
            Dùng lần lượt từ trên xuống: hết key Gemini mới sang key OpenRouter. Key nào hết lượt miễn phí sẽ tự nghỉ
            tới giờ reset và app chuyển sang key kế tiếp.
          </Text>
        </Alert>

        <QueryState query={keys}>
          {() =>
            list.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<IconKey size={28} />}
                  title="Chưa có key nào"
                  description="Thêm ít nhất 1 key để AI đọc được hoá đơn. Chưa có key thì mọi người vẫn nhập tay được."
                  action={<Button onClick={() => setAdding("GEMINI")}>Thêm key</Button>}
                />
              </Card>
            ) : (
              <Stack gap="md">
                {groups.map((g) => (
                  <KeyGroup key={g.provider} provider={g.provider} keys={g.keys} onAdd={() => setAdding(g.provider)} onMove={move} />
                ))}
              </Stack>
            )
          }
        </QueryState>

        <QueryState query={settings} loader={null}>
          {(data) => <AiModelCard key={`${data.model}|${data.openrouterModel}`} settings={data} />}
        </QueryState>

        <AiKeyGuide />
      </Stack>

      <AiKeyFormSheet opened={adding !== null} onClose={() => setAdding(null)} provider={adding ?? "GEMINI"} counts={counts} />
    </Stack>
  );
}

function KeyGroup({
  provider,
  keys,
  onAdd,
  onMove,
}: {
  provider: AiProviderName;
  keys: IAiKey[];
  onAdd: () => void;
  onMove: (provider: AiProviderName, from: number, to: number) => void;
}) {
  const info = AI_PROVIDERS[provider];
  return (
    <Card>
      <Stack gap="sm">
        <Group justify="space-between" wrap="nowrap" align="flex-start">
          <Group gap={6} style={{ minWidth: 0 }}>
            <Text fw={700}>Key {info.name}</Text>
            <Badge size="xs" variant="light" color={provider === "GEMINI" ? "brand" : "gray"} style={{ maxWidth: "100%" }}>
              {info.role}
            </Badge>
          </Group>
          <Button
            size="compact-sm"
            variant={keys.length ? "light" : "filled"}
            leftSection={<IconPlus size={14} />}
            onClick={onAdd}
            style={{ flex: "none" }}
          >
            Thêm
          </Button>
        </Group>
        {keys.length === 0 ? (
          <Text size="sm" c="dimmed">
            {provider === "OPENROUTER"
              ? "Chưa có key OpenRouter — thêm để AI vẫn đọc được hoá đơn khi mọi key Gemini hết lượt."
              : "Chưa có key Gemini — đang chỉ dùng OpenRouter (ít lượt hơn). Nên thêm key Gemini."}
          </Text>
        ) : (
          <Stack gap={0}>
            {keys.map((k, i) => (
              <Fragment key={k.id}>
                {i > 0 && <Divider color="var(--app-border)" />}
                <AiKeyRow aiKey={k} index={i} total={keys.length} onMove={(from, to) => onMove(provider, from, to)} />
              </Fragment>
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  );
}
