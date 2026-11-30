"use client";

import { Button, FileButton, Group, Stack, Text, ThemeIcon, UnstyledButton } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCamera, IconPencil, IconPhotoScan } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useCreateManualBill } from "@/client/bills/bills.api";
import { MAX_BILL_IMAGES as MAX_IMAGES } from "@/lib/constants";
import classes from "./BillCamera.module.css";
import { rememberRoom } from "./lastRoom";

/** Chọn 1–MAX_IMAGES (6) ảnh chụp màn hình đơn Grab (cách hay dùng nhất), chụp hoá đơn giấy, hoặc nhập tay */
export function BillCamera({ roomId, onImages }: { roomId: number; onImages: (images: File[]) => void }) {
  const router = useRouter();
  const manual = useCreateManualBill({ onSuccess: ({ id }) => router.push(`/bills/${id}/edit`) });

  const pick = (files: File[]) => {
    if (files.length === 0) return;
    if (files.length > MAX_IMAGES) notifications.show({ color: "yellow", message: `Chỉ lấy ${MAX_IMAGES} ảnh đầu tiên` });
    rememberRoom(roomId);
    onImages(files.slice(0, MAX_IMAGES));
  };

  return (
    <Stack gap="sm">
      <FileButton onChange={pick} accept="image/*" multiple>
        {(props) => (
          <UnstyledButton {...props} className={classes.capture}>
            <ThemeIcon size={72} radius="xl" className={classes.icon}>
              <IconPhotoScan size={38} />
            </ThemeIcon>
            <Text fw={700} size="lg" mt="md">
              Chọn ảnh đơn Grab
            </Text>
            <Text size="sm" c="dimmed" ta="center" maw={320}>
              Đơn thường hoặc đơn hàng nhóm (đơn dài chọn tối đa {MAX_IMAGES} ảnh). AI đọc ai · món gì · bao nhiêu tiền.
            </Text>
          </UnstyledButton>
        )}
      </FileButton>

      <Group grow gap="sm">
        <FileButton onChange={(file) => pick(file ? [file] : [])} accept="image/*" capture="environment">
          {(props) => (
            <Button {...props} variant="default" size="md" leftSection={<IconCamera size={18} />}>
              Hoá đơn giấy
            </Button>
          )}
        </FileButton>
        <Button
          variant="default"
          size="md"
          leftSection={<IconPencil size={18} />}
          loading={manual.isPending}
          onClick={() => {
            rememberRoom(roomId);
            manual.mutate(roomId);
          }}
        >
          Nhập tay
        </Button>
      </Group>
    </Stack>
  );
}
