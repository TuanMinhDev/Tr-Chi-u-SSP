"use client";

import { Image, Modal, UnstyledButton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { shareEventImageUrl } from "@/client/bills/bills.api";

/** Ảnh bill chuyển khoản / ảnh admin đính kèm — bấm để xem to */
export function ProofImage({ eventId, size = 56 }: { eventId: number; size?: number }) {
  const [opened, { open, close }] = useDisclosure(false);
  const src = shareEventImageUrl(eventId);
  return (
    <>
      <UnstyledButton onClick={open} aria-label="Xem ảnh">
        <Image src={src} alt="Ảnh đính kèm" w={size} h={size} radius="sm" fit="cover" />
      </UnstyledButton>
      <Modal opened={opened} onClose={close} title="Ảnh đính kèm" size="lg" padding="xs">
        <Image src={src} alt="Ảnh đính kèm" radius="md" fit="contain" mah="80dvh" />
      </Modal>
    </>
  );
}
