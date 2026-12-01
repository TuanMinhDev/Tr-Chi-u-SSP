"use client";

import { Button, Center, Container, Loader, Stack, Text } from "@mantine/core";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useGetMe } from "@/client/auth/auth.api";
import classes from "./AppLayout.module.css";
import { BottomNav } from "./BottomNav";
import { BrandMark } from "./BrandMark";
import { LiveSync } from "./LiveSync";
import { Sidebar } from "./Sidebar";

/** Trang sửa hoá đơn có thanh nút dưới riêng → ẩn thanh tab để tập trung */
const FOCUS_PAGES = /^\/bills\/\d+\/edit/;
/** Trang chia cột trên máy tính (Trang chủ 2 cột, Hoá đơn danh sách + chi tiết, Bốc bài + lịch sử, Nhóm) → khung rộng */
const WIDE_PAGES = /^\/(bills|draw|rooms)?$/;

/** Khung các trang sau đăng nhập: menu trái (máy tính) + thanh tab dưới nổi (điện thoại) */
export function AppLayout({ children }: { children: ReactNode }) {
  const me = useGetMe();
  const router = useRouter();
  const pathname = usePathname();
  const mustChangePassword = me.data?.mustChangePassword ?? false;

  useEffect(() => {
    if (mustChangePassword) router.replace("/change-password");
  }, [mustChangePassword, router]);

  if (!me.data || mustChangePassword) {
    return (
      <Center mih="100dvh">
        <Stack align="center" gap="md">
          <BrandMark size={56} withText={false} />
          {me.isError ? (
            <>
              <Text c="dimmed" size="sm">
                {me.error.message}
              </Text>
              <Button variant="light" onClick={() => me.refetch()}>
                Thử lại
              </Button>
            </>
          ) : (
            <Loader size="sm" />
          )}
        </Stack>
      </Center>
    );
  }

  const focus = FOCUS_PAGES.test(pathname);
  return (
    <div className={classes.shell}>
      <LiveSync />
      <Sidebar me={me.data} />
      <main className={classes.main} data-focus={focus || undefined}>
        <Container size={WIDE_PAGES.test(pathname) ? 1120 : 760} px="md">
          <div key={pathname} className="tc-page">
            {children}
          </div>
        </Container>
      </main>
      {!focus && <BottomNav />}
    </div>
  );
}
