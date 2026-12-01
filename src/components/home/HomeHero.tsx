"use client";

import { Box, Text } from "@mantine/core";
import { IconCards, IconReceipt } from "@tabler/icons-react";
import Link from "next/link";
import type { IMe } from "@/client/auth/auth.type";
import type { IRoom } from "@/client/rooms/rooms.type";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { roomSeats } from "@/components/room/roomSeats";
import { TeaTableScene } from "@/components/room/TeaTableScene";
import classes from "./HomeHero.module.css";

interface Props {
  me: IMe;
  billRoom: IRoom | null;
  drawRoom: IRoom | null;
  /** Người đang tới lượt ở phòng bốc thăm — lá ngửa trước mặt người đó */
  turnUserId: number | null;
}

/**
 * Đầu Trang chủ: lời chào, tên các phòng mình ở, và ảnh nền bàn trà thể hiện phòng:
 * phòng chia tiền → ly món hay gọi · phòng bốc thăm → mỗi người một lá bài · ở cả hai → ly trà + xấp bài giữa bàn.
 */
export function HomeHero({ me, billRoom, drawRoom, turnUserId }: Props) {
  const sceneRoom = billRoom ?? drawRoom;
  // Ảnh nền hiện đủ mọi người: đông hơn 5 người thì 2–3 hàng (bàn), chỉ quá 15 người mới có ô "+N"
  const { seats, extra } = sceneRoom ? roomSeats(sceneRoom, me.id) : { seats: [], extra: 0 };
  const cards = billRoom && drawRoom ? "fan" : drawRoom ? "each" : undefined;
  const names = [billRoom, drawRoom].filter(Boolean).map((r) => r!.name).join(" và ");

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
      {seats.length > 0 && (
        <TeaTableScene
          seats={seats}
          extra={extra}
          selectedId={null}
          interactive={false}
          cards={cards}
          turnUserId={turnUserId}
          label={`Bàn trà của ${names}`}
        />
      )}
    </header>
  );
}
