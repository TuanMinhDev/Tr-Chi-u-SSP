import { Center, Paper, Stack, Text, Title } from "@mantine/core";
import type { ReactNode } from "react";
import { BrandMark } from "../layout/BrandMark";
import classes from "./AuthCard.module.css";

/** Khung trang đăng nhập / đổi mật khẩu: logo (hoặc hình minh hoạ) + thẻ trắng giữa nền ấm */
export function AuthCard({
  title,
  subtitle,
  illustration,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  /** Hình minh hoạ thay cho logo ở đầu trang (màn đăng nhập) */
  illustration?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Center className={classes.page}>
      <Stack w="100%" maw={400} gap="lg">
        <Stack align="center" gap={6}>
          {illustration ?? <BrandMark size={64} withText={false} />}
          <Title order={1} size={26} ta="center" c="brand.9">
            Trà Chiều SSP
          </Title>
          <Text size="sm" c="dimmed" ta="center">
            Chụp hoá đơn · Chia tiền · Quét QR là xong
          </Text>
        </Stack>
        <Paper radius="xl" p="lg" shadow="md" className={classes.card}>
          <Stack gap={4} mb="md">
            <Text fw={700} size="lg">
              {title}
            </Text>
            {subtitle && (
              <Text size="sm" c="dimmed">
                {subtitle}
              </Text>
            )}
          </Stack>
          {children}
        </Paper>
      </Stack>
    </Center>
  );
}
