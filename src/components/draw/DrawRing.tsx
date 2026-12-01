"use client";

import { Group, Tooltip } from "@mantine/core";
import type { AvatarLook } from "@/lib/avatar/look";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import classes from "./Draw.module.css";

/** Hàng avatar theo thứ tự lượt; người đang tới lượt to hơn, có vòng viền và nhịp sáng */
type Person = { id: number; displayName: string; avatar: AvatarLook | null };

export function DrawRing({ order, turnUserId, meId }: { order: Person[]; turnUserId: number | null; meId: number }) {
  return (
    <Group justify="center" gap={8} wrap="wrap" aria-label="Thứ tự lượt">
      {order.map((p) => {
        const on = p.id === turnUserId;
        const name = p.id === meId ? `${p.displayName} (bạn)` : p.displayName;
        return (
          <Tooltip key={p.id} label={on ? `${name} · đang tới lượt` : name} withArrow events={{ hover: true, focus: true, touch: true }}>
            <span className={on ? classes.turn : undefined} style={{ display: "inline-flex", transition: "transform .3s" }} aria-label={on ? `${name}, đang tới lượt` : name}>
              <UserAvatar userId={p.id} look={p.avatar} name={p.displayName} size={on ? 42 : 34} />
            </span>
          </Tooltip>
        );
      })}
    </Group>
  );
}
