"use client";

import { Box, Text } from "@mantine/core";
import { IconCards, IconReceipt } from "@tabler/icons-react";
import Link from "next/link";
import type { IMe } from "@/client/auth/auth.type";
import type { IRoom } from "@/client/rooms/rooms.type";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { NotificationBell } from "@/components/layout/NotificationBell";
import classes from "./HomeHero.module.css";

interface Props {
  me: IMe;
  billRoom: IRoom | null;
  drawRoom: IRoom | null;
}

/** Đầu Trang chủ: lời chào, tên các phòng mình ở, chuông thông báo (không còn ảnh bàn trà — người dùng bỏ) */
export function HomeHero({ me, billRoom, drawRoom }: Props) {

  return (
    <header className={classes.hero}>
      <div className={classes.top}>
        <Link href="/profile" aria-label="Mở trang Tôi" style={{ display: "flex", flex: "none" }}>
          <UserAvatar userId={me.id} look={me.avatar} name={me.displayName} size={46} />
        </Link>
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Biệt danh dùng nguyên vẹn ("Vân Anh" chứ không cắt còn "Anh") */}
          <Text component="h1" fw={800} fz={21} lh={1.25} m={0} lineClamp={1}>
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
          </div>
        </div>
        <Box hiddenFrom="sm">
          <NotificationBell />
        </Box>
      </div>
    </header>
  );
}
