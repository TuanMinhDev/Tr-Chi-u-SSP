"use client";

import { Alert, Button, Card, Group, Skeleton, Stack, Text, TextInput, UnstyledButton } from "@mantine/core";
import { IconCards, IconPencil, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { useGetMe } from "@/client/auth/auth.api";
import { useDeleteCard, useGetDeck, useUpdateCard } from "@/client/draw/draw.api";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { QueryState } from "@/components/QueryState";
import { cleanCardText, DRAW_CARD_MAX } from "@/lib/draw";
import { AddCardsSheet } from "./AddCardsSheet";

/** Số thứ tự lá bên trái mỗi dòng */
function No({ n, active }: { n: number; active?: boolean }) {
  return (
    <Text
      component="span"
      size="xs"
      fw={800}
      ta="center"
      style={{ flex: "none", width: 28, height: 28, lineHeight: "28px", borderRadius: 8, background: active ? "var(--mantine-color-brand-7)" : "var(--mantine-color-brand-0)", color: active ? "#fff" : "var(--mantine-color-brand-8)" }}
    >
      {n}
    </Text>
  );
}

/** Một dòng đang sửa: ô chữ + Lưu / Huỷ / Xoá */
function EditRow({ n, roomId, card, onDone }: { n: number; roomId: number; card: { id: number; content: string }; onDone: () => void }) {
  const [text, setText] = useState(card.content);
  const update = useUpdateCard({ onSuccess: onDone });
  const remove = useDeleteCard({ onSuccess: onDone });
  const clean = cleanCardText(text);
  return (
    <Stack gap={8} p="sm" bg="brand.0">
      <Group gap="sm" wrap="nowrap" align="flex-start">
        <No n={n} active />
        <TextInput
          style={{ flex: 1 }}
          value={text}
          onChange={(e) => setText(e.currentTarget.value)}
          maxLength={DRAW_CARD_MAX}
          autoFocus
          aria-label={`Nội dung lá ${n}`}
          styles={{ input: { fontSize: 16 } }}
          onKeyDown={(e) => e.key === "Enter" && clean && update.mutate({ roomId, cardId: card.id, content: clean })}
        />
      </Group>
      <Group justify="space-between">
        <Button variant="subtle" color="red" size="sm" loading={remove.isPending} onClick={() => remove.mutate({ roomId, cardId: card.id })}>
          Xoá lá
        </Button>
        <Group gap="xs">
          <Button variant="default" size="sm" onClick={onDone}>
            Huỷ
          </Button>
          <Button size="sm" disabled={!clean} loading={update.isPending} onClick={() => update.mutate({ roomId, cardId: card.id, content: clean })}>
            Lưu
          </Button>
        </Group>
      </Group>
    </Stack>
  );
}

/**
 * Bộ bài của phòng bốc thăm: mỗi lá một dòng kèm ai thêm. Ai trong phòng cũng thêm lá được (tự gõ hoặc AI viết);
 * lá của ai người đó bấm để sửa / xoá, chủ phòng sửa được mọi lá.
 */
export function DeckScreen({ roomId }: { roomId: number }) {
  const deck = useGetDeck(roomId);
  const meId = useGetMe().data?.id;
  const [editing, setEditing] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);

  return (
    <Stack gap="md">
      <PageHeader title="Bộ bài" subtitle={deck.data ? `${deck.data.name} · ${deck.data.cards.length} lá` : undefined} backHref={`/draw?room=${roomId}`} />
      <QueryState query={deck} loader={<Skeleton height={360} radius="lg" />}>
        {(d) => (
          <Stack gap="md">
            {/* Nút thêm lá để trên đầu: bộ bài dài cũng không bị thanh tab che */}
            {d.canAdd ? (
              <Stack gap={6}>
                <Button size="md" leftSection={<IconPlus size={18} />} onClick={() => setAdding(true)}>
                  Thêm lá bài
                </Button>
                <Text size="xs" c="dimmed" ta="center">
                  {d.canEdit
                    ? "Ai trong phòng cũng thêm lá được. Bạn là chủ phòng nên sửa được mọi lá."
                    : "Ai trong phòng cũng thêm lá được. Bạn sửa được lá mình thêm."}
                </Text>
              </Stack>
            ) : (
              <Alert color="gray" radius="lg">
                Phòng đã lưu trữ, không thêm lá được nữa.
              </Alert>
            )}
            {d.cards.length === 0 ? (
              <EmptyState icon={<IconCards size={28} />} title="Bộ bài chưa có lá nào" description="Bấm Thêm lá bài để tự gõ hoặc nhờ AI viết." />
            ) : (
              <Card p={0}>
                {d.cards.map((card, i) =>
                  editing === card.id ? (
                    <EditRow key={card.id} n={i + 1} roomId={roomId} card={card} onDone={() => setEditing(null)} />
                  ) : (
                    <UnstyledButton
                      key={card.id}
                      disabled={!card.canEdit}
                      onClick={() => setEditing(card.id)}
                      px="sm"
                      py={10}
                      style={{ display: "flex", gap: 12, alignItems: "center", width: "100%", borderTop: i ? "1px solid var(--app-border)" : undefined }}
                      aria-label={card.canEdit ? `Sửa lá ${i + 1}: ${card.content}` : undefined}
                    >
                      <No n={i + 1} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <Text fw={600}>{card.content}</Text>
                        {card.addedBy && (
                          <Text size="xs" c="dimmed">
                            {card.addedBy.id === meId ? "Bạn thêm" : `${card.addedBy.displayName} thêm`}
                          </Text>
                        )}
                      </div>
                      {card.canEdit && <IconPencil size={16} color="var(--mantine-color-gray-5)" />}
                    </UnstyledButton>
                  ),
                )}
              </Card>
            )}
          </Stack>
        )}
      </QueryState>
      <AddCardsSheet roomId={roomId} opened={adding} deck={deck.data?.cards.map((c) => c.content) ?? []} onClose={() => setAdding(false)} />
    </Stack>
  );
}
