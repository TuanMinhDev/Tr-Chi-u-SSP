"use client";

import { Button, Container, Group } from "@mantine/core";
import { IconDeviceFloppy, IconSend } from "@tabler/icons-react";
import classes from "./BillEditForm.module.css";

interface Props {
  revise: boolean;
  saving: boolean;
  onSaveDraft: () => void;
  onConfirm: () => void;
}

/** Thanh nút cố định dưới cùng: nháp → "Lưu nháp" + "Chốt & gửi"; admin sửa → "Lưu thay đổi" */
export function EditActionBar({ revise, saving, onSaveDraft, onConfirm }: Props) {
  return (
    <div className={classes.actionBar}>
      <Container size={720} px="md">
        {revise ? (
          <Button size="md" fullWidth leftSection={<IconDeviceFloppy size={18} />} onClick={onConfirm}>
            Lưu thay đổi
          </Button>
        ) : (
          <Group gap="sm" wrap="nowrap">
            <Button variant="default" size="md" leftSection={<IconDeviceFloppy size={18} />} loading={saving} onClick={onSaveDraft}>
              Lưu nháp
            </Button>
            <Button size="md" style={{ flex: 1 }} leftSection={<IconSend size={18} />} onClick={onConfirm}>
              Chốt & gửi
            </Button>
          </Group>
        )}
      </Container>
    </div>
  );
}
