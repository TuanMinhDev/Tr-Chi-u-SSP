"use client";

import { Avatar } from "@mantine/core";
import { useGetPeople } from "@/client/people/people.api";
import type { AvatarLook } from "@/lib/avatar/look";
import { AvatarFace } from "./AvatarFace";

interface Props {
  /** Người trong app → vẽ avatar nhân vật của họ */
  userId?: number | null;
  /** Có sẵn avatar (vd mục Tôi, xem trước lúc đăng ký) thì truyền thẳng */
  look?: AvatarLook | null;
  name: string;
  size?: number;
  className?: string;
}

/** Avatar nhân vật của một người; người ngoài app (tên trên đơn Grab) thì hiện chữ cái đầu */
export function UserAvatar({ userId, look, name, size = 40, className }: Props) {
  const people = useGetPeople(!look && typeof userId === "number");
  const resolved = look ?? (typeof userId === "number" ? people.data?.get(userId)?.avatar : undefined);
  if (resolved) return <AvatarFace look={resolved} size={size} label={name} className={className} />;
  return <Avatar name={name} color="initials" size={size} radius="xl" className={className} />;
}
