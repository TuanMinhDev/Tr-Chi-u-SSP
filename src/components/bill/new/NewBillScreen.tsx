"use client";

import { Button, Card, List, Select, Stack, Text } from "@mantine/core";
import { IconBulb, IconUsersGroup } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useGetMe } from "@/client/auth/auth.api";
import { useDeleteBill } from "@/client/bills/bills.api";
import { useScanStream } from "@/client/bills/scanStream";
import { useGetRooms } from "@/client/rooms/rooms.api";
import type { IRoom } from "@/client/rooms/rooms.type";
import { EmptyState } from "@/components/EmptyState";
import { JoinRoomCard } from "@/components/room/JoinRoomCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { QueryState } from "@/components/QueryState";
import { MAX_BILL_IMAGES } from "@/lib/constants";
import { BillCamera } from "./BillCamera";
import { lastRoomId } from "./lastRoom";
import { ScanProgress } from "./ScanProgress";

/** Màn tạo hoá đơn: chọn phòng → chọn ảnh đơn Grab → xem AI đọc dần từng dòng → kiểm tra & sửa */
export function NewBillScreen({ initialRoomId }: { initialRoomId: number | null }) {
  const router = useRouter();
  const rooms = useGetRooms();
  const isAdmin = useGetMe().data?.role === "ADMIN";
  const [picked, setPicked] = useState<number | null>(initialRoomId);
  const [previews, setPreviews] = useState<string[]>([]);
  const scan = useScanStream();
  const removeDraft = useDeleteBill();

  const pickDefault = (list: IRoom[]) => {
    const ids = new Set(list.map((r) => r.id));
    const remembered = lastRoomId();
    if (picked && ids.has(picked)) return picked;
    if (remembered && ids.has(remembered)) return remembered;
    return (list.find((r) => r.isMember) ?? list[0]).id;
  };

  const startScan = (roomId: number, images: File[]) => {
    previews.forEach(URL.revokeObjectURL);
    setPreviews(images.map((f) => URL.createObjectURL(f)));
    void scan.start(roomId, images);
  };

  /** Chụp lại: bỏ hoá đơn nháp vừa tạo (nếu có) rồi quay về chọn ảnh */
  const retake = () => {
    const billId = scan.result?.billId;
    if (billId) removeDraft.mutate(billId, { onSettled: () => scan.reset() });
    else scan.reset();
  };

  if (scan.phase !== "idle") {
    return (
      <ScanProgress
        scan={scan}
        previews={previews}
        retaking={removeDraft.isPending}
        onRetake={retake}
        onReview={() => scan.result && router.push(`/bills/${scan.result.billId}/edit`)}
      />
    );
  }

  return (
    <Stack gap="md">
      <PageHeader title="Hoá đơn mới" backHref="/" />
      <QueryState query={rooms}>
        {(all) => {
          // Hoá đơn chỉ tạo trong phòng chia tiền đã mở (phòng bốc thăm / phòng chờ duyệt phí thì không)
          const list = all.filter((r) => r.kind === "BILL" && r.approved);
          if (list.length === 0) {
            if (!isAdmin) return <JoinRoomCard />;
            return (
              <EmptyState
                icon={<IconUsersGroup size={28} />}
                title="Bạn chưa ở phòng nào"
                description={isAdmin ? "Tạo một phòng và thêm mọi người vào trước nhé." : "Nhờ admin thêm bạn vào phòng uống trà của nhóm."}
                action={isAdmin && <Button component={Link} href="/rooms">Tạo phòng</Button>}
              />
            );
          }
          const roomId = pickDefault(list);
          return (
            <Stack gap="md">
              {list.length > 1 ? (
                <Select
                  label="Phòng"
                  data={list.map((r) => ({ value: String(r.id), label: r.name }))}
                  value={String(roomId)}
                  onChange={(v) => v && setPicked(Number(v))}
                  allowDeselect={false}
                  leftSection={<IconUsersGroup size={18} />}
                />
              ) : null}
              <BillCamera roomId={roomId} onImages={(images) => startScan(roomId, images)} />
              <Card bg="brand.0" style={{ borderColor: "var(--mantine-color-brand-1)" }}>
                <Text size="sm" fw={600} mb={6}>
                  <IconBulb size={16} style={{ verticalAlign: -3 }} /> Mẹo chụp để AI đọc chuẩn
                </Text>
                <List size="sm" spacing={2} c="dimmed">
                  <List.Item>Đơn hàng nhóm: chụp màn hình danh sách từng người + Tổng cộng</List.Item>
                  <List.Item>Đơn dài thì cuộn và chụp thêm, chọn cùng lúc nhiều ảnh (tối đa {MAX_BILL_IMAGES})</List.Item>
                  <List.Item>Hoá đơn giấy: chụp thẳng, đủ sáng, thấy rõ dòng tổng</List.Item>
                </List>
              </Card>
            </Stack>
          );
        }}
      </QueryState>
    </Stack>
  );
}
