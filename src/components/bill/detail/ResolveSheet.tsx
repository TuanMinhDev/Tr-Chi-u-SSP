"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, FileButton, Group, Image, Stack, Text } from "@mantine/core";
import { IconGavel, IconPhotoUp } from "@tabler/icons-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { showSuccess } from "@/client/api";
import type { IBillShare } from "@/client/bills/bills.type";
import { useResolveShare } from "@/client/payments/payments.api";
import { Field } from "@/components/form/Field";
import { ResponsiveSheet } from "@/components/ResponsiveSheet";
import { formatVnd } from "@/lib/money";

const schema = z.object({
  paidAmount: z.number().int().min(0),
  reason: z.string().trim().min(3, "Ghi lý do").max(500),
});

/**
 * Admin xử lý một khoản (mâu thuẫn, chuyển nhầm, tự duyệt sai…): nhập TỔNG số tiền
 * người trả quán đã thực nhận + lý do + ảnh (tuỳ chọn) → hệ thống tính lại nợ.
 */
export function ResolveSheet({ share, onClose }: { share: IBillShare | null; onClose: () => void }) {
  return (
    <ResponsiveSheet opened={share !== null} onClose={onClose} title="Admin xử lý khoản">
      {share && <ResolveForm key={share.id} share={share} onDone={onClose} />}
    </ResponsiveSheet>
  );
}

function ResolveForm({ share, onDone }: { share: IBillShare; onDone: () => void }) {
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const pick = (file: File | null) => {
    if (preview) URL.revokeObjectURL(preview);
    setImage(file);
    setPreview(file ? URL.createObjectURL(file) : null);
  };
  const suggested = share.paidAmount + (share.claimAmount ?? 0);
  const methods = useForm({ resolver: zodResolver(schema), defaultValues: { paidAmount: suggested, reason: "" } });
  const resolve = useResolveShare({
    onSuccess: () => {
      showSuccess("Đã xử lý — hai bên được báo");
      onDone();
    },
  });

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit((v) => resolve.mutate({ id: share.id, ...v, image }))}>
        <Stack gap="md">
          <Text size="sm">
            <b>{share.displayName}</b> phải trả {formatVnd(share.amount)}, đã xác nhận {formatVnd(share.paidAmount)}
            {share.claimAmount ? `, đang báo chuyển ${formatVnd(share.claimAmount)}` : ""}.
          </Text>
          <Group gap="xs">
            <Button size="compact-sm" variant="default" onClick={() => methods.setValue("paidAmount", share.amount)}>
              Đã trả đủ
            </Button>
            <Button size="compact-sm" variant="default" onClick={() => methods.setValue("paidAmount", share.paidAmount)}>
              Chưa nhận thêm
            </Button>
          </Group>
          <Field type="money" name="paidAmount" label="Tổng số tiền đã thực nhận từ người này" description="Hệ thống tự tính còn nợ / xong / cần hoàn" />
          <Field type="textarea" name="reason" label="Lý do" placeholder="VD: Đã đối chiếu sao kê, Lan chuyển 50.000đ chứ không phải 57.000đ" />
          <FileButton onChange={pick} accept="image/*">
            {(props) =>
              preview ? (
                <Group {...props} gap="sm" style={{ cursor: "pointer" }}>
                  <Image src={preview} alt="Ảnh đính kèm" h={80} w={60} radius="sm" fit="cover" />
                  <Text size="sm" c="brand.8">
                    Đổi ảnh
                  </Text>
                </Group>
              ) : (
                <Button {...props} variant="default" leftSection={<IconPhotoUp size={18} />}>
                  Thêm ảnh (tuỳ chọn)
                </Button>
              )
            }
          </FileButton>
          <Button type="submit" leftSection={<IconGavel size={18} />} loading={resolve.isPending}>
            Lưu quyết định
          </Button>
        </Stack>
      </form>
    </FormProvider>
  );
}
