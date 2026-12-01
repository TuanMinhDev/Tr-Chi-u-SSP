"use client";

import { Button } from "@mantine/core";
import { IconCamera, IconCards, IconPlus, IconReceipt } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { IMe } from "@/client/auth/auth.type";
import { useGetRooms } from "@/client/rooms/rooms.api";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { BrandMark } from "./BrandMark";
import { ADMIN_NAV_ITEMS, desktopNav, type NavItem } from "./navItems";
import classes from "./Sidebar.module.css";
import { useNavRooms } from "./useNavRooms";

/** Admin thấy mọi phòng — chỉ liệt kê vài phòng đầu, còn lại xem ở tab Nhóm */
const ROOMS_SHOWN = 5;

function NavLinkItem({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = item.match(pathname);
  const Icon = item.icon;
  return (
    <Link href={item.href} className={classes.item} data-active={active || undefined} aria-current={active ? "page" : undefined}>
      <Icon size={20} stroke={active ? 2.1 : 1.7} />
      {item.label}
    </Link>
  );
}

/**
 * Menu trái cho máy tính / máy tính bảng (điện thoại dùng BottomNav): logo, nút chụp hoá đơn (khi ở phòng chia tiền),
 * các mục theo phòng mình ở, mục quản trị (admin), "Phòng của bạn", người đang đăng nhập.
 */
export function Sidebar({ me }: { me: IMe }) {
  const pathname = usePathname();
  const nav = useNavRooms();
  const rooms = useGetRooms().data;
  const { items, camera } = desktopNav(nav);

  return (
    <aside className={classes.side} aria-label="Menu">
      <Link href="/" className={classes.logo} aria-label="Trà Chiều SSP — Trang chủ">
        <BrandMark size={36} />
      </Link>

      {camera && (
        <Button component={Link} href="/bills/new" size="md" fullWidth leftSection={<IconCamera size={18} />}>
          Chụp hoá đơn
        </Button>
      )}

      <nav className={classes.nav} aria-label="Điều hướng chính">
        {items.map((item) => (
          <NavLinkItem key={item.href} item={item} pathname={pathname} />
        ))}
      </nav>

      {nav.isAdmin && (
        <nav className={classes.nav} aria-label="Quản trị">
          <span className={classes.label}>QUẢN TRỊ</span>
          {ADMIN_NAV_ITEMS.map((item) => (
            <NavLinkItem key={item.href} item={item} pathname={pathname} />
          ))}
        </nav>
      )}

      {rooms && (
        <div className={classes.rooms}>
          <span className={classes.label}>{nav.isAdmin ? "CÁC PHÒNG" : "PHÒNG CỦA BẠN"}</span>
          {rooms.length === 0 ? (
            <Link href="/" className={`${classes.room} ${classes.empty}`}>
              <IconPlus size={16} /> Vào / tạo phòng
            </Link>
          ) : (
            rooms.slice(0, ROOMS_SHOWN).map((r) => (
              <Link key={r.id} href={`/rooms?room=${r.id}`} className={classes.room}>
                {r.kind === "DRAW" ? <IconCards size={16} /> : <IconReceipt size={16} />}
                <span className={classes.roomName}>{r.name}</span>
              </Link>
            ))
          )}
          {rooms.length > ROOMS_SHOWN && (
            <Link href="/rooms" className={classes.more}>
              Xem cả {rooms.length} phòng
            </Link>
          )}
        </div>
      )}

      <Link href="/profile" className={classes.who}>
        <UserAvatar userId={me.id} look={me.avatar} name={me.displayName} size={36} />
        <span className={classes.whoText}>
          <b>{me.displayName}</b>
          <small>{me.fullName}</small>
        </span>
      </Link>
    </aside>
  );
}
