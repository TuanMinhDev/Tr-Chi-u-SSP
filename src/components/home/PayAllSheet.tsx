"use client";

import { Alert, Button, Divider, FileButton, Group, Image, Stack, Text } from "@mantine/core";
import { IconArrowLeft, IconCash, IconInfoCircle, IconPhotoUp, IconSend } from "@tabler/icons-react";
import { useState } from "react";
import { showSuccess } from "@/client/api";
import { useClaimMany } from "@/client/payments/payments.api";
import type { ClaimMethod, IPayTo, IToPay } from "@/client/payments/payments.type";
import { VietQrCard } from "@/components/bill/detail/VietQrCard";
import { ResponsiveSheet } from "@/components/ResponsiveSheet";
import { formatDate } from "@/lib/date";
import { IMAGE_KEEP_DAYS } from "@/lib/constants";
import { formatVnd } from "@/lib/money";

interface Props {
  opened: boolean;
  onClose: () => void;
  group: IPayTo;
  /** Các khoản trong lần trả gộp này (để liệt kê từng hoá đơn) */
  items: IToPay[];
}

/** Thanh toán một lần cho cả người nhận: một mã QR tổng → báo đã trả cho mọi hoá đơn */
export function PayAllSheet({ opened, onClose, group, items }: Props) {
  return (
    <ResponsiveSheet opened={opened} onClose={onClose} title={`Trả ${group.payer.displayName}`}>
      <PayAll key={opened ? "open" : "closed"} group={group} items={items} onDone={onClose} />
    </ResponsiveSheet>
  );
}

const CONFIRM: Record<ClaimMethod, string> = {
  proof: "Gửi bill chuyển khoản",
  noProof: "Báo đã chuyển khoản",
  cash: "Báo đã trả tiền mặt",
};

function PayAll({ group, items, onDone }: { group: IPayTo; items: IToPay[]; onDone: () => void }) {
  const [method, setMethod] = useState<ClaimMethod | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const claim = useClaimMany({
    onSuccess: () => {
      showSuccess(`Đã báo ${group.payer.displayName} — chờ duyệt (quá 2 ngày tự duyệt)`);
      onDone();
    },
  });
  const payable = items.filter((i) => group.shareIds.includes(i.shareId));
  const name = group.payer.displayName;

  const pick = (file: File | null) => {
    if (preview) URL.revokeObjectURL(preview);
    setImage(file);
    setPreview(file ? URL.createObjectURL(file) : null);
  };

  return (
    <Stack gap="md">
      <div>
        <Text size="sm" c="dimmed">
          Chuyển một lần cho {payable.length} hoá đơn
        </Text>
        <Text fw={800} size="32px" lh={1.2} c="brand.8" className="tabular-nums">
          {formatVnd(group.total)}
        </Text>
      </div>

      <Stack gap={6}>
        {payable.map((item) => (
          <Group key={item.shareId} justify="space-between" wrap="nowrap" gap="sm">
            <div style={{ minWidth: 0 }}>
              <Text size="sm" fw={600} lineClamp={1}>
                {item.billTitle}
              </Text>
              <Text size="xs" c="dimmed">
                {formatDate(item.billDate)}
              </Text>
            </div>
            <Text size="sm" fw={700} className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
              {formatVnd(item.amount)}
            </Text>
          </Group>
        ))}
      </Stack>
      <Divider color="var(--app-border)" />

      {method === null ? (
        <>
          {group.qrUrl && group.bank ? (
            <VietQrCard qrUrl={group.qrUrl} bank={group.bank} amount={group.total} note={group.note} />
          ) : (
            <Alert color="yellow" radius="md">
              {name} chưa khai báo tài khoản ngân hàng — hỏi trực tiếp hoặc trả tiền mặt nhé.
            </Alert>
          )}
          <Stack gap="xs">
            <Button size="md" leftSection={<IconSend size={18} />} onClick={() => setMethod("proof")}>
              Tôi đã chuyển khoản
            </Button>
            <Group grow gap="xs">
              <Button size="md" variant="default" onClick={() => setMethod("noProof")}>
                Quên chụp bill
              </Button>
              <Button size="md" variant="default" onClick={() => setMethod("cash")}>
                Trả tiền mặt
              </Button>
            </Group>
          </Stack>
        </>
      ) : (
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
              Không cần ảnh — {name} kiểm tra app ngân hàng rồi duyệt.
            </Alert>
          )}
          {method === "cash" && (
            <Alert color="teal" radius="md" icon={<IconCash size={18} />}>
              Đưa {formatVnd(group.total)} tiền mặt cho {name} rồi báo ở đây.
            </Alert>
          )}
          <Text size="xs" c="dimmed">
            Báo đã trả đủ {formatVnd(group.total)} cho cả {payable.length} hoá đơn. Trả thiếu / thừa thì mở từng hoá đơn để báo
            đúng số.
          </Text>
          {/* Chuyển khoản: chọn ảnh xong mới hiện nút gửi (nút xám bị khoá trông như lỗi) */}
          {(method !== "proof" || image) && (
            <Button
              size="md"
              leftSection={method === "cash" ? <IconCash size={18} /> : <IconSend size={18} />}
              loading={claim.isPending}
              onClick={() => claim.mutate({ shareIds: group.shareIds, method, image })}
            >
              {CONFIRM[method]}
            </Button>
          )}
          <Button variant="subtle" color="gray" leftSection={<IconArrowLeft size={16} />} onClick={() => setMethod(null)}>
            Quay lại mã QR
          </Button>
        </Stack>
      )}
    </Stack>
  );
}
