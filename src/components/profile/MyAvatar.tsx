"use client";

import { ActionIcon, Tooltip } from "@mantine/core";
import { IconRefresh } from "@tabler/icons-react";
import { useUpdateAvatar } from "@/client/auth/auth.api";
import type { IMe } from "@/client/auth/auth.type";
import { AvatarFace } from "@/components/avatar/AvatarFace";
import { genderOfLook, randomLook } from "@/lib/avatar/look";

/** Avatar của tôi + nút tròn "Đổi avatar khác" (chọn ngẫu nhiên, giữ giới tính) — bấm là lưu luôn */
export function MyAvatar({ me }: { me: IMe }) {
  const update = useUpdateAvatar();
  const gender = me.gender ?? genderOfLook(me.avatar);
  return (
    <div style={{ position: "relative", flex: "none" }}>
      <AvatarFace key={JSON.stringify(me.avatar)} look={me.avatar} size={64} label={`Avatar của ${me.displayName}`} className="tc-pop" />
      <Tooltip label="Đổi avatar khác">
        <ActionIcon
          variant="filled"
          radius="xl"
          size={28}
          aria-label="Đổi avatar khác"
          loading={update.isPending}
          onClick={() => update.mutate({ gender, avatar: randomLook(gender) })}
          style={{ position: "absolute", right: -4, bottom: -4, border: "2px solid #fff" }}
        >
          <IconRefresh size={15} />
        </ActionIcon>
      </Tooltip>
    </div>
  );
}
