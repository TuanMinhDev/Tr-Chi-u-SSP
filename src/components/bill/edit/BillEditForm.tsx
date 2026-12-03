"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ActionIcon, Alert, Stack } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconPencilExclamation, IconTrash } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { FormProvider, useForm, type FieldErrors } from "react-hook-form";
import { showSuccess, type ApiError } from "@/client/api";
import { useDeleteBill, useReviseBill, useSaveBill, useSendBill } from "@/client/bills/bills.api";
import type { BillFormValues, IBillDetail } from "@/client/bills/bills.type";
import { PageHeader } from "@/components/layout/PageHeader";
import { billPayloadSchema } from "@/server/validators/bills";
import { EditActionBar } from "./EditActionBar";
import { InfoSection } from "./InfoSection";
import { ItemsSection } from "./ItemsSection";
import { PeopleSection } from "./PeopleSection";
import { RideSection } from "./RideSection";
import { ReviseConfirmModal } from "./ReviseConfirmModal";
import { SendConfirmModal } from "./SendConfirmModal";
import { SplitPreview } from "./SplitPreview";

/**
 * Dữ liệu server → giá trị form. `bill.people` = thành viên phòng + người đã có trong hoá đơn nhưng đã rời phòng /
 * bị khoá (giữ lại để sửa hoá đơn không làm mất nợ của họ).
 * Nháp do người không ở phòng tạo (vd admin): để trống người trả quán, bắt chọn.
 */
function toFormValues(bill: IBillDetail): BillFormValues {
  const memberIds = new Set(bill.people.map((m) => m.id));
  const payerOk = bill.status !== "DRAFT" || bill.people.some((p) => p.id === bill.payer.id && !p.left);
  return {
    title: bill.title,
    billDate: bill.billDate,
    payerId: payerOk ? bill.payer.id : (undefined as unknown as number),
    splitMode: bill.splitMode,
    printedTotal: bill.printedTotal,
    participantIds: bill.participantIds.filter((id) => memberIds.has(id)),
    participantParts: bill.participantParts.filter((p) => memberIds.has(p.userId)),
    items: bill.items.map(({ name, quantity, unitPrice, amount, listPrice, salePrice, portions, personName, eaters }) => ({
      name,
      quantity,
      unitPrice,
      amount,
      listPrice,
      salePrice,
      portions,
      personName,
      eaters: eaters.filter((e) => memberIds.has(e.userId)),
    })),
    // Hoá đơn cũ có phụ phí / giảm giá thì giữ nguyên (màn chia mới không còn mục này)
    extras: bill.extras.map(({ name, amount }) => ({ name, amount })),
    rides: bill.rides.map(({ name, amount, imageId, riderIds }) => ({ name, amount, imageId, riderIds: riderIds.filter((id) => memberIds.has(id)) })),
  };
}

/** Thông báo lỗi đầu tiên khi bấm lưu mà form chưa hợp lệ (lỗi có thể nằm trong bảng sửa món đang đóng) */
function firstError(errors: FieldErrors): string {
  for (const value of Object.values(errors)) {
    if (!value) continue;
    if (typeof value.message === "string") return value.message;
    const nested = firstError(value as FieldErrors);
    if (nested) return nested;
  }
  return "";
}

/**
 * Form chia hoá đơn. `revise`: admin sửa hoá đơn đã gửi (chọn sai người / sai phần) —
 * lưu xong hệ thống tính lại tiền + nợ từng người và báo cho người bị đổi.
 */
export function BillEditForm({ bill, revise = false }: { bill: IBillDetail; revise?: boolean }) {
  const router = useRouter();
  const [confirmOpened, confirm] = useDisclosure(false);
  const values = useMemo(() => toFormValues(bill), [bill]);
  const methods = useForm({
    resolver: zodResolver(billPayloadSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });

  const failInModal = (title: string) => (err: ApiError) => {
    confirm.close();
    notifications.show({ color: "red", title, message: err.message });
  };
  const save = useSaveBill({ onSuccess: () => showSuccess("Đã lưu nháp") });
  const send = useSendBill({
    onSuccess: () => {
      showSuccess("Đã gửi cho mọi người 🎉");
      router.replace(`/bills/${bill.id}?sent=1`);
    },
    onError: failInModal("Chưa gửi được"),
  });
  const reviseBill = useReviseBill({
    onSuccess: () => {
      showSuccess("Đã lưu — mọi người được báo số tiền mới");
      router.replace(`/bills/${bill.id}`);
    },
    onError: failInModal("Chưa lưu được"),
  });
  const remove = useDeleteBill({
    onSuccess: () => {
      showSuccess("Đã xoá hoá đơn nháp");
      router.replace("/");
    },
  });

  const onInvalid = (errors: FieldErrors) =>
    notifications.show({ color: "red", title: "Kiểm tra lại", message: firstError(errors) || "Thông tin chưa hợp lệ" });

  const members = bill.people;

  return (
    <FormProvider {...methods}>
      <Stack gap="md">
        <PageHeader
          title={revise ? "Sửa hoá đơn đã gửi" : "Chia hoá đơn"}
          subtitle={bill.room.name}
          backHref={revise ? `/bills/${bill.id}` : "/"}
          actions={
            !revise && (
              <ActionIcon
                variant="subtle"
                color="red"
                size="lg"
                radius="xl"
                aria-label="Xoá hoá đơn nháp"
                loading={remove.isPending}
                onClick={() => window.confirm("Xoá hoá đơn nháp này?") && remove.mutate(bill.id)}
              >
                <IconTrash size={20} />
              </ActionIcon>
            )
          }
        />
        {revise && (
          <Alert color="orange" radius="lg" icon={<IconPencilExclamation size={18} />}>
            Bạn đang sửa hoá đơn đã gửi. Lưu xong, ai bị đổi số tiền sẽ được báo; ai đã trả rồi thì tính lại phần còn nợ
            hoặc phần được hoàn.
          </Alert>
        )}
        <Stack gap="md" className="tc-stagger">
          <InfoSection billId={bill.id} imageCount={bill.imageCount} expiredImageCount={bill.expiredImageCount} />
          <PeopleSection members={members} lockPayer={revise} />
          <ItemsSection members={members} />
          <RideSection billId={bill.id} members={members} />
          <SplitPreview members={members} />
        </Stack>
      </Stack>

      <EditActionBar
        revise={revise}
        saving={save.isPending}
        onSaveDraft={methods.handleSubmit((payload) => save.mutate({ id: bill.id, payload }), onInvalid)}
        onConfirm={methods.handleSubmit(() => confirm.open(), onInvalid)}
      />

      {revise ? (
        <ReviseConfirmModal
          bill={bill}
          opened={confirmOpened}
          loading={reviseBill.isPending}
          onClose={confirm.close}
          onConfirm={(reason) => methods.handleSubmit((payload) => reviseBill.mutate({ id: bill.id, payload, reason }), onInvalid)()}
        />
      ) : (
        <SendConfirmModal
          opened={confirmOpened}
          loading={send.isPending}
          onClose={confirm.close}
          onConfirm={methods.handleSubmit((payload) => send.mutate({ id: bill.id, payload }), onInvalid)}
        />
      )}
    </FormProvider>
  );
}
