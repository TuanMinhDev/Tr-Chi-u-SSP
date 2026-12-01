"use client";

import { Text } from "@mantine/core";
import { IconCards, IconReceipt } from "@tabler/icons-react";
import Link from "next/link";
import type { IMe } from "@/client/auth/auth.type";
import type { IRoom } from "@/client/rooms/rooms.type";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { NotificationBell } from "@/components/layout/NotificationBell";
import classes from "./Home.module.css";

interface Props {
  me: IMe;
  billRoom: IRoom | null;
  drawRoom: IRoom | null;
}

/** Đầu Trang chủ: avatar, lời chào, tên các phòng mình ở (hoặc "Chưa ở phòng nào"), chuông thông báo */
export function HomeHero({ me, billRoom, drawRoom }: Props) {
  return (
    <header className={classes.appbar}>
      <Link href="/profile" aria-label="Mở trang Tôi" style={{ display: "flex", flex: "none" }}>
        <UserAvatar userId={me.id} look={me.avatar} name={me.displayName} size={44} />
      </Link>
      <div className={classes.hello}>
        {/* Biệt danh dùng nguyên vẹn ("Vân Anh" chứ không cắt còn "Anh") */}
        <Text component="h1" fw={800} fz={20} lh={1.25} m={0} lineClamp={1}>
          Chào {me.displayName}
        </Text>
        <div className={classes.rooms}>
          {billRoom && (
            <span className={classes.room}>
              <IconReceipt size={14} /> {billRoom.name}
            </span>
          )}
          {drawRoom && (
            <span className={classes.room}>
              <IconCards size={14} /> {drawRoom.name}
            </span>
          )}
          {!billRoom && !drawRoom && me.role !== "ADMIN" && <span className={classes.room}>Chưa ở phòng nào</span>}
        </div>
      </div>
      <NotificationBell />
    </header>
  );
}
