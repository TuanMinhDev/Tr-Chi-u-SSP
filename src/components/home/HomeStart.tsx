"use client";

import { Text } from "@mantine/core";
import { IconCamera, IconCards, IconCup, IconQrcode, IconReceipt } from "@tabler/icons-react";
import { useState } from "react";
import { useRoomFeeQuote } from "@/client/rooms/roomFee.api";
import { JoinRoomCard } from "@/components/room/JoinRoomCard";
import { RoomFormSheet } from "@/components/room/RoomFormSheet";
import { Section } from "@/components/Section";
import type { RoomKind } from "@/lib/draw";
import { formatVnd } from "@/lib/money";
import { feeVsTea } from "@/lib/teaFee";
import classes from "./Home.module.css";

const KINDS: { kind: RoomKind; label: string; hint: string; icon: typeof IconReceipt }[] = [
  { kind: "BILL", label: "Chia tiền", hint: "Chụp hoá đơn, chia tiền, quét mã trả nhau", icon: IconReceipt },
  { kind: "DRAW", label: "Bốc thăm", hint: "Soạn bộ bài, mỗi người bốc trên máy mình", icon: IconCards },
];

const FEATS = [
  { label: "Chụp hoá đơn, AI chia tiền", hint: "Đơn Grab, hoá đơn giấy — AI đọc món, ai uống gì, mỗi người bao nhiêu.", icon: IconCamera },
  { label: "Quét mã trả nhau", hint: "Mã QR có sẵn số tiền, người trả quán bấm “Đã nhận” là xong.", icon: IconQrcode },
  { label: "Bốc thăm theo lượt", hint: "Ai cũng thêm lá được, AI viết giúp; tới lượt ai người đó chạm bốc.", icon: IconCards },
];

/** Trang chủ khi chưa ở phòng nào: nhập mã phòng, hoặc tự tạo phòng chia tiền / bốc thăm, hoặc chờ admin thêm */
export function HomeStart() {
  const [creating, setCreating] = useState<RoomKind | null>(null);
  const fee = useRoomFeeQuote().data?.amount ?? 0;

  return (
    <>
      <section className={classes.welcome}>
        <span className={classes.cup}>
          <IconCup size={24} />
        </span>
        <div>
          <div className={classes.welcomeTitle}>Vào một phòng để bắt đầu</div>
          <div className={classes.welcomeText}>Nhóm gửi mã phòng thì nhập vào là vào thẳng, không cần chờ admin.</div>
        </div>
      </section>

      <div className={classes.startGrid}>
        <JoinRoomCard formOnly />
        <Section title="Hoặc tự tạo phòng" action={fee > 0 ? `${formatVnd(fee)} · ${feeVsTea(fee)}` : "Miễn phí"}>
          <div className={classes.kinds}>
            {KINDS.map(({ kind, label, hint, icon: Icon }) => (
              <button key={kind} type="button" className={classes.kind} onClick={() => setCreating(kind)}>
                <Icon size={24} />
                <b>{label}</b>
                <small>{hint}</small>
              </button>
            ))}
          </div>
        </Section>
      </div>

      <Text size="xs" c="dimmed" ta="center">
        Hoặc chờ admin thêm bạn vào phòng — app sẽ báo.
      </Text>

      <div className={classes.feats}>
        {FEATS.map(({ label, hint, icon: Icon }) => (
          <div key={label} className={classes.feat}>
            <Icon size={26} />
            <b>{label}</b>
            <small>{hint}</small>
          </div>
        ))}
      </div>

      <RoomFormSheet opened={creating !== null} onClose={() => setCreating(null)} room={null} member initialKind={creating ?? "BILL"} />
    </>
  );
}
