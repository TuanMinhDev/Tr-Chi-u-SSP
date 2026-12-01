"use client";

import { Stack } from "@mantine/core";
import { useGetMe } from "@/client/auth/auth.api";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProfileForm } from "@/components/profile/ProfileForm";

/** Tôi › Sửa hồ sơ: họ tên, biệt danh, SĐT, tài khoản ngân hàng (tách khỏi trang Tôi cho gọn) */
export default function EditProfilePage() {
  const me = useGetMe().data;
  if (!me) return null;
  return (
    <Stack gap="md">
      <PageHeader title="Sửa hồ sơ" backHref="/profile" />
      <ProfileForm me={me} />
    </Stack>
  );
}
