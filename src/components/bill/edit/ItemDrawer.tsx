"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Group, SimpleGrid, Stack, Text } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { Field } from "@/components/form/Field";
import { ResponsiveSheet } from "@/components/ResponsiveSheet";

const itemSchema = z.object({
  name: z.string().trim().min(1, "Nhập tên món").max(150),
  quantity: z.number().int().min(1, "Tối thiểu 1").max(999),
  unitPrice: z.number().int().min(0),
  amount: z.number().int().min(0, "Không được âm"),
  listPrice: z.number().int().min(0),
  salePrice: z.number().int().min(0),
  portions: z.number().int().min(1, "Tối thiểu 1").max(99, "Tối đa 99"),
});

export type ItemDraft = z.infer<typeof itemSchema>;

const EMPTY: ItemDraft = { name: "", quantity: 1, unitPrice: 0, amount: 0, listPrice: 0, salePrice: 0, portions: 1 };

interface Props {
  opened: boolean;
  /** null = thêm món mới */
  item: ItemDraft | null;
  onClose: () => void;
  onSave: (item: ItemDraft) => void;
  onDelete?: () => void;
}

/** Sửa / thêm một món: đổi số lượng hoặc đơn giá thì thành tiền (và số phần) tự tính lại */
export function ItemDrawer({ opened, item, onClose, onSave, onDelete }: Props) {
  return (
    <ResponsiveSheet opened={opened} onClose={onClose} title={item ? "Sửa món" : "Thêm món"}>
      {/* key: mở món khác thì form làm mới theo món đó */}
      <ItemForm key={opened ? JSON.stringify(item) : "closed"} item={item} onSave={onSave} onDelete={onDelete} />
    </ResponsiveSheet>
  );
}

function ItemForm({ item, onSave, onDelete }: Pick<Props, "item" | "onSave" | "onDelete">) {
  const initial = item ?? EMPTY;
  const methods = useForm<ItemDraft>({ resolver: zodResolver(itemSchema), defaultValues: initial });
  const { setValue, getValues } = methods;
  // Số phần mỗi suất (combo 2 ly = 2) — đổi số lượng thì nhân theo
  const perUnit = useRef(Math.max(1, Math.round(initial.portions / initial.quantity)));

  const recalcAmount = () => setValue("amount", getValues("quantity") * getValues("unitPrice"));
  const onQuantity = (quantity: number) => {
    recalcAmount();
    setValue("portions", Math.min(99, Math.max(1, quantity * perUnit.current)));
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onSave)}>
        <Stack gap="md">
          <Field type="text" name="name" label="Tên món" placeholder="Combo 2 ly trà sữa" autoFocus={!item} />
          <SimpleGrid cols={2} spacing="sm">
            <Field type="number" name="quantity" label="Số lượng" min={1} max={999} onValueChange={onQuantity} />
            <Field type="money" name="unitPrice" label="Đơn giá" onValueChange={recalcAmount} />
          </SimpleGrid>
          <SimpleGrid cols={2} spacing="sm">
            <Field type="money" name="amount" label="Thành tiền" />
            <Field
              type="number"
              name="portions"
              label="Số phần (ly)"
              min={1}
              max={99}
              onValueChange={(v) => (perUnit.current = Math.max(1, Math.round(v / Math.max(1, getValues("quantity")))))}
            />
          </SimpleGrid>
          <Text size="xs" c="dimmed" mt={-8}>
            Số phần dùng để chia cho từng người: combo 2 ly = 2 phần; combo 3 ly mà 2 người thì một người lấy 2 phần.
          </Text>
          <SimpleGrid cols={2} spacing="sm">
            <Field type="money" name="salePrice" label="Giá món (giá nhỏ)" />
            <Field type="money" name="listPrice" label="Giá gạch" />
          </SimpleGrid>
          <Text size="xs" c="dimmed" mt={-8}>
            Giá trên đơn Grab, chỉ để mọi người xem (để 0 nếu không có). Tiền chia lấy ô Thành tiền.
          </Text>
          <Group gap="sm" grow>
            {onDelete && (
              <Button variant="light" color="red" leftSection={<IconTrash size={18} />} onClick={onDelete}>
                Xoá món
              </Button>
            )}
            <Button type="submit">{item ? "Lưu" : "Thêm món"}</Button>
          </Group>
        </Stack>
      </form>
    </FormProvider>
  );
}
