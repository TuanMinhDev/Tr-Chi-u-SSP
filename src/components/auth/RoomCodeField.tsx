"use client";

import { Alert, Card, Group, Loader, Stack, Text, TextInput } from "@mantine/core";
import { IconAlertTriangle, IconCircleCheck, IconKey } from "@tabler/icons-react";
import { useDebouncedValue } from "@mantine/hooks";
import { useEffect, useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useLookupRoom } from "@/client/rooms/rooms.api";
import { isJoinCodeShape, JOIN_CODE_MAX, JOIN_CODE_MIN, normalizeJoinCode } from "@/lib/joinCode";

/** Mã phòng gắn ở cuối link mời (…/register?code=TRACHIEUSSP) */
function codeFromLink(): string {
  if (typeof window === "undefined") return "";
  return normalizeJoinCode(new URLSearchParams(window.location.search).get("code") ?? "").slice(0, JOIN_CODE_MAX);
}

/**
 * Mở trang Đăng ký từ link mời: báo ngay đầu trang là được mời vào phòng nào (ô mã phòng ở cuối form đã điền sẵn).
 * Lần vẽ đầu chưa có kết quả tra phòng nên server và trình duyệt vẽ giống nhau (không lệch hydrate).
 */
export function RoomInviteBanner() {
  const [code] = useState(codeFromLink);
  const lookup = useLookupRoom(code);
  if (!lookup.data) return null;
  return (
    <Alert color="teal" radius="lg" icon={<IconCircleCheck size={18} />} title={`Bạn được mời vào ${lookup.data.name}`}>
      Mã phòng {code} đã điền sẵn — đăng ký xong là vào thẳng phòng, không cần nhập mã.
      {lookup.data.kind === "BILL" && " Đây là phòng chia tiền nên nhớ điền ngân hàng + số tài khoản nhận tiền."}
    </Alert>
  );
}

/**
 * Ô mã phòng (không bắt buộc) lúc đăng ký. Gõ xong (mã đúng dạng) thì hỏi server và hiện tên phòng.
 * Mở link "…/register?code=KT7M4Q" thì tự điền sẵn mã.
 */
export function RoomCodeField() {
  const { control, setValue } = useFormContext<{ roomCode?: string; bankBin?: string | null; bankAccountNo?: string }>();
  const code = normalizeJoinCode(useWatch({ control, name: "roomCode" }) ?? "");
  const bankBin = useWatch({ control, name: "bankBin" });
  const bankAccountNo = useWatch({ control, name: "bankAccountNo" });
  const hasBank = Boolean(bankBin && bankAccountNo);
  const [debounced] = useDebouncedValue(code, 300);
  const lookup = useLookupRoom(debounced);
  const settled = code === debounced && isJoinCodeShape(code);

  useEffect(() => {
    const fromLink = codeFromLink();
    if (fromLink) setValue("roomCode", fromLink);
  }, [setValue]);

  let hint = <Text size="xs" c="dimmed">Bỏ trống cũng được, admin sẽ thêm bạn vào phòng.</Text>;
  if (code.length > 0 && code.length < JOIN_CODE_MIN) hint = <Text size="xs" c="dimmed">Mã phòng có ít nhất {JOIN_CODE_MIN} ký tự</Text>;
  if (isJoinCodeShape(code) && (!settled || lookup.isLoading)) hint = <Loader size="xs" />;
  if (settled && lookup.data) {
    hint = (
      <Stack gap={4}>
        <Group gap={6} c="teal.8">
          <IconCircleCheck size={16} />
          <Text size="xs" fw={600}>
            Vào {lookup.data.name} · {lookup.data.memberCount} người
          </Text>
        </Group>
        {lookup.data.kind === "BILL" && !hasBank && (
          <Text size="xs" c="orange.8" fw={600}>
            Phòng chia tiền: điền ngân hàng + số tài khoản ở trên để mọi người chuyển trả bạn
          </Text>
        )}
      </Stack>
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
