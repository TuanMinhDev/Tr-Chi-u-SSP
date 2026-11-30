"use client";

import { Avatar, UnstyledButton } from "@mantine/core";
import { IconCheck } from "@tabler/icons-react";
import { UserAvatar } from "./avatar/UserAvatar";
import classes from "./MemberPill.module.css";

interface Props {
  /** Có id thì hiện avatar nhân vật của người đó */
  userId?: number;
  name: string;
  selected: boolean;
  onToggle: () => void;
  size?: "sm" | "md";
}

/** Nút chọn người (avatar + tên), bấm để bật / tắt — dùng chọn người tham gia, người dùng món */
export function MemberPill({ userId, name, selected, onToggle, size = "md" }: Props) {
  const px = size === "sm" ? 22 : 28;
  return (
    <UnstyledButton
      className={classes.pill}
      data-selected={selected || undefined}
      data-size={size}
      onClick={onToggle}
      aria-pressed={selected}
    >
      {selected ? (
        <Avatar key="on" color="brand" variant="filled" size={px} radius="xl" className="tc-pop">
          <IconCheck size={14} stroke={3} />
        </Avatar>
      ) : (
        <UserAvatar userId={userId} name={name} size={px} />
      )}
      <span className={classes.name}>{name}</span>
    </UnstyledButton>
  );
}
