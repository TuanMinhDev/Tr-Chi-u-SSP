import { IconCards, IconHome2, IconReceipt, IconUserCircle, IconUsersGroup, type Icon } from "@tabler/icons-react";

export interface NavItem {
  href: string;
  label: string;
  icon: Icon;
  /** Đang ở trang này (hoặc trang con) */
  match: (pathname: string) => boolean;
}

const under = (pathname: string, ...roots: string[]) => roots.some((r) => pathname === r || pathname.startsWith(`${r}/`));

const HOME: NavItem = { href: "/", label: "Trang chủ", icon: IconHome2, match: (p) => p === "/" };
const BILLS: NavItem = { href: "/bills", label: "Hoá đơn", icon: IconReceipt, match: (p) => under(p, "/bills", "/history", "/stats") };
const DRAW: NavItem = { href: "/draw", label: "Bốc bài", icon: IconCards, match: (p) => under(p, "/draw") };
const GROUP: NavItem = { href: "/rooms", label: "Nhóm", icon: IconUsersGroup, match: (p) => under(p, "/rooms", "/wheel", "/calendar") };
const ME: NavItem = { href: "/profile", label: "Tôi", icon: IconUserCircle, match: (p) => under(p, "/profile", "/admin", "/notifications") };

/** Người đang ở phòng loại nào (admin: theo các phòng đang có) */
export interface NavRooms {
  hasBill: boolean;
  hasDraw: boolean;
  isAdmin: boolean;
}

/**
 * Thanh tab dưới (điện thoại) theo phòng mình ở:
 * - chỉ phòng chia tiền (hoặc chưa ở phòng nào, hoặc admin): Trang chủ · Hoá đơn · [chụp] · Nhóm · Tôi
 * - chỉ phòng bốc thăm: Trang chủ · Bốc bài · Nhóm · Tôi
 * - cả hai: Trang chủ · Bốc bài · [chụp] · Nhóm · Tôi (Hoá đơn vào từ Trang chủ)
 * Thông báo là chuông ở đầu trang (NotificationBell), không chiếm tab.
 */
export function mobileNav({ hasBill, hasDraw, isAdmin }: NavRooms): { items: NavItem[]; camera: boolean } {
  if (isAdmin || !hasDraw) return { items: [HOME, BILLS, GROUP, ME], camera: true };
  return { items: [HOME, DRAW, GROUP, ME], camera: hasBill };
}

/** Menu trên (máy tính) đủ chỗ cho cả Hoá đơn lẫn Bốc bài */
export function desktopNav({ hasBill, hasDraw, isAdmin }: NavRooms): NavItem[] {
  return [HOME, ...(isAdmin || hasBill || !hasDraw ? [BILLS] : []), ...(hasDraw ? [DRAW] : []), GROUP, ME];
}

export const ADMIN_NAV_ITEMS = [
  { href: "/admin/disputes", label: "Mâu thuẫn" },
  { href: "/admin/members", label: "Thành viên" },
  { href: "/admin/ai", label: "Cài đặt AI" },
];
