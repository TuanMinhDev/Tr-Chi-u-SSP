"use client";

import { Alert, Anchor, Card, Group, Stack, Text } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import Link from "next/link";
import { useFormContext, useWatch } from "react-hook-form";
import type { BillFormValues, IRoomMemberOfBill } from "@/client/bills/bills.type";
import { Field } from "@/components/form/Field";
import { MemberPill } from "@/components/MemberPill";

/** Ai tham gia (chọn trong thành viên phòng) + ai đã trả tiền cho quán (`lockPayer`: hoá đơn đã gửi) */
export function PeopleSection({ members, lockPayer = false }: { members: IRoomMemberOfBill[]; lockPayer?: boolean }) {
  const { control, setValue, getValues, formState } = useFormContext<BillFormValues>();
  const participantIds = useWatch({ control, name: "participantIds" }) ?? [];
  const payerId = useWatch({ control, name: "payerId" });
  const payer = members.find((m) => m.id === payerId);
  const error = formState.errors.participantIds?.message;

  const setParticipants = (next: number[]) => {
    setValue("participantIds", next, { shouldDirty: true, shouldValidate: formState.isSubmitted });
    // Bỏ người khỏi nhóm thì bỏ luôn họ khỏi các món, chuyến xe, số phần chia đều
    const keep = new Set(next);
    setValue(
      "participantParts",
      (getValues("participantParts") ?? []).filter((p) => keep.has(p.userId)),
      { shouldDirty: true },
    );
    setValue(
      "items",
      getValues("items").map((item) => ({ ...item, eaters: (item.eaters ?? []).filter((e) => keep.has(e.userId)) })),
      { shouldDirty: true },
    );
    setValue(
      "rides",
      (getValues("rides") ?? []).map((ride) => ({ ...ride, riderIds: (ride.riderIds ?? []).filter((id) => keep.has(id)) })),
      { shouldDirty: true },
    );
  };

  const toggle = (id: number) =>
    setParticipants(participantIds.includes(id) ? participantIds.filter((x) => x !== id) : [...participantIds, id]);

  const allSelected = participantIds.length === members.length;

  return (
    <Card>
      <Stack gap="md">
        <div>
          <Group justify="space-between" mb={8}>
            <Text fw={700}>
              Ai tham gia? <Text span c="dimmed" fw={500}>({participantIds.length})</Text>
            </Text>
            <Anchor size="sm" component="button" type="button" onClick={() => setParticipants(allSelected ? [] : members.map((m) => m.id))}>
              {allSelected ? "Bỏ chọn hết" : "Chọn tất cả"}
            </Anchor>
          </Group>
          <Group gap={8}>
            {members.map((m) => (
              <MemberPill
                key={m.id}
                userId={m.id}
                name={m.left ? `${m.displayName} · đã rời phòng` : m.displayName}
                selected={participantIds.includes(m.id)}
                onToggle={() => toggle(m.id)}
              />
            ))}
          </Group>
          {error && (
            <Text size="sm" c="red" mt={6}>
              {error}
            </Text>
          )}
        </div>

        <Field
          type="select"
          name="payerId"
          numeric
          label="Ai đã trả tiền cho quán?"
          description={lockPayer ? "Hoá đơn đã gửi thì không đổi người trả được" : undefined}
          disabled={lockPayer}
          placeholder="Chọn người đã trả"
          // Người đã rời phòng không chọn làm người trả mới được (hoá đơn đã gửi thì vẫn hiện người trả cũ)
          data={members
            .filter((m) => !m.left || m.id === payerId)
            .map((m) => ({ value: String(m.id), label: m.hasBank ? m.displayName : `${m.displayName} · chưa có TK ngân hàng` }))}
        />
        {payer && !payer.hasBank && (
          <Alert color="yellow" radius="md" icon={<IconAlertTriangle size={18} />} p="sm">
            <Text size="sm">
              {payer.displayName} chưa khai báo tài khoản ngân hàng nên chưa tạo được mã QR.{" "}
              <Anchor component={Link} href="/profile" size="sm">
                Khai báo ở mục Tôi
              </Anchor>
            </Text>
          </Alert>
        )}
      </Stack>
    </Card>
  );
}
