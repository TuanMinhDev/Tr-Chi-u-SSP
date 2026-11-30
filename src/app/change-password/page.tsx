"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, Stack } from "@mantine/core";
import { IconPhone, IconShieldLock } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { useGetMe, useChangePassword } from "@/client/auth/auth.api";
import { showSuccess } from "@/client/api";
import { AuthCard } from "@/components/auth/AuthCard";
import { Field } from "@/components/form/Field";
import { changePasswordSchema } from "@/server/validators/auth";

const formSchema = changePasswordSchema
  .extend({ confirmPassword: z.string() })
  .refine((v) => v.newPassword === v.confirmPassword, { message: "Nhập lại chưa khớp", path: ["confirmPassword"] });

export default function ChangePasswordPage() {
  const router = useRouter();
  const me = useGetMe();
  const forced = me.data?.mustChangePassword ?? false;
  // Tài khoản admin tạo sẵn đăng nhập bằng "admin" → nhập SĐT thật để lần sau đăng nhập
  const needPhone = me.data ? !me.data.hasPhone : false;
  const methods = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "", phone: undefined as string | undefined },
  });
  const change = useChangePassword({
    onSuccess: () => {
      showSuccess("Đã đổi mật khẩu");
      router.replace(forced ? "/profile" : "/");
    },
  });

  return (
    <AuthCard
      title={forced ? "Đặt mật khẩu của bạn" : "Đổi mật khẩu"}
      subtitle={forced ? "Lần đầu đăng nhập — đổi mật khẩu tạm admin đưa cho bạn" : undefined}
    >
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(({ confirmPassword: _c, ...values }) => change.mutate(values))}>
          <Stack gap="md">
            {forced && (
              <Alert color="brand" variant="light" radius="md" icon={<IconShieldLock size={18} />}>
                Đổi xong vào mục Tôi để kiểm tra tài khoản ngân hàng nhận tiền.
              </Alert>
            )}
            {needPhone && (
              <Field
                type="text"
                name="phone"
                label="Số điện thoại (không bắt buộc)"
                description={`Bỏ trống thì vẫn đăng nhập bằng “${me.data?.phone ?? ""}”; nhập thì lần sau đăng nhập bằng số này`}
                inputMode="tel"
                leftSection={<IconPhone size={18} />}
              />
            )}
            <Field type="password" name="currentPassword" label={forced ? "Mật khẩu tạm" : "Mật khẩu hiện tại"} autoComplete="current-password" />
            <Field type="password" name="newPassword" label="Mật khẩu mới" description="Tối thiểu 6 ký tự" autoComplete="new-password" />
            <Field type="password" name="confirmPassword" label="Nhập lại mật khẩu mới" autoComplete="new-password" />
            <Button type="submit" size="md" fullWidth loading={change.isPending}>
              Lưu mật khẩu
            </Button>
            {!forced && (
              <Button variant="subtle" color="gray" onClick={() => router.back()}>
                Huỷ
              </Button>
            )}
          </Stack>
        </form>
      </FormProvider>
    </AuthCard>
  );
}
