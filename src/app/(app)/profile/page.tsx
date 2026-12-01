"use client";

import { Badge, Button, Stack, Text } from "@mantine/core";
import {
  IconAlertTriangle,
  IconCalendarMonth,
  IconChartBar,
  IconChevronRight,
  IconKey,
  IconLogout,
  IconRobot,
  IconUserEdit,
  IconUsers,
  IconUsersGroup,
  type Icon,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useGetMe, useLogout } from "@/client/auth/auth.api";
import { useGetRooms } from "@/client/rooms/rooms.api";
import { BankLogo } from "@/components/BankLogo";
import { PageHeader } from "@/components/layout/PageHeader";
import { MyAvatar } from "@/components/profile/MyAvatar";
import classes from "@/components/profile/Profile.module.css";
import { Section } from "@/components/Section";

type MenuLink = { href: string; label: string; icon: Icon };

const ADMIN_LINKS: MenuLink[] = [
  { href: "/admin/disputes", label: "Mâu thuẫn", icon: IconAlertTriangle },
  { href: "/admin/members", label: "Thành viên", icon: IconUsers },
  { href: "/rooms", label: "Phòng", icon: IconUsersGroup },
  { href: "/admin/ai", label: "Cài đặt AI", icon: IconRobot },
];

function Menu({ links }: { links: MenuLink[] }) {
  return (
    <nav className={classes.menu}>
      {links.map(({ href, label, icon: LinkIcon }) => (
        <Link key={href} href={href} className={classes.menuItem}>
          <LinkIcon size={20} />
          <b>{label}</b>
          <IconChevronRight size={16} className={classes.chev} />
        </Link>
      ))}
    </nav>
  );
}

/** Tab Tôi: hồ sơ (chạm avatar để đổi), mã QR nhận tiền có logo ngân hàng, menu tài khoản, quản trị (admin) */
export default function ProfilePage() {
  const router = useRouter();
  const me = useGetMe().data;
  const rooms = useGetRooms().data ?? [];
  const logout = useLogout({ onSuccess: () => router.replace("/login") });
  if (!me) return null;
  // Lịch uống / thống kê chỉ có ý nghĩa khi ở phòng chia tiền (admin xem cả nhóm)
  const billLinks = me.role === "ADMIN" || rooms.some((r) => r.kind === "BILL");
  const account: MenuLink[] = [
    { href: "/profile/edit", label: "Sửa hồ sơ", icon: IconUserEdit },
    ...(billLinks
      ? [
          { href: "/calendar", label: "Lịch uống", icon: IconCalendarMonth },
          { href: "/stats", label: "Thống kê của tôi", icon: IconChartBar },
        ]
      : []),
    { href: "/change-password", label: "Đổi mật khẩu", icon: IconKey },
  ];

  return (
    <Stack gap="md">
      <PageHeader title="Tôi" />

      <Stack gap="md" className="tc-stagger">
        <section className={classes.card}>
          <MyAvatar me={me} />
          <div style={{ minWidth: 0 }}>
            <Text fw={800} fz={20} lineClamp={1}>
              {me.displayName}
              {me.role === "ADMIN" && (
                <Badge size="sm" ml={8} style={{ verticalAlign: 3 }}>
                  Admin
                </Badge>
              )}
            </Text>
            <Text size="sm" c="dimmed" lineClamp={1}>
              {me.fullName}
            </Text>
            <Text size="sm" c="dimmed">
              {me.hasPhone ? me.phone : "Chưa có số điện thoại"}
            </Text>
          </div>
        </section>

        {me.receiveQrUrl && me.bank ? (
          <section className={classes.card}>
            <a href={me.receiveQrUrl} target="_blank" rel="noreferrer" aria-label="Mở mã QR nhận tiền cỡ lớn" style={{ flex: "none" }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh ngoài (VietQR), không qua bộ tối ưu ảnh của Next */}
              <img src={me.receiveQrUrl} alt="Mã QR nhận tiền" className={classes.qr} />
            </a>
            <div style={{ minWidth: 0 }}>
              <Text fw={800}>Mã QR nhận tiền</Text>
              <div className={classes.bank}>
                <BankLogo bin={me.bank.bin} size={20} />
                <b>{me.bank.shortName}</b>
              </div>
              <Text size="sm" c="dimmed" className="tabular-nums">
                STK {me.bank.accountNo}
              </Text>
              <Text size="xs" c="dimmed" mt={4}>
                Khi chia hoá đơn, mã QR có sẵn số tiền từng người.
              </Text>
            </div>
          </section>
        ) : (
          <Link href="/profile/edit" className={`${classes.card} ${classes.noBank}`}>
            <IconKey size={20} />
            <div>
              <Text fw={700}>Chưa có tài khoản nhận tiền</Text>
              <Text size="xs" c="dimmed">
                Thêm ngân hàng + số tài khoản để người khác quét mã trả bạn.
              </Text>
            </div>
          </Link>
        )}

        <Menu links={account} />

        {me.role === "ADMIN" && (
          <Section title="Quản trị">
            <Menu links={ADMIN_LINKS} />
          </Section>
        )}

        <Button variant="light" color="red" size="md" leftSection={<IconLogout size={18} />} loading={logout.isPending} onClick={() => logout.mutate()}>
          Đăng xuất
        </Button>
      </Stack>
    </Stack>
  );
}
