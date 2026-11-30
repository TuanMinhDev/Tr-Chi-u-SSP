"use client";

import { Card, Group, Loader, Text, TextInput } from "@mantine/core";
import { IconAlertTriangle, IconCircleCheck, IconKey } from "@tabler/icons-react";
import { useDebouncedValue } from "@mantine/hooks";
import { useEffect } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useLookupRoom } from "@/client/rooms/rooms.api";
import { isJoinCodeShape, JOIN_CODE_MAX, JOIN_CODE_MIN, normalizeJoinCode } from "@/lib/joinCode";

/**
 * Ô mã phòng (không bắt buộc) lúc đăng ký. Gõ xong (mã đúng dạng) thì hỏi server và hiện tên phòng.
 * Mở link "…/register?code=KT7M4Q" thì tự điền sẵn mã.
 */
export function RoomCodeField() {
  const { control, setValue } = useFormContext<{ roomCode?: string }>();
  const code = normalizeJoinCode(useWatch({ control, name: "roomCode" }) ?? "");
  const [debounced] = useDebouncedValue(code, 300);
  const lookup = useLookupRoom(debounced);
  const settled = code === debounced && isJoinCodeShape(code);

  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get("code");
    if (fromLink) setValue("roomCode", normalizeJoinCode(fromLink).slice(0, JOIN_CODE_MAX));
  }, [setValue]);

  let hint = <Text size="xs" c="dimmed">Bỏ trống cũng được, admin sẽ thêm bạn vào phòng.</Text>;
  if (code.length > 0 && code.length < JOIN_CODE_MIN) hint = <Text size="xs" c="dimmed">Mã phòng có ít nhất {JOIN_CODE_MIN} ký tự</Text>;
  if (isJoinCodeShape(code) && (!settled || lookup.isLoading)) hint = <Loader size="xs" />;
  if (settled && lookup.data) {
    hint = (
      <Group gap={6} c="teal.8">
        <IconCircleCheck size={16} />
        <Text size="xs" fw={600}>
          Vào {lookup.data.name} · {lookup.data.memberCount} người
        </Text>
      </Group>
    );
  }
  if (settled && lookup.isError) {
    hint = (
      <Group gap={6} c="red.7" wrap="nowrap">
        <IconAlertTriangle size={16} style={{ flex: "none" }} />
        <Text size="xs" fw={600}>
          Không thấy phòng nào có mã này. Hỏi lại người gửi mã, hoặc bỏ trống.
        </Text>
      </Group>
    );
  }

  return (
    <Card bg="brand.0" style={{ borderColor: "var(--mantine-color-brand-1)" }}>
      <Controller
        control={control}
        name="roomCode"
        render={({ field, fieldState }) => (
          <TextInput
            label={
              <>
                Mã phòng{" "}
                <Text span c="dimmed" fw={500} size="sm">
                  (không bắt buộc)
                </Text>
              </>
            }
            description="Nhóm gửi mã cho bạn thì nhập vào để vào thẳng phòng"
            placeholder="VD: KT7M4Q"
            leftSection={<IconKey size={18} />}
            autoComplete="off"
            value={field.value ?? ""}
            onChange={(e) => field.onChange(normalizeJoinCode(e.currentTarget.value).slice(0, JOIN_CODE_MAX))}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            styles={{ input: { letterSpacing: code ? "0.14em" : undefined, fontWeight: code ? 600 : undefined } }}
          />
        )}
      />
      <div style={{ marginTop: 8 }}>{hint}</div>
    </Card>
  );
}
