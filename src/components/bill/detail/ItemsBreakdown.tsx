import { Accordion, Group, Stack, Text } from "@mantine/core";
import type { IBillDetail } from "@/client/bills/bills.type";
import { DrinkIcon } from "@/components/drink/DrinkIcon";
import { ItemPrices } from "@/components/bill/ItemPrices";
import { formatVnd } from "@/lib/money";

/** Chi tiết món (kèm icon món) + tiền xe (ai đi chuyến nào) + phụ phí — thu gọn mặc định */
export function ItemsBreakdown({ bill }: { bill: IBillDetail }) {
  const nameOf = (id: number) => bill.shares.find((s) => s.userId === id)?.displayName ?? "";
  const extraParts = bill.splitMode === "EQUAL" ? bill.participantParts : [];
  const eatersText = (eaters: { userId: number; portions: number }[]) =>
    eaters.map((e) => (e.portions > 1 ? `${nameOf(e.userId)} ×${e.portions}` : nameOf(e.userId))).join(", ");
  return (
    <Accordion variant="separated" radius="lg">
      <Accordion.Item value="items" style={{ background: "var(--app-surface)", borderColor: "var(--app-border)" }}>
        <Accordion.Control>
          <Text fw={600}>
            Chi tiết {bill.items.length} món{bill.rides.length > 0 ? ` + ${bill.rides.length} chuyến xe` : ""} · {bill.splitMode === "ITEMS" ? "chia theo món" : "chia đều"}
          </Text>
        </Accordion.Control>
        <Accordion.Panel>
          <Stack gap={8}>
            {bill.items.map((item) => (
              <Group key={item.id} justify="space-between" wrap="nowrap" align="flex-start">
                <DrinkIcon name={item.name} size={30} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <Text size="sm">
                    {item.name} <Text span c="dimmed">× {item.quantity}{item.portions > item.quantity ? ` · ${item.portions} phần` : ""}</Text>
                  </Text>
                  <ItemPrices listPrice={item.listPrice} salePrice={item.salePrice} amount={item.amount} />
                  {bill.splitMode === "ITEMS" && (
                    <Text size="xs" c="dimmed">
                      {item.eaters.length > 0 ? eatersText(item.eaters) : "Cả nhóm"}
                    </Text>
                  )}
                </div>
                <Text size="sm" className="tabular-nums">
                  {formatVnd(item.amount)}
                </Text>
              </Group>
            ))}
            {bill.rides.map((ride) => (
              <Group key={ride.id} justify="space-between" wrap="nowrap" align="flex-start">
                <DrinkIcon kind="ride" size={30} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <Text size="sm">{ride.name}</Text>
                  <Text size="xs" c="dimmed">
                    {ride.riderIds.length > 0 ? `Chia đều: ${ride.riderIds.map(nameOf).join(", ")}` : "Chia đều cả nhóm"}
                  </Text>
                </div>
                <Text size="sm" className="tabular-nums">
                  {formatVnd(ride.amount)}
                </Text>
              </Group>
            ))}
            {bill.extras.map((extra) => (
              <Group key={extra.id} justify="space-between">
                <Text size="sm" c="dimmed">
                  {extra.name}
                </Text>
                <Text size="sm" className="tabular-nums" c={extra.amount < 0 ? "teal.8" : undefined}>
                  {extra.amount < 0 ? "−" : "+"}
                  {formatVnd(Math.abs(extra.amount))}
                </Text>
              </Group>
            ))}
            {extraParts.length > 0 && (
              <Text size="xs" c="dimmed">
                Chia đều theo phần: {extraParts.map((p) => `${nameOf(p.userId)} ${p.parts} phần`).join(", ")}, còn lại mỗi người 1 phần
              </Text>
            )}
            <Group justify="space-between" pt={6} style={{ borderTop: "1px dashed var(--app-border)" }}>
              <Text fw={700}>Tổng</Text>
              <Text fw={700} className="tabular-nums">
                {formatVnd(bill.total)}
              </Text>
            </Group>
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}
