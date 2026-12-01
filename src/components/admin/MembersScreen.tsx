"use client";

import { ActionIcon, Badge, Button, Card, Group, Menu, Stack, Text } from "@mantine/core";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { IconDots, IconKey, IconLink, IconLock, IconLockOpen, IconShield, IconShieldOff } from "@tabler/icons-react";
import { useState } from "react";
import { showSuccess } from "@/client/api";
import { useGetMe } from "@/client/auth/auth.api";
import { useGetRooms } from "@/client/rooms/rooms.api";
import { useGetAdminUsers, useUpdateUser } from "@/client/users/users.api";
import type { IAdminUser } from "@/client/users/users.type";
import { PageHeader } from "@/components/layout/PageHeader";
import { QueryState } from "@/components/QueryState";
import { shareRegisterLink } from "@/components/room/shareRegisterLink";
import { ResetPasswordSheet } from "./ResetPasswordSheet";

/** Admin quản lý tài khoản (mọi người tự đăng ký): đổi quyền, khoá, đặt lại mật khẩu */
export function MembersScreen() {
  const users = useGetAdminUsers();
  const meId = useGetMe().data?.id;
  const [resetting, setResetting] = useState<IAdminUser | null>(null);
  const update = useUpdateUser({ onSuccess: () => showSuccess("Đã cập nhật") });

  // Link đăng ký kèm mã phòng nào: người mở link đăng ký xong là vào thẳng phòng đó, không phải nhập mã
  const rooms = (useGetRooms().data ?? []).filter((r) => r.joinCode && r.approved && !r.archived);

  return (
    <Stack gap="md">
      <PageHeader
        title="Thành viên"
        backHref="/profile"
        actions={
          <Menu position="bottom-end" shadow="md" radius="md">
            <Menu.Target>
              <Button size="sm" variant="light" leftSection={<IconLink size={16} />}>
                Link đăng ký
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Label>Kèm mã phòng — đăng ký xong vào thẳng phòng</Menu.Label>
              {rooms.map((r) => (
                <Menu.Item key={r.id} onClick={() => shareRegisterLink(r.joinCode, r.name)}>
                  {r.name} · {r.joinCode}
                </Menu.Item>
              ))}
              <Menu.Divider />
              <Menu.Item c="dimmed" onClick={() => shareRegisterLink(null)}>
                Không kèm mã phòng
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        }
      />
      <Text size="sm" c="dimmed" mt={-8}>
        Mọi người tự đăng ký bằng số điện thoại. Gửi link đăng ký kèm mã phòng thì ô mã phòng tự điền, đăng ký xong vào thẳng phòng.
      </Text>
      <QueryState query={users}>
        {(list) => (
          <Stack gap="sm" className="tc-stagger">
            {list.map((u) => (
              <Card key={u.id} padding="sm" style={{ opacity: u.active ? 1 : 0.55 }}>
                <Group justify="space-between" wrap="nowrap">
                  <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                    <UserAvatar look={u.avatar} name={u.displayName} />
                    <div style={{ minWidth: 0 }}>
                      <Text fw={600} lineClamp={1}>
                        {u.displayName}
                      </Text>
                      <Text size="xs" c="dimmed" lineClamp={1}>
                        {u.fullName} · {u.phone}
                      </Text>
                      <Group gap={4} mt={4}>
                        {u.role === "ADMIN" && <Badge size="xs">Admin</Badge>}
                        {!u.active && <Badge size="xs" color="gray">Đã khoá</Badge>}
                        {u.active && u.mustChangePassword && <Badge size="xs" color="yellow">Mật khẩu tạm</Badge>}
                        {u.active && !u.hasBank && <Badge size="xs" color="orange">Chưa có TK NH</Badge>}
                      </Group>
                    </div>
                  </Group>
                  <Menu position="bottom-end" shadow="md" radius="md">
                    <Menu.Target>
                      <ActionIcon variant="subtle" color="gray" size="lg" radius="xl" aria-label={`Quản lý ${u.displayName}`}>
                        <IconDots size={20} />
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Item leftSection={<IconKey size={16} />} onClick={() => setResetting(u)}>
                        Đặt lại mật khẩu
                      </Menu.Item>
                      {u.id !== meId && (
                        <>
                          <Menu.Item
                            leftSection={u.role === "ADMIN" ? <IconShieldOff size={16} /> : <IconShield size={16} />}
                            onClick={() => update.mutate({ id: u.id, role: u.role === "ADMIN" ? "MEMBER" : "ADMIN" })}
                          >
                            {u.role === "ADMIN" ? "Bỏ quyền admin" : "Cho làm admin"}
                          </Menu.Item>
                          <Menu.Item
                            color={u.active ? "red" : undefined}
                            leftSection={u.active ? <IconLock size={16} /> : <IconLockOpen size={16} />}
                            onClick={() => update.mutate({ id: u.id, active: !u.active })}
                          >
                            {u.active ? "Khoá tài khoản" : "Mở khoá"}
                          </Menu.Item>
                        </>
                      )}
                    </Menu.Dropdown>
                  </Menu>
                </Group>
              </Card>
            ))}
          </Stack>
        )}
      </QueryState>
      <ResetPasswordSheet user={resetting} onClose={() => setResetting(null)} />
    </Stack>
  );
}
