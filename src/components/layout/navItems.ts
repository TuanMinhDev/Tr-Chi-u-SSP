import { IconBell, IconCalendarMonth, IconChartBar, IconHistory, IconHome2, IconUserCircle, IconUsersGroup, type Icon } from "@tabler/icons-react";

export interface NavItem {
  href: string;
  label: string;
  icon: Icon;
  /** Đang ở trang này (hoặc trang con) */
  match: (pathname: string) => boolean;
  badge?: "unread";
  /** Chỉ hiện ở menu trên (máy tính) — thanh tab dưới chỉ đủ chỗ 4 tab + nút chụp */
  desktopOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Trang chủ", icon: IconHome2, match: (p) => p === "/" },
  { href: "/rooms", label: "Phòng", icon: IconUsersGroup, match: (p) => p.startsWith("/rooms") },
  { href: "/history", label: "Lịch sử", icon: IconHistory, match: (p) => p.startsWith("/history"), desktopOnly: true },
  { href: "/calendar", label: "Lịch", icon: IconCalendarMonth, match: (p) => p.startsWith("/calendar"), desktopOnly: true },
  { href: "/stats", label: "Thống kê", icon: IconChartBar, match: (p) => p.startsWith("/stats"), desktopOnly: true },
  { href: "/notifications", label: "Thông báo", icon: IconBell, match: (p) => p.startsWith("/notifications"), badge: "unread" },
  { href: "/profile", label: "Tôi", icon: IconUserCircle, match: (p) => p.startsWith("/profile") || p.startsWith("/admin") },
];

export const ADMIN_NAV_ITEMS = [
  { href: "/admin/disputes", label: "Mâu thuẫn" },
  { href: "/admin/members", label: "Thành viên" },
  { href: "/admin/ai", label: "Cài đặt AI" },
];
