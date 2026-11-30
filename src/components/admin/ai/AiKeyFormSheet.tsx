"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Anchor, Button, SegmentedControl, Stack, Text } from "@mantine/core";
import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { showSuccess } from "@/client/api";
import { useCreateAiKey } from "@/client/ai/ai.api";
import { Field } from "@/components/form/Field";
import { ResponsiveSheet } from "@/components/ResponsiveSheet";
import { AI_PROVIDER_ORDER, AI_PROVIDERS, type AiProviderName } from "@/lib/aiProviders";
import { createAiKeySchema } from "@/server/validators/ai";

interface Props {
  opened: boolean;
  onClose: () => void;
  /** Nơi cấp key chọn sẵn (bấm "Thêm" ở nhóm nào thì chọn nhóm đó) */
  provider: AiProviderName;
  /** Số key hiện có của từng nơi, để đặt tên gợi nhớ mặc định */
  counts: Record<AiProviderName, number>;
}

/** Thêm key Gemini / OpenRouter — key được mã hoá trước khi lưu, không bao giờ hiện lại đầy đủ */
export function AiKeyFormSheet({ opened, onClose, provider, counts }: Props) {
  return (
    <ResponsiveSheet opened={opened} onClose={onClose} title="Thêm key AI">
      <KeyForm key={opened ? provider : "closed"} onDone={onClose} provider={provider} counts={counts} />
    </ResponsiveSheet>
  );
}

const defaultLabel = (p: AiProviderName, counts: Record<AiProviderName, number>) => `${AI_PROVIDERS[p].name} ${counts[p] + 1}`;

function KeyForm({ onDone, provider, counts }: { onDone: () => void; provider: AiProviderName; counts: Record<AiProviderName, number> }) {
  const methods = useForm<z.input<typeof createAiKeySchema>, unknown, z.output<typeof createAiKeySchema>>({
    resolver: zodResolver(createAiKeySchema),
    defaultValues: { provider, label: defaultLabel(provider, counts), apiKey: "" },
  });
  const chosen = (useWatch({ control: methods.control, name: "provider" }) ?? "GEMINI") as AiProviderName;
  const info = AI_PROVIDERS[chosen];
  const create = useCreateAiKey({
    onSuccess: () => {
      showSuccess("Đã thêm key — bấm “Kiểm tra” để thử");
      onDone();
    },
  });

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit((values) => create.mutate(values))}>
        <Stack gap="md">
          <Controller
            control={methods.control}
            name="provider"
            render={({ field }) => (
              <SegmentedControl
                fullWidth
                value={field.value ?? "GEMINI"}
                onChange={(v) => {
                  const next = v as AiProviderName;
                  // Đổi nơi cấp mà tên vẫn là tên mặc định cũ thì đổi theo
                  if (methods.getValues("label") === defaultLabel(chosen, counts)) methods.setValue("label", defaultLabel(next, counts));
                  field.onChange(next);
                }}
                data={AI_PROVIDER_ORDER.map((p) => ({ value: p, label: AI_PROVIDERS[p].name }))}
              />
            )}
          />
          <Text size="sm" c="dimmed">
            Lấy key miễn phí tại{" "}
            <Anchor href={info.keyUrl} target="_blank" rel="noreferrer">
              {info.site}
            </Anchor>
            {chosen === "GEMINI"
              ? " (mỗi tài khoản Google một key để có thêm lượt). Dùng trước."
              : " (không cần nạp tiền). Chỉ dùng khi mọi key Gemini hết lượt."}
          </Text>
          <Field type="text" name="label" label="Tên gợi nhớ" placeholder="Key của Minh" />
          <Field type="password" name="apiKey" label="API key" placeholder={info.placeholder} autoComplete="off" autoFocus />
          <Button type="submit" loading={create.isPending}>
            Thêm key {info.name}
          </Button>
        </Stack>
      </form>
    </FormProvider>
  );
}
