import {
  IconAlertTriangle,
  IconCards,
  IconChartBar,
  IconHome2,
  IconReceipt,
  IconRobot,
  IconUserCircle,
  IconUsers,
  IconUsersGroup,
  type Icon,
} from "@tabler/icons-react";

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

// Máy tính có mục Thống kê riêng → Hoá đơn không sáng ở /stats; mục quản trị riêng → Tôi không sáng ở /admin
const BILLS_DESK: NavItem = { ...BILLS, match: (p) => under(p, "/bills", "/history") };
const STATS: NavItem = { href: "/stats", label: "Thống kê", icon: IconChartBar, match: (p) => under(p, "/stats") };
const ME_DESK: NavItem = { ...ME, match: (p) => under(p, "/profile", "/notifications") };

/** Người đang ở phòng loại nào (admin: theo các phòng đang có) */
export interface NavRooms {
  hasBill: boolean;
  hasDraw: boolean;
  isAdmin: boolean;
}

/**
 * Thanh tab dưới (điện thoại) theo phòng mình ở (người dùng chốt 01/12/2026):
 * - chưa ở phòng nào: Trang chủ · Nhóm · Tôi
 * - chỉ phòng chia tiền (hoặc admin): Trang chủ · Hoá đơn · [chụp] · Nhóm · Tôi
 * - chỉ phòng bốc thăm: Trang chủ · Bốc bài · Nhóm · Tôi
 * - cả hai: Trang chủ · Bốc bài · [chụp] · Nhóm · Tôi (Hoá đơn vào từ thẻ số dư ở Trang chủ)
 * Thông báo là chuông ở đầu trang (NotificationBell), không chiếm tab.
 */
export function mobileNav({ hasBill, hasDraw, isAdmin }: NavRooms): { items: NavItem[]; camera: boolean } {
  if (isAdmin || (hasBill && !hasDraw)) return { items: [HOME, BILLS, GROUP, ME], camera: true };
  if (hasDraw) return { items: [HOME, DRAW, GROUP, ME], camera: hasBill };
  return { items: [HOME, GROUP, ME], camera: false };
}

/** Menu trái (máy tính): đủ chỗ cho cả Hoá đơn, Bốc bài lẫn Thống kê */
export function desktopNav({ hasBill, hasDraw, isAdmin }: NavRooms): { items: NavItem[]; camera: boolean } {
  const bill = isAdmin || hasBill;
  return {
    items: [HOME, ...(bill ? [BILLS_DESK] : []), ...(hasDraw ? [DRAW] : []), GROUP, ...(bill ? [STATS] : []), ME_DESK],
    camera: bill,
  };
}

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: "/admin/disputes", label: "Mâu thuẫn", icon: IconAlertTriangle, match: (p) => under(p, "/admin/disputes") },
  { href: "/admin/members", label: "Thành viên", icon: IconUsers, match: (p) => under(p, "/admin/members") },
  { href: "/admin/ai", label: "Cài đặt AI", icon: IconRobot, match: (p) => under(p, "/admin/ai") },
];
