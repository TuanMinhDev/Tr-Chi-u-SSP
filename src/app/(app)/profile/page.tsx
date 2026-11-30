"use client";

import { Badge, Button, Card, Group, Image, NavLink, Stack, Text } from "@mantine/core";
import {
  IconAlertTriangle,
  IconCalendarMonth,
  IconChartBar,
  IconChevronRight,
  IconHistory,
  IconKey,
  IconLogout,
  IconRobot,
  IconUsers,
  IconUsersGroup,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useGetMe, useLogout } from "@/client/auth/auth.api";
import { historyHref } from "@/components/history/HistoryScreen";
import { PageHeader } from "@/components/layout/PageHeader";
import { BankLogo } from "@/components/BankLogo";
import { MyAvatar } from "@/components/profile/MyAvatar";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { Section } from "@/components/Section";

const ADMIN_LINKS = [
  { href: "/admin/disputes", label: "Mâu thuẫn", description: "Khoản bị báo chưa nhận được tiền", icon: IconAlertTriangle },
  { href: "/admin/members", label: "Thành viên", description: "Khoá tài khoản, đặt lại mật khẩu", icon: IconUsers },
  { href: "/rooms", label: "Phòng", description: "Tạo phòng, thêm người, mã phòng", icon: IconUsersGroup },
  { href: "/admin/ai", label: "Cài đặt AI", description: "Key Gemini, OpenRouter đọc hoá đơn", icon: IconRobot },
];

const MY_LINKS = [
  {
    href: (meId: number) => historyHref({ userId: meId }),
    label: "Lịch sử của tôi",
    description: "Hoá đơn đã chụp, tiền đã trả / đã nhận theo ngày giờ",
    icon: IconHistory,
  },
  { href: () => "/calendar", label: "Lịch uống", description: "Mỗi ngày uống gì, xem theo tháng", icon: IconCalendarMonth },
  { href: () => "/stats", label: "Thống kê", description: "Tiêu bao nhiêu, món & quán hay gọi, xếp hạng", icon: IconChartBar },
];

export default function ProfilePage() {
  const router = useRouter();
  const me = useGetMe().data;
  const logout = useLogout({ onSuccess: () => router.replace("/login") });
  if (!me) return null;

  return (
    <Stack gap="md">
      <PageHeader title="Tôi" />

      <Stack gap="md" className="tc-stagger">
        <Card>
          <Group wrap="nowrap">
            <MyAvatar me={me} />
            <div style={{ minWidth: 0 }}>
              <Text fw={700} size="lg" lineClamp={1}>
                {me.displayName}
              </Text>
              <Group gap={6}>
                <Text size="sm" c="dimmed">
                  {me.fullName} · {me.hasPhone ? me.phone : "chưa có SĐT"}
                </Text>
                {me.role === "ADMIN" && <Badge size="sm">Admin</Badge>}
              </Group>
            </div>
          </Group>
        </Card>

        {me.receiveQrUrl && (
          <Card>
            <Group wrap="nowrap" align="center">
              <Image src={me.receiveQrUrl} alt="Mã QR nhận tiền" w={96} h={96} fit="contain" radius="md" />
              <div>
                <Text fw={700}>Mã QR nhận tiền của bạn</Text>
                <Group gap={6} wrap="nowrap">
                  <BankLogo bin={me.bank?.bin} size={20} />
                  <Text size="sm" c="dimmed">
                    {me.bank?.shortName} · {me.bank?.accountNo}
                  </Text>
                </Group>
                <Text size="xs" c="dimmed" mt={4}>
                  Khi chia hoá đơn, mã QR có sẵn số tiền từng người.
                </Text>
              </div>
            </Group>
          </Card>
        )}

        <Card p={4}>
          {MY_LINKS.map((link) => (
            <NavLink
              key={link.label}
              component={Link}
              href={link.href(me.id)}
              label={link.label}
              description={link.description}
              leftSection={<link.icon size={20} />}
              rightSection={<IconChevronRight size={16} />}
              style={{ borderRadius: 12 }}
            />
          ))}
        </Card>

        <ProfileForm me={me} />

        {me.role === "ADMIN" && (
          <Section title="Quản trị">
            <Card p={4}>
              {ADMIN_LINKS.map((link) => (
                <NavLink
                  key={link.href}
                  component={Link}
                  href={link.href}
                  label={link.label}
                  description={link.description}
                  leftSection={<link.icon size={20} />}
                  rightSection={<IconChevronRight size={16} />}
                  style={{ borderRadius: 12 }}
                />
              ))}
            </Card>
          </Section>
        )}

        <Group grow>
          <Button component={Link} href="/change-password" variant="default" leftSection={<IconKey size={18} />}>
            Đổi mật khẩu
          </Button>
          <Button variant="light" color="red" leftSection={<IconLogout size={18} />} loading={logout.isPending} onClick={() => logout.mutate()}>
            Đăng xuất
          </Button>
        </Group>
      </Stack>
    </Stack>
  );
}
