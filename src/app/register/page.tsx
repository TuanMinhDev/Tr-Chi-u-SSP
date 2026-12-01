"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Anchor, Button, Stack, Text } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { IconBuildingBank, IconPhone } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { showError, showSuccess } from "@/client/api";
import { useRegister } from "@/client/auth/auth.api";
import { useLookupRoom } from "@/client/rooms/rooms.api";
import { AuthCard } from "@/components/auth/AuthCard";
import { AvatarPicker } from "@/components/auth/AvatarPicker";
import { RoomCodeField, RoomInviteBanner } from "@/components/auth/RoomCodeField";
import { Field } from "@/components/form/Field";
import { BANK_OPTIONS } from "@/components/profile/bankOptions";
import { normalizeJoinCode } from "@/lib/joinCode";
import { avatarMatchesGender, BANK_REQUIRED_MESSAGE, checkBankPair, registerFieldsSchema } from "@/server/validators/auth";

const formSchema = registerFieldsSchema
  .extend({ confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, { message: "Nhập lại mật khẩu chưa khớp", path: ["confirmPassword"] })
  .refine(avatarMatchesGender, { message: "Avatar không hợp giới tính đã chọn", path: ["avatar"] })
  .superRefine(checkBankPair);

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
  // Mã phòng là phòng chia tiền → ngân hàng + STK bắt buộc (để mọi người chuyển tiền khi mình trả quán)
  const [code] = useDebouncedValue(normalizeJoinCode(useWatch({ control: methods.control, name: "roomCode" }) ?? ""), 300);
  const billRoom = useLookupRoom(code).data?.kind === "BILL";
  const register = useRegister({
    onSuccess: (me) => {
      showSuccess(joinedWithCode ? `Chào ${me.displayName}! Bạn đã vào phòng` : `Chào ${me.displayName}! Nhờ admin thêm bạn vào phòng nhé`);
      router.replace("/");
    },
    onError: (error) => {
      if (error.code === "BANK_REQUIRED") methods.setError("bankAccountNo", { message: error.message });
      showError(error);
    },
  });
  const submit = methods.handleSubmit(({ confirmPassword: _confirm, ...values }) => {
    if (billRoom && !(values.bankBin && values.bankAccountNo)) {
      if (!values.bankBin) methods.setError("bankBin", { message: BANK_REQUIRED_MESSAGE });
      if (!values.bankAccountNo) methods.setError("bankAccountNo", { message: BANK_REQUIRED_MESSAGE });
      return;
    }
    register.mutate(values);
  });

  return (
    <AuthCard title="Đăng ký" subtitle="Thông tin để mọi người chuyển tiền cho bạn khi bạn trả hoá đơn">
      <FormProvider {...methods}>
        <form onSubmit={submit}>
          <Stack gap="md">
            <RoomInviteBanner />
            <AvatarPicker />
            <Field type="text" name="fullName" label="Họ và tên" placeholder="Nguyễn Thị Lan" autoComplete="name" />
            <Field type="text" name="displayName" label="Biệt danh" placeholder="Lan béo" description="Tên mọi người thấy trong app" />
            <Field type="text" name="phone" label="Số điện thoại" placeholder="0912 345 678" description="Dùng để đăng nhập" autoComplete="tel" inputMode="tel" leftSection={<IconPhone size={18} />} />
            <Field
              type="select"
              name="bankBin"
              label={billRoom ? "Ngân hàng nhận tiền" : "Ngân hàng nhận tiền (không bắt buộc)"}
              description={billRoom ? "Bắt buộc vì mã phòng là phòng chia tiền — mọi người quét mã chuyển trả bạn" : "Vào phòng chia tiền thì cần, để mọi người chuyển trả bạn"}
              placeholder="Chọn ngân hàng"
              data={BANK_OPTIONS}
              searchable
              clearable
              leftSection={<IconBuildingBank size={18} />}
            />
            <Field
              type="text"
              name="bankAccountNo"
              label={billRoom ? "Số tài khoản nhận tiền" : "Số tài khoản nhận tiền (không bắt buộc)"}
              inputMode="numeric"
              transform={(v) => v.replace(/\s+/g, "")}
            />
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
