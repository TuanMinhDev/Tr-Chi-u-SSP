"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Anchor, Button, Stack, Text } from "@mantine/core";
import { IconBuildingBank, IconPhone } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { showSuccess } from "@/client/api";
import { useRegister } from "@/client/auth/auth.api";
import { AuthCard } from "@/components/auth/AuthCard";
import { AvatarPicker } from "@/components/auth/AvatarPicker";
import { RoomCodeField, RoomInviteBanner } from "@/components/auth/RoomCodeField";
import { Field } from "@/components/form/Field";
import { BANK_OPTIONS } from "@/components/profile/bankOptions";
import { avatarMatchesGender, registerFieldsSchema } from "@/server/validators/auth";

const formSchema = registerFieldsSchema
  .extend({ confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, { message: "Nhập lại mật khẩu chưa khớp", path: ["confirmPassword"] })
  .refine(avatarMatchesGender, { message: "Avatar không hợp giới tính đã chọn", path: ["avatar"] });

export default function RegisterPage() {
  const router = useRouter();
  const methods = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: "",
      displayName: "",
      phone: "",
      bankBin: "",
      bankAccountNo: "",
      password: "",
      confirmPassword: "",
      gender: undefined,
      avatar: undefined,
      roomCode: "",
    },
  });
  const joinedWithCode = Boolean(methods.watch("roomCode"));
  const register = useRegister({
    onSuccess: (me) => {
      showSuccess(joinedWithCode ? `Chào ${me.displayName}! Bạn đã vào phòng` : `Chào ${me.displayName}! Nhờ admin thêm bạn vào phòng nhé`);
      router.replace("/");
    },
  });

  return (
    <AuthCard title="Đăng ký" subtitle="Thông tin để mọi người chuyển tiền cho bạn khi bạn trả hoá đơn">
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(({ confirmPassword: _confirm, ...values }) => register.mutate(values))}>
          <Stack gap="md">
            <RoomInviteBanner />
            <AvatarPicker />
            <Field type="text" name="fullName" label="Họ và tên" placeholder="Nguyễn Thị Lan" autoComplete="name" />
            <Field type="text" name="displayName" label="Biệt danh" placeholder="Lan béo" description="Tên mọi người thấy trong app" />
            <Field type="text" name="phone" label="Số điện thoại" placeholder="0912 345 678" description="Dùng để đăng nhập" autoComplete="tel" inputMode="tel" leftSection={<IconPhone size={18} />} />
            <Field type="select" name="bankBin" label="Ngân hàng nhận tiền" placeholder="Chọn ngân hàng" data={BANK_OPTIONS} searchable leftSection={<IconBuildingBank size={18} />} />
            <Field type="text" name="bankAccountNo" label="Số tài khoản nhận tiền" inputMode="numeric" transform={(v) => v.replace(/\s+/g, "")} />
            <Field type="password" name="password" label="Mật khẩu" description="Tối thiểu 6 ký tự" autoComplete="new-password" />
            <Field type="password" name="confirmPassword" label="Nhập lại mật khẩu" autoComplete="new-password" />
            <RoomCodeField />
            <Button type="submit" size="md" fullWidth mt="xs" loading={register.isPending}>
              Tạo tài khoản
            </Button>
            <Text size="sm" ta="center" c="dimmed">
              Đã có tài khoản?{" "}
              <Anchor component={Link} href="/login" fw={600}>
                Đăng nhập
              </Anchor>
            </Text>
          </Stack>
        </form>
      </FormProvider>
    </AuthCard>
  );
}
