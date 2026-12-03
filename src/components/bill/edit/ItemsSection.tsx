"use client";

import { Badge, Button, Card, Divider, Group, SegmentedControl, Stack, Text, UnstyledButton } from "@mantine/core";
import { IconChevronDown, IconPlus } from "@tabler/icons-react";
import { Fragment, useState } from "react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import type { BillFormValues, IRoomMemberOfBill } from "@/client/bills/bills.type";
import { DrinkIcon } from "@/components/drink/DrinkIcon";
import { hasItemPrices, ItemPrices } from "@/components/bill/ItemPrices";
import { formatVnd, sum } from "@/lib/money";
import { EaterPicker } from "./EaterPicker";
import { ItemDrawer, type ItemDraft } from "./ItemDrawer";
import { PartsPicker } from "./PartsPicker";

/**
 * Danh sách món + cách chia. Chia theo món: chọn ai lấy món, mấy phần (combo nhiều ly).
 * Chia đều: hiện từng người với số phần và số tiền (ai trả hộ bạn thì nhiều phần hơn);
 * danh sách món thu lại sau nút "Xem / sửa món" (hoá đơn chưa có món thì luôn mở để thêm).
 */
export function ItemsSection({ members }: { members: IRoomMemberOfBill[] }) {
  const { control, setValue } = useFormContext<BillFormValues>();
  const { fields, append, update, remove } = useFieldArray({ control, name: "items" });
  const items = useWatch({ control, name: "items" }) ?? [];
  const splitMode = useWatch({ control, name: "splitMode" });
  const participantIds = useWatch({ control, name: "participantIds" }) ?? [];
  const participantParts = useWatch({ control, name: "participantParts" }) ?? [];
  const participants = members.filter((m) => participantIds.includes(m.id));
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [itemsOpen, setItemsOpen] = useState(false);
  const showItems = splitMode !== "EQUAL" || itemsOpen || fields.length === 0;

  const editingItem = typeof editing === "number" ? items[editing] : null;

  const save = (draft: ItemDraft) => {
    if (editing === "new") append({ ...draft, eaters: [], personName: null });
    else if (typeof editing === "number") {
      update(editing, { ...draft, eaters: items[editing]?.eaters ?? [], personName: items[editing]?.personName ?? null });
    }
    setEditing(null);
  };

  return (
    <Card>
      <Stack gap="md">
        <Group justify="space-between">
          <Text fw={700}>
            Món <Text span c="dimmed" fw={500}>({fields.length})</Text>
          </Text>
          <Text fw={700} className="tabular-nums">
            {formatVnd(sum(items.map((i) => i.amount ?? 0)))}
          </Text>
        </Group>

        <SegmentedControl
          fullWidth
          value={splitMode}
          onChange={(v) => setValue("splitMode", v as BillFormValues["splitMode"], { shouldDirty: true })}
          data={[
            { value: "ITEMS", label: "Ai uống gì" },
            { value: "EQUAL", label: "Chia đều" },
          ]}
        />
        {splitMode === "ITEMS" ? (
          <Text size="xs" c="dimmed" mt={-6}>
            Bấm tên người dưới mỗi món. Combo nhiều ly: dùng −/+ chọn mỗi người lấy mấy ly.
          </Text>
        ) : (
          <div style={{ marginTop: -6 }}>
            <PartsPicker
              members={participants}
              parts={participantParts.flatMap((p) => (p ? [{ userId: p.userId, parts: p.parts ?? 1 }] : []))}
              onChange={(parts) => setValue("participantParts", parts, { shouldDirty: true })}
            />
          </div>
        )}

        {splitMode === "EQUAL" && fields.length > 0 && (
          <Button
            variant="subtle"
            color="gray"
            size="compact-sm"
            radius="xl"
            style={{ alignSelf: "center" }}
            aria-expanded={itemsOpen}
            rightSection={<IconChevronDown size={16} style={{ transform: itemsOpen ? "rotate(180deg)" : undefined, transition: "transform 150ms" }} />}
            onClick={() => setItemsOpen((open) => !open)}
          >
            {itemsOpen ? "Ẩn danh sách món" : `Xem / sửa ${fields.length} món`}
          </Button>
        )}

        {showItems && (
          <>
            <Stack gap={0}>
              {fields.map((field, index) => {
                const item = items[index] ?? field;
                const portions = item.portions ?? 1;
                const prices = { listPrice: item.listPrice ?? 0, salePrice: item.salePrice ?? 0, amount: item.amount ?? 0 };
                const showPrices = hasItemPrices(prices);
                const unmatched = splitMode === "ITEMS" && item.personName && (item.eaters ?? []).length === 0;
                return (
                  <Fragment key={field.id}>
                    {index > 0 && <Divider color="var(--app-border)" />}
                    <div style={{ padding: "10px 0" }}>
                      <UnstyledButton onClick={() => setEditing(index)} w="100%">
                        <Group justify="space-between" wrap="nowrap" gap="sm">
                          <DrinkIcon name={item.name} />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            {item.personName && (
                              <Text size="xs" fw={600} c="brand.8">
                                Trên Grab: {item.personName}
                              </Text>
                            )}
                            <Text fw={600} lineClamp={2}>
                              {item.name}
                              {showPrices && item.quantity > 1 && <Text span c="dimmed" fw={500}> × {item.quantity}</Text>}
                            </Text>
                            <Group gap={6}>
                              {showPrices ? (
                                <ItemPrices {...prices} />
                              ) : (
                                <Text size="xs" c="dimmed" className="tabular-nums">
                                  {item.quantity} × {formatVnd(item.unitPrice ?? 0)}
                                </Text>
                              )}
                              {/* Số ly của món chỉ dùng khi "Ai uống gì" — chia đều thì ẩn để khỏi lẫn với số phần của người */}
                              {portions > 1 && splitMode === "ITEMS" && (
                                <Badge size="xs" variant="light" color="brand">
                                  {portions} phần
                                </Badge>
                              )}
                            </Group>
                          </div>
                          <Text fw={700} className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
                            {formatVnd(item.amount ?? 0)}
                          </Text>
                        </Group>
                      </UnstyledButton>
                      {unmatched && (
                        <Text size="xs" c="orange.8" mt={6}>
                          Chưa ghép “{item.personName}” với ai trong phòng — bấm tên người bên dưới
                        </Text>
                      )}
                      {splitMode === "ITEMS" && participants.length > 0 && (
                        <EaterPicker
                          members={participants}
                          eaters={item.eaters ?? []}
                          portions={portions}
                          onChange={(eaters) => setValue(`items.${index}.eaters`, eaters, { shouldDirty: true })}
                        />
                      )}
                    </div>
                  </Fragment>
                );
              })}
            </Stack>

            <Button variant="light" leftSection={<IconPlus size={18} />} onClick={() => setEditing("new")}>
              Thêm món
            </Button>
          </>
        )}
      </Stack>

      <ItemDrawer
        opened={editing !== null}
        item={
          editingItem
            ? {
                name: editingItem.name,
                quantity: editingItem.quantity,
                unitPrice: editingItem.unitPrice,
                amount: editingItem.amount,
                listPrice: editingItem.listPrice ?? 0,
                salePrice: editingItem.salePrice ?? 0,
                portions: editingItem.portions ?? 1,
              }
            : null
        }
        onClose={() => setEditing(null)}
        onSave={save}
        onDelete={
          typeof editing === "number"
            ? () => {
                remove(editing);
                setEditing(null);
              }
            : undefined
        }
      />
    </Card>
  );
}
