"use client";

import { Group, Image, Modal, Stack, Text, UnstyledButton } from "@mantine/core";
import { IconPhotoOff } from "@tabler/icons-react";
import { useDisclosure } from "@mantine/hooks";
import { billImageUrl } from "@/client/bills/bills.api";
import { IMAGE_KEEP_DAYS } from "@/lib/constants";

/** Ảnh hoá đơn / ảnh chụp màn hình Grab thu nhỏ — bấm để xem to cả loạt (đối chiếu khi sửa món) */
export function BillImages({
  billId,
  count,
  expiredCount = 0,
  height = 96,
}: {
  billId: number;
  count: number;
  /** Ảnh đã tự xoá sau IMAGE_KEEP_DAYS ngày */
  expiredCount?: number;
  height?: number;
}) {
  const [opened, { open, close }] = useDisclosure(false);
  if (count === 0) {
    if (expiredCount === 0) return null;
    return (
      <Group gap={6} c="dimmed" wrap="nowrap">
        <IconPhotoOff size={16} style={{ flex: "none" }} />
        <Text size="xs">Ảnh hoá đơn đã tự xoá sau {IMAGE_KEEP_DAYS} ngày</Text>
      </Group>
    );
  }
  const indexes = Array.from({ length: count }, (_, i) => i);
  return (
    <>
      <UnstyledButton onClick={open} aria-label="Xem ảnh hoá đơn">
        <Group gap={4} wrap="nowrap">
          {indexes.map((i) => (
            <Image key={i} src={billImageUrl(billId, i)} alt={`Ảnh ${i + 1}`} h={height} w={height * 0.6} radius="md" fit="cover" />
          ))}
        </Group>
      </UnstyledButton>
      <Modal opened={opened} onClose={close} size="lg" title={`Ảnh hoá đơn (${count}) · tự xoá sau ${IMAGE_KEEP_DAYS} ngày`} padding="xs">
        <Stack gap="xs">
          {indexes.map((i) => (
            <Image key={i} src={billImageUrl(billId, i)} alt={`Ảnh ${i + 1}`} radius="md" fit="contain" />
          ))}
        </Stack>
      </Modal>
    </>
  );
}
