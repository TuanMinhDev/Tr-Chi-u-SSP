"use client";

import { Drawer, Modal } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import type { ReactNode } from "react";

interface Props {
  opened: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
}

/** Điện thoại: bảng trượt từ dưới lên (dễ bấm bằng một tay). Máy tính: hộp thoại giữa màn hình. */
export function ResponsiveSheet({ opened, onClose, title, children }: Props) {
  const desktop = useMediaQuery("(min-width: 48em)");
  if (desktop) {
    return (
      <Modal opened={opened} onClose={onClose} title={title} size="md">
        {children}
      </Modal>
    );
  }
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      title={title}
      position="bottom"
      size="auto"
      styles={{
        content: { borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: "92dvh" },
        body: { paddingBottom: "calc(var(--safe-bottom) + 16px)" },
      }}
    >
      {children}
    </Drawer>
  );
}
