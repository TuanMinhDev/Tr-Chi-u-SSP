"use client";

import { ActionIcon, Button, Card, Divider, Group, Image, NumberInput, Stack, Text, TextInput } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCamera, IconTrash } from "@tabler/icons-react";
import { Fragment, useRef } from "react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { useAddRide } from "@/client/bills/bills.api";
import type { BillFormValues, IRoomMemberOfBill } from "@/client/bills/bills.type";
import { DrinkIcon } from "@/components/drink/DrinkIcon";
import { MemberPill } from "@/components/MemberPill";
import { formatVnd, sum } from "@/lib/money";

/** Ô xám thay cho ảnh hoá đơn xe đã tự xoá (sau IMAGE_KEEP_DAYS ngày) */
const EXPIRED_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="52" height="68"><rect width="52" height="68" rx="8" fill="#f1ece6"/><text x="26" y="32" font-size="9" text-anchor="middle" fill="#8a7a6b" font-family="sans-serif">Ảnh</text><text x="26" y="44" font-size="9" text-anchor="middle" fill="#8a7a6b" font-family="sans-serif">đã xoá</text></svg>',
  );

/**
 * Tiền xe đi tới quán (Grab Bike/Car…): chụp ảnh hoá đơn xe → AI đọc số tiền → chọn ai đi chuyến đó.
 * Mỗi chuyến chia đều cho người được chọn (chưa chọn ai thì chia cả nhóm). Người trả quán trả luôn tiền xe.
 */
export function RideSection({ billId, members }: { billId: number; members: IRoomMemberOfBill[] }) {
  const { control, setValue, register, formState } = useFormContext<BillFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "rides" });
  const rides = useWatch({ control, name: "rides" }) ?? [];
  const participantIds = useWatch({ control, name: "participantIds" }) ?? [];
  const participants = members.filter((m) => participantIds.includes(m.id));
  const fileInput = useRef<HTMLInputElement>(null);

  const addRide = useAddRide({
    onSuccess: (scan) => {
      append({ name: scan.name, amount: scan.amount, imageId: scan.imageId, riderIds: [] });
      if (scan.error) notifications.show({ color: "orange", title: "Nhập số tiền xe giúp nhé", message: scan.error });
    },
  });

  const toggleRider = (index: number, userId: number) => {
    const current = (rides[index]?.riderIds ?? []).filter((id): id is number => typeof id === "number");
    const next = current.includes(userId) ? current.filter((id) => id !== userId) : [...current, userId];
    setValue(`rides.${index}.riderIds`, next, { shouldDirty: true });
  };

  return (
    <Card>
      <Stack gap="md">
        <Group justify="space-between">
          <Group gap={8}>
            <DrinkIcon kind="ride" size={30} />
            <Text fw={700}>
              Tiền xe <Text span c="dimmed" fw={500}>({fields.length})</Text>
            </Text>
          </Group>
          {fields.length > 0 && (
            <Text fw={700} className="tabular-nums">
              {formatVnd(sum(rides.map((r) => r?.amount ?? 0)))}
            </Text>
          )}
        </Group>
        {fields.length === 0 && (
          <Text size="xs" c="dimmed" mt={-8}>
            Đi Grab tới quán? Chụp hoá đơn xe rồi chọn ai đi chuyến đó — tiền xe chia đều cho những người đó.
          </Text>
        )}

        {fields.map((field, index) => {
          const ride = rides[index];
          const riderIds = (ride?.riderIds ?? []).filter((id): id is number => typeof id === "number");
          const each = riderIds.length > 0 ? (ride?.amount ?? 0) / riderIds.length : 0;
          const error = formState.errors.rides?.[index];
          return (
            <Fragment key={field.id}>
              {index > 0 && <Divider color="var(--app-border)" />}
              <Stack gap="xs">
                <Group wrap="nowrap" align="flex-start" gap="sm">
                  <a href={`/api/bills/${billId}/rides/${field.imageId}`} target="_blank" rel="noreferrer" aria-label="Xem ảnh hoá đơn xe">
                    <Image
                      src={`/api/bills/${billId}/rides/${field.imageId}`}
                      fallbackSrc={EXPIRED_IMAGE}
                      alt=""
                      w={52}
                      h={68}
                      radius="md"
                      fit="cover"
                    />
                  </a>
                  <Stack gap={6} style={{ flex: 1, minWidth: 0 }}>
                    <TextInput size="sm" aria-label="Tên chuyến xe" {...register(`rides.${index}.name`)} error={error?.name?.message} />
                    <NumberInput
                      size="sm"
                      aria-label="Tiền xe"
                      value={ride?.amount ?? 0}
                      onChange={(v) => setValue(`rides.${index}.amount`, Number(v) || 0, { shouldDirty: true, shouldValidate: true })}
                      thousandSeparator="."
                      decimalSeparator=","
                      suffix=" đ"
                      min={0}
                      allowNegative={false}
                      allowDecimal={false}
                      error={error?.amount?.message}
                    />
                  </Stack>
                  <ActionIcon variant="subtle" color="red" aria-label="Bỏ chuyến xe này" onClick={() => remove(index)}>
                    <IconTrash size={18} />
                  </ActionIcon>
                </Group>
                <Text size="xs" fw={600}>
                  Ai đi chuyến này?
                </Text>
                <Group gap={6}>
                  {participants.map((m) => (
                    <MemberPill key={m.id} size="sm" userId={m.id} name={m.displayName} selected={riderIds.includes(m.id)} onToggle={() => toggleRider(index, m.id)} />
                  ))}
                </Group>
                <Text size="xs" c={riderIds.length > 0 ? "teal.8" : "orange.8"} fw={600}>
                  {riderIds.length > 0
                    ? `${riderIds.length} người · mỗi người khoảng ${formatVnd(Math.round(each))}`
                    : "Chưa chọn ai — đang chia cho cả nhóm"}
                </Text>
              </Stack>
            </Fragment>
          );
        })}

        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (file) addRide.mutate({ id: billId, image: file });
          }}
        />
        <Button variant="light" leftSection={<IconCamera size={18} />} loading={addRide.isPending} onClick={() => fileInput.current?.click()}>
          {addRide.isPending ? "AI đang đọc hoá đơn xe…" : "Chụp hoá đơn xe"}
        </Button>
      </Stack>
    </Card>
  );
}
