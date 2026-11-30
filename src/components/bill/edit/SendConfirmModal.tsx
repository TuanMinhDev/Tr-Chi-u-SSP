"use client";

import { Button, Group, Modal, Stack, Text } from "@mantine/core";
import { IconSend } from "@tabler/icons-react";
import { formatVnd } from "@/lib/money";
import { useSplitPreview } from "./useSplitPreview";

interface Props {
  opened: boolean;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/** Hỏi lại trước khi chốt: gửi rồi không sửa được nữa */
export function SendConfirmModal({ opened, loading, onClose, onConfirm }: Props) {
  const { result, payerId } = useSplitPreview();
  const debtors = result?.shares.filter((s) => s.userId !== payerId && s.amount > 0).length ?? 0;

  return (
    <Modal opened={opened} onClose={onClose} title="Chốt & gửi hoá đơn?" size="sm">
      <Stack gap="md">
        <Text size="sm">
          {debtors > 0 ? (
            <>
              Gửi thông báo + mã QR cho <b>{debtors} người</b> chuyển tổng <b>{formatVnd(result?.toCollect ?? 0)}</b>.
            </>
          ) : (
            "Không ai cần chuyển tiền — hoá đơn sẽ được đánh dấu đã xong."
          )}{" "}
          Sau khi gửi sẽ không sửa được nữa.
        </Text>
        <Group grow>
          <Button variant="default" onClick={onClose}>
            Xem lại
          </Button>
          <Button leftSection={<IconSend size={18} />} loading={loading} onClick={onConfirm}>
            Gửi ngay
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
