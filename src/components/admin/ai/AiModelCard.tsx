"use client";

import { Autocomplete, Button, Card, Divider, Group, Stack, Text } from "@mantine/core";
import { useState } from "react";
import { showSuccess } from "@/client/api";
import { useSaveAiSettings } from "@/client/ai/ai.api";
import type { IAiSettings } from "@/client/ai/ai.type";

/** Gợi ý; admin gõ tên model khác được (tên model đổi theo thời gian) */
/** Đã kiểm 27/11/2026: gemini-2.5-* không còn cho người dùng mới; bản mới nhất hay quá tải giờ cao điểm */
const GEMINI_SUGGESTIONS = ["gemini-3.8-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"];
/** Model miễn phí đọc được ảnh trên OpenRouter (danh sách đổi thường xuyên — xem openrouter.ai/models?q=free) */
const OPENROUTER_SUGGESTIONS = ["nvidia/nemotron-3.5-super-vl:free", "google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free"];

/** Model đọc hoá đơn của từng nơi cấp key */
export function AiModelCard({ settings }: { settings: IAiSettings }) {
  return (
    <Card>
      <Stack gap="sm">
        <Text fw={700}>Model đọc hoá đơn</Text>
        <ModelField
          label="Gemini"
          hint="Bản Flash có gói miễn phí. Báo “quá tải” thì đổi sang bản cũ hơn (vd gemini-3.5-flash); hết lượt nhiều thì thử bản Flash-Lite."
          field="model"
          value={settings.model}
          suggestions={GEMINI_SUGGESTIONS}
        />
        <Divider color="var(--app-border)" />
        <ModelField
          label="OpenRouter (dự phòng)"
          hint="Chọn model có đuôi :free và đọc được ảnh. Model miễn phí hay bị gỡ — báo lỗi model thì đổi sang model khác."
          field="openrouterModel"
          value={settings.openrouterModel}
          suggestions={OPENROUTER_SUGGESTIONS}
        />
      </Stack>
    </Card>
  );
}

function ModelField({
  label,
  hint,
  field,
  value: saved,
  suggestions,
}: {
  label: string;
  hint: string;
  field: keyof IAiSettings;
  value: string;
  suggestions: string[];
}) {
  const [value, setValue] = useState(saved);
  const save = useSaveAiSettings({ onSuccess: () => showSuccess(`Đã lưu model ${label}`) });

  return (
    <Stack gap={6}>
      <div>
        <Text size="sm" fw={600}>
          {label}
        </Text>
        <Text size="xs" c="dimmed">
          {hint}
        </Text>
      </div>
      <Group gap="sm" wrap="nowrap" align="flex-end">
        <Autocomplete aria-label={`Model ${label}`} data={suggestions} value={value} onChange={setValue} style={{ flex: 1 }} size="md" />
        <Button
          size="md"
          disabled={!value.trim() || value.trim() === saved}
          loading={save.isPending}
          onClick={() => save.mutate({ [field]: value.trim() })}
        >
          Lưu
        </Button>
      </Group>
    </Stack>
  );
}
