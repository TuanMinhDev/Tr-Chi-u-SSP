"use client";

import { IMAGE_KEEP_DAYS } from "@/lib/constants";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, FileButton, Group, Image, Stack, Text } from "@mantine/core";
import { IconCash, IconInfoCircle, IconPhotoUp, IconSend } from "@tabler/icons-react";
import { useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { showSuccess } from "@/client/api";
import { useClaimShare } from "@/client/payments/payments.api";
import type { ClaimMethod } from "@/client/payments/payments.type";
import { Field } from "@/components/form/Field";
import { ResponsiveSheet } from "@/components/ResponsiveSheet";
import { formatVnd } from "@/lib/money";

const schema = z.object({ amount: z.number().int().min(1, "Số tiền phải lớn hơn 0") });

const TITLE: Record<ClaimMethod, string> = {
  proof: "Gửi bill chuyển khoản",
  noProof: "Tôi quên chụp bill",
  cash: "Trả tiền mặt",
};

interface Props {
  opened: boolean;
  onClose: () => void;
  shareId: number;
  /** Số còn nợ — điền sẵn */
  outstanding: number;
  payerName: string;
  method: ClaimMethod;
}

/** Báo đã trả: chuyển khoản (gửi ảnh bill / quên chụp) hoặc tiền mặt → người nhận duyệt (quá 2 ngày tự duyệt) */
export function ClaimSheet({ opened, onClose, ...rest }: Props) {
  return (
    <ResponsiveSheet opened={opened} onClose={onClose} title={TITLE[rest.method]}>
      <ClaimForm key={opened ? rest.method : "closed"} {...rest} onDone={onClose} />
    </ResponsiveSheet>
  );
}

function ClaimForm({ shareId, outstanding, payerName, method, onDone }: Omit<Props, "opened" | "onClose"> & { onDone: () => void }) {
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const methods = useForm({ resolver: zodResolver(schema), defaultValues: { amount: outstanding } });
  const claim = useClaimShare({
    onSuccess: () => {
      showSuccess(`Đã báo ${payerName} — chờ duyệt (quá 2 ngày tự duyệt)`);
      onDone();
    },
  });

  const pick = (file: File | null) => {
    if (preview) URL.revokeObjectURL(preview);
    setImage(file);
    setPreview(file ? URL.createObjectURL(file) : null);
  };

  const cash = method === "cash";
  const amount = useWatch({ control: methods.control, name: "amount" }) ?? 0;
  const over = amount - outstanding;
  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(({ amount }) => claim.mutate({ id: shareId, amount, method, image }))}>
        <Stack gap="md">
          {method === "proof" && (
            <FileButton onChange={pick} accept="image/*">
              {(props) =>
                preview ? (
                  <Group {...props} gap="sm" style={{ cursor: "pointer" }}>
                    <Image src={preview} alt="Bill chuyển khoản" h={120} w={80} radius="md" fit="cover" />
                    <Text size="sm" c="brand.8" fw={600}>
                      Đổi ảnh khác
                    </Text>
                  </Group>
                ) : (
                  <Stack gap={6}>
                    <Button {...props} size="lg" leftSection={<IconPhotoUp size={20} />}>
                      Chọn ảnh bill chuyển khoản
                    </Button>
                    <Text size="xs" c="dimmed" ta="center">
                      Chụp màn hình “chuyển khoản thành công” trong app ngân hàng rồi chọn ảnh đó · ảnh tự xoá sau {IMAGE_KEEP_DAYS} ngày
                    </Text>
                  </Stack>
                )
              }
            </FileButton>
          )}
          {method === "noProof" && (
            <Alert color="yellow" radius="md" icon={<IconInfoCircle size={18} />}>
              Không cần ảnh — {payerName} kiểm tra app ngân hàng rồi duyệt.
            </Alert>
          )}
          {cash && (
            <Alert color="teal" radius="md" icon={<IconCash size={18} />}>
              Đưa tiền mặt cho {payerName} rồi báo ở đây. {payerName} bấm “Đã nhận” là xong.
            </Alert>
          )}
          <Field
            type="money"
            name="amount"
            label={cash ? "Số tiền mặt đã đưa" : "Số tiền đã chuyển"}
            description="Trả thiếu thì còn nợ phần thiếu, trả thừa thì được hoàn lại"
          />
          {over > 0 && (
            <Alert color="orange" radius="md" icon={<IconInfoCircle size={18} />} p="sm">
              <Text size="sm">
                Bạn đang báo <b>nhiều hơn</b> số còn nợ ({formatVnd(outstanding)}) <b>{formatVnd(over)}</b>. Kiểm tra lại số tiền nhé —
                báo thừa thì {payerName} phải tự duyệt (app không tự duyệt sau 2 ngày), duyệt xong {payerName} hoàn lại phần thừa.
              </Text>
            </Alert>
          )}
          {/* Chuyển khoản: chọn ảnh xong mới hiện nút gửi (nút xám bị khoá trông như lỗi) */}
          {(method !== "proof" || image) && (
            <Button type="submit" leftSection={cash ? <IconCash size={18} /> : <IconSend size={18} />} loading={claim.isPending}>
              {cash ? "Báo đã trả tiền mặt" : `Gửi cho ${payerName} duyệt`}
            </Button>
          )}
        </Stack>
      </form>
    </FormProvider>
  );
}
