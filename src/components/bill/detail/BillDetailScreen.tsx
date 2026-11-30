"use client";

import { ActionIcon, Alert, Button, Card, Group, Stack, Text } from "@mantine/core";
import { IconPencil, IconPencilExclamation, IconTrash } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { showSuccess } from "@/client/api";
import { useDeleteBill, useGetBill } from "@/client/bills/bills.api";
import type { IBillDetail } from "@/client/bills/bills.type";
import { Confetti } from "@/components/Confetti";
import { CheersIllustration } from "@/components/illustrations/Illustrations";
import { PageHeader } from "@/components/layout/PageHeader";
import { CardSkeleton, QueryState } from "@/components/QueryState";
import { formatDate } from "@/lib/date";
import { formatVnd } from "@/lib/money";
import { BillImages } from "../BillImages";
import { BillStatusBadge } from "../StatusBadge";
import { ItemsBreakdown } from "./ItemsBreakdown";
import { MyShareCard } from "./MyShareCard";
import { ShareButton } from "./ShareButton";
import { ShareList } from "./ShareList";

/** `celebrate`: vừa chốt & gửi xong (?sent=1) → bắn pháo giấy */
export function BillDetailScreen({ id, celebrate = false }: { id: number; celebrate?: boolean }) {
  const bill = useGetBill(id);

  // Bỏ ?sent=1 khỏi địa chỉ để tải lại trang không bắn pháo giấy lần nữa
  useEffect(() => {
    if (celebrate) window.history.replaceState(null, "", `/bills/${id}`);
  }, [celebrate, id]);

  return (
    <QueryState query={bill} loader={<CardSkeleton count={3} height={140} />}>
      {(data) => <BillDetail bill={data} celebrate={celebrate} />}
    </QueryState>
  );
}

function BillDetail({ bill, celebrate }: { bill: IBillDetail; celebrate: boolean }) {
  const router = useRouter();
  const remove = useDeleteBill({
    onSuccess: () => {
      showSuccess("Đã xoá hoá đơn");
      router.replace("/");
    },
  });

  return (
    <Stack gap="md">
      <Confetti active={celebrate} />
      <PageHeader
        title={bill.title}
        subtitle={`${bill.room.name} · ${formatDate(bill.billDate)}`}
        backHref={`/rooms/${bill.room.id}`}
        actions={
          <>
            {bill.status !== "DRAFT" && <ShareButton bill={bill} />}
            {bill.canRevise && (
              <ActionIcon component={Link} href={`/bills/${bill.id}/edit`} variant="light" color="orange" size="lg" radius="xl" aria-label="Admin sửa hoá đơn">
                <IconPencilExclamation size={20} />
              </ActionIcon>
            )}
            {bill.canDelete && (
              <ActionIcon
                variant="subtle"
                color="red"
                size="lg"
                radius="xl"
                aria-label="Xoá hoá đơn"
                loading={remove.isPending}
                onClick={() => window.confirm("Xoá hẳn hoá đơn này? Không khôi phục được.") && remove.mutate(bill.id)}
              >
                <IconTrash size={20} />
              </ActionIcon>
            )}
          </>
        }
      />

      {bill.status === "DRAFT" && (
        <Alert color="gray" radius="lg" title="Hoá đơn nháp — chưa gửi cho ai">
          <Button mt="xs" size="xs" component={Link} href={`/bills/${bill.id}/edit`} leftSection={<IconPencil size={14} />}>
            Tiếp tục chia
          </Button>
        </Alert>
      )}

      {bill.status === "DONE" && (
        <Card ta="center" pb="md">
          <CheersIllustration />
          <Text fw={800} size="lg" mt={4}>
            Cả phòng đã trả đủ
          </Text>
          <Text size="sm" c="dimmed">
            Hoá đơn này xong rồi, không ai còn nợ ai.
          </Text>
        </Card>
      )}

      <Card>
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Stack gap={4}>
            <BillStatusBadge status={bill.status} />
            <Text fw={800} size="28px" lh={1.2} className="tabular-nums" mt={4}>
              {formatVnd(bill.total)}
            </Text>
            <Text size="sm" c="dimmed">
              {bill.isPayer ? "Bạn" : bill.payer.displayName} đã trả quán · {bill.shares.length} người
            </Text>
          </Stack>
          <BillImages billId={bill.id} count={Math.min(bill.imageCount, 1)} expiredCount={bill.expiredImageCount} height={96} />
        </Group>
      </Card>

      <Stack gap="md" className="tc-stagger">
        {bill.myShare && <MyShareCard share={bill.myShare} payer={bill.payer} />}
        <ShareList bill={bill} />
        <ItemsBreakdown bill={bill} />
      </Stack>
    </Stack>
  );
}
