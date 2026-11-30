"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Anchor, Button, Stack, Text } from "@mantine/core";
import { IconLock, IconPhone } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { useLogin } from "@/client/auth/auth.api";
import { AuthCard } from "@/components/auth/AuthCard";
import { TeaTableIllustration } from "@/components/illustrations/Illustrations";
import { Field } from "@/components/form/Field";
import { loginSchema } from "@/server/validators/auth";

export default function LoginPage() {
  const router = useRouter();
  const methods = useForm({ resolver: zodResolver(loginSchema), defaultValues: { phone: "", password: "" } });
  const login = useLogin({
    onSuccess: (me) => router.replace(me.mustChangePassword ? "/change-password" : "/"),
  });

  return (
    <AuthCard title="Đăng nhập" illustration={<TeaTableIllustration />}>
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit((values) => login.mutate(values))}>
          <Stack gap="md">
            <Field
              type="text"
              name="phone"
              label="Số điện thoại"
              placeholder="0912 345 678"
              autoComplete="tel"
              inputMode="tel"
              leftSection={<IconPhone size={18} />}
            />
            <Field type="password" name="password" label="Mật khẩu" autoComplete="current-password" leftSection={<IconLock size={18} />} />
            <Button type="submit" size="md" fullWidth mt="xs" loading={login.isPending}>
              Đăng nhập
            </Button>
            <Text size="sm" ta="center" c="dimmed">
              Chưa có tài khoản?{" "}
              <Anchor component={Link} href="/register" fw={600}>
                Đăng ký
              </Anchor>
            </Text>
          </Stack>
        </form>
      </FormProvider>
    </AuthCard>
  );
}
