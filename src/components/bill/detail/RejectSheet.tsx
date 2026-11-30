"use client";

import { Button, Stack, Text, Textarea } from "@mantine/core";
import { useState } from "react";
import { showSuccess } from "@/client/api";
import { useRejectShare } from "@/client/payments/payments.api";
import { ResponsiveSheet } from "@/components/ResponsiveSheet";

/** Người trả quán báo "Chưa nhận được" (+ lý do) → khoản thành mâu thuẫn, admin được báo */
export function RejectSheet({ share, onClose }: { share: { id: number; displayName: string } | null; onClose: () => void }) {
  return (
    <ResponsiveSheet opened={share !== null} onClose={onClose} title="Chưa nhận được tiền?">
      {share && <RejectForm key={share.id} share={share} onDone={onClose} />}
    </ResponsiveSheet>
  );
}

function RejectForm({ share, onDone }: { share: { id: number; displayName: string }; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const reject = useRejectShare({
    onSuccess: () => {
      showSuccess(`Đã báo ${share.displayName} và admin`);
      onDone();
    },
  });
  return (
    <Stack gap="md">
      <Text size="sm">
        {share.displayName} sẽ được báo để kiểm tra lại. Admin cũng được báo để xử lý nếu hai bên không khớp.
      </Text>
      <Textarea
        label="Lý do"
        placeholder="VD: Mình chưa thấy tiền về, hoặc chỉ nhận được 30.000đ"
        value={reason}
        onChange={(e) => setReason(e.currentTarget.value)}
        autosize
        minRows={2}
      />
      <Button color="grape" loading={reject.isPending} onClick={() => reject.mutate({ id: share.id, reason: reason.trim() })}>
        Báo chưa nhận được
      </Button>
    </Stack>
  );
}
