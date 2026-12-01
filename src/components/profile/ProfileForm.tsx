"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Card, Stack, Text } from "@mantine/core";
import { IconBuildingBank, IconPhone } from "@tabler/icons-react";
import { useMemo } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { showSuccess } from "@/client/api";
import { useUpdateMe } from "@/client/auth/auth.api";
import type { IMe } from "@/client/auth/auth.type";
import { Field } from "@/components/form/Field";
import { updateMeSchema } from "@/server/validators/users";
import { BANK_OPTIONS } from "./bankOptions";

/** Họ tên, biệt danh, SĐT đăng nhập, tài khoản ngân hàng nhận tiền */
export function ProfileForm({ me }: { me: IMe }) {
  const values = useMemo(
    () => ({
      fullName: me.fullName,
      displayName: me.displayName,
      phone: me.hasPhone ? me.phone : "",
      bankBin: me.bank?.bin ?? "",
      bankAccountNo: me.bank?.accountNo ?? "",
    }),
    [me],
  );
  const methods = useForm({ resolver: zodResolver(updateMeSchema), values });
  const update = useUpdateMe({ onSuccess: () => showSuccess("Đã lưu thông tin") });

  return (
    <Card>
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit((payload) => update.mutate(payload))}>
          <Stack gap="md">
            <Field type="text" name="fullName" label="Họ và tên" description="Tên chủ tài khoản trên mã QR lấy từ đây" />
            <Field type="text" name="displayName" label="Biệt danh" />
            <Field
              type="text"
              name="phone"
              label="Số điện thoại"
              description={me.hasPhone ? "Dùng để đăng nhập" : `Không bắt buộc — bỏ trống thì vẫn đăng nhập bằng “${me.phone}”`}
              inputMode="tel"
              leftSection={<IconPhone size={18} />}
            />
            <Text fw={700} mt={4}>
              Tài khoản nhận tiền
            </Text>
            <Field
              type="select"
              name="bankBin"
              label="Ngân hàng"
              description="Ở phòng chia tiền thì cần, để mọi người chuyển trả bạn"
              placeholder="Chọn ngân hàng"
              data={BANK_OPTIONS}
              searchable
              clearable
              leftSection={<IconBuildingBank size={18} />}
            />
            <Field type="text" name="bankAccountNo" label="Số tài khoản" inputMode="numeric" transform={(v) => v.replace(/\s+/g, "")} />
            <Button type="submit" loading={update.isPending}>
              Lưu
            </Button>
          </Stack>
        </form>
      </FormProvider>
    </Card>
  );
}
