"use client";

import { Box, Group, Image, Modal, Overlay, Stack, Text, UnstyledButton } from "@mantine/core";
import { IconPhotoOff } from "@tabler/icons-react";
import { useDisclosure } from "@mantine/hooks";
import { billImageUrl } from "@/client/bills/bills.api";
import { IMAGE_KEEP_DAYS } from "@/lib/constants";

const MAX_THUMBS = 4;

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
  // Hoá đơn tới 6 ảnh: hàng thu nhỏ chỉ hiện 4 (vừa màn điện thoại), ảnh cuối phủ "+N"; bấm vào xem đủ
  const thumbs = indexes.slice(0, MAX_THUMBS);
  const more = count - thumbs.length;
  return (
    <>
      <UnstyledButton onClick={open} aria-label="Xem ảnh hoá đơn">
        <Group gap={4} wrap="nowrap">
          {thumbs.map((i) => (
            <Box key={i} pos="relative">
              <Image src={billImageUrl(billId, i)} alt={`Ảnh ${i + 1}`} h={height} w={height * 0.6} radius="md" fit="cover" />
              {more > 0 && i === thumbs.length - 1 && (
                <Overlay color="#000" backgroundOpacity={0.5} radius="md" center>
                  <Text c="white" fw={700}>
                    +{more}
                  </Text>
                </Overlay>
              )}
            </Box>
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
