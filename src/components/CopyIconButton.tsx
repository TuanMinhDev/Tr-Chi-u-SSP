"use client";

import { ActionIcon, Tooltip } from "@mantine/core";
import { IconCheck, IconCopy } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { copyText } from "@/lib/copyText";

/** Nút chép nhỏ, hiện dấu tích 1,5 giây sau khi chép (chạy cả khi mở qua http trong mạng LAN) */
export function CopyIconButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <Tooltip label={copied ? "Đã chép" : "Chép"} withArrow>
      <ActionIcon
        variant="subtle"
        color={copied ? "teal" : "gray"}
        size="sm"
        aria-label={`Chép ${label}`}
        onClick={() => {
          copyText(value);
          setCopied(true);
        }}
      >
        {copied ? <IconCheck size={14} className="tc-pop" /> : <IconCopy size={14} />}
      </ActionIcon>
    </Tooltip>
  );
}
