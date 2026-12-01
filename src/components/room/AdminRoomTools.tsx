"use client";

import { Anchor, Button, Card, Group, NumberInput, Select, Stack, Text, TextInput } from "@mantine/core";
import { useEffect, useState } from "react";
import { showSuccess } from "@/client/api";
import { useAdminRoomFee, useApproveRoom, usePendingRooms, useSetRoomFee, useSetRoomFeeAccount } from "@/client/rooms/roomFee.api";
import { BANK_OPTIONS } from "@/components/profile/bankOptions";
import { ROOM_KIND_LABEL } from "@/lib/draw";
import { formatDateTime } from "@/lib/date";
import { formatVnd } from "@/lib/money";

/** Admin: phòng thành viên tạo đang chờ xác nhận phí — bấm "Đã nhận, mở phòng" */
export function PendingRooms() {
  const pending = usePendingRooms(true);
  const approve = useApproveRoom({ onSuccess: () => showSuccess("Đã mở phòng") });
  const list = pending.data ?? [];
  if (list.length === 0) return null;
  return (
    <Card style={{ borderColor: "var(--mantine-color-yellow-4)" }}>
      <Text fw={800} mb="xs">
        Phòng chờ duyệt · {list.length}
      </Text>
      <Stack gap="sm">
        {list.map((r) => (
          <Group key={r.id} wrap="nowrap" align="center" gap="sm">
            <div style={{ flex: 1, minWidth: 0 }}>
              <Text fw={700} lineClamp={1}>
                {r.name}
              </Text>
              <Text size="xs" c="dimmed">
                {r.createdBy.displayName} tạo · {ROOM_KIND_LABEL[r.kind]} · mã {r.joinCode}
              </Text>
              <Text size="xs" c={r.feeClaimedAt ? "teal.8" : "orange.8"} fw={600}>
                {r.feeClaimedAt ? `Báo đã chuyển ${formatVnd(r.feeAmount)} lúc ${formatDateTime(r.feeClaimedAt)}` : `Chưa báo chuyển ${formatVnd(r.feeAmount)}`}
              </Text>
            </div>
            <Button size="sm" color="teal" loading={approve.isPending && approve.variables === r.id} onClick={() => approve.mutate(r.id)}>
              {r.feeClaimedAt ? "Đã nhận, mở phòng" : "Mở luôn"}
            </Button>
          </Group>
        ))}
      </Stack>
    </Card>
  );
}

/** Đổi tài khoản nhận phí mở phòng: ngân hàng + số tài khoản (+ tên chủ tài khoản, không bắt buộc) */
function FeeAccountForm({ initial, onDone }: { initial: { bin: string; accountNo: string; accountName: string } | null; onDone: () => void }) {
  const [bankBin, setBankBin] = useState<string | null>(initial?.bin ?? null);
  const [accountNo, setAccountNo] = useState(initial?.accountNo ?? "");
  const [accountName, setAccountName] = useState(initial?.accountName ?? "");
  const save = useSetRoomFeeAccount({ onSuccess: () => (showSuccess("Đã đổi tài khoản nhận phí"), onDone()) });
  return (
    <Stack gap="xs">
      <Select label="Ngân hàng" data={BANK_OPTIONS} value={bankBin} onChange={setBankBin} searchable allowDeselect={false} />
      <TextInput label="Số tài khoản" inputMode="numeric" value={accountNo} onChange={(e) => setAccountNo(e.currentTarget.value.replace(/\s+/g, ""))} />
      <TextInput
        label="Tên chủ tài khoản"
        description="Không bắt buộc — app ngân hàng tự hiện tên thật khi quét"
        value={accountName}
        onChange={(e) => setAccountName(e.currentTarget.value)}
      />
      <Group justify="flex-end" gap="xs">
        <Button variant="default" onClick={onDone}>
          Huỷ
        </Button>
        <Button disabled={!bankBin || !accountNo} loading={save.isPending} onClick={() => bankBin && save.mutate({ bankBin, accountNo, accountName })}>
          Lưu tài khoản
        </Button>
      </Group>
    </Stack>
  );
}

/** Admin đặt phí mở phòng khi thành viên tự tạo phòng (0 = miễn phí) và tài khoản nhận phí */
export function RoomFeeSetting() {
  const fee = useAdminRoomFee(true);
  const [amount, setAmount] = useState<number | string>(0);
  const [editingAccount, setEditingAccount] = useState(false);
  const save = useSetRoomFee({ onSuccess: () => showSuccess("Đã lưu phí mở phòng") });
  const recipient = fee.data?.recipient ?? null;
  useEffect(() => {
    if (fee.data) setAmount(fee.data.amount);
  }, [fee.data]);

  return (
    <Card>
      <Stack gap="xs">
        <Text fw={800}>Phí mở phòng</Text>
        <Text size="xs" c="dimmed">
          Thành viên tự tạo phòng thì trả phí này bằng mã QR; bạn xác nhận đã nhận thì phòng mở. Để 0 là miễn phí, phòng mở ngay. App ghi phí theo ly
          trà sữa (50.000đ một ly), vd 30.000đ là “chưa tới một ly trà sữa”.
        </Text>
        <Group gap="xs" wrap="nowrap" align="flex-end">
          <NumberInput
            style={{ flex: 1 }}
            aria-label="Phí mở phòng (đồng)"
            value={amount}
            onChange={setAmount}
            min={0}
            max={10_000_000}
            step={10_000}
            thousandSeparator="."
            decimalSeparator=","
            suffix="đ"
          />
          <Button loading={save.isPending} onClick={() => save.mutate(Number(amount) || 0)}>
            Lưu
          </Button>
        </Group>
        {editingAccount ? (
          <FeeAccountForm initial={recipient} onDone={() => setEditingAccount(false)} />
        ) : (
          <Group gap={6} wrap="nowrap" align="flex-start">
            <Text size="xs" c={recipient ? "dimmed" : "orange.8"} style={{ flex: 1 }}>
              {recipient
                ? `Tiền chuyển vào: ${recipient.shortName} · ${recipient.accountNo}${recipient.accountName ? ` (${recipient.accountName})` : ""}`
                : "Chưa có tài khoản nhận phí — mã QR chưa hiện được."}
            </Text>
            <Anchor component="button" type="button" size="xs" fw={600} onClick={() => setEditingAccount(true)}>
              Đổi
            </Anchor>
          </Group>
        )}
      </Stack>
    </Card>
  );
}
