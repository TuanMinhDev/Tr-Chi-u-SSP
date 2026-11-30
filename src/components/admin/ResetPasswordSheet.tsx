"use client";

import { Button, Stack, Text, TextInput } from "@mantine/core";
import { useState } from "react";
import { useResetPassword } from "@/client/users/users.api";
import type { IAdminUser } from "@/client/users/users.type";
import { ResponsiveSheet } from "@/components/ResponsiveSheet";
import { CredentialsBox, randomPassword } from "./CredentialsBox";

/** Đặt mật khẩu tạm mới cho người quên mật khẩu */
export function ResetPasswordSheet({ user, onClose }: { user: IAdminUser | null; onClose: () => void }) {
  return (
    <ResponsiveSheet opened={user !== null} onClose={onClose} title="Đặt lại mật khẩu">
      {user && <ResetForm key={user.id} user={user} onDone={onClose} />}
    </ResponsiveSheet>
  );
}

function ResetForm({ user, onDone }: { user: IAdminUser; onDone: () => void }) {
  const [password, setPassword] = useState(randomPassword);
  const reset = useResetPassword();

  if (reset.isSuccess) return <CredentialsBox phone={user.phone} password={password} onDone={onDone} />;

  return (
    <Stack gap="md">
      <Text size="sm">
        Đặt mật khẩu tạm mới cho <b>{user.displayName}</b>. Họ sẽ bị đăng xuất khỏi mọi máy và phải đổi mật khẩu khi đăng nhập lại.
      </Text>
      <TextInput label="Mật khẩu tạm" value={password} onChange={(e) => setPassword(e.currentTarget.value)} />
      <Button loading={reset.isPending} disabled={password.length < 6} onClick={() => reset.mutate({ id: user.id, password })}>
        Đặt lại
      </Button>
    </Stack>
  );
}
