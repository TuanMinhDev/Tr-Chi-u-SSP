"use client";

import { Anchor, Box, Button, Card, Checkbox, Group, Stack, Text, Textarea, TextInput } from "@mantine/core";
import { IconPlus, IconSparkles } from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { showSuccess } from "@/client/api";
import { useAddCards, useSuggestCards } from "@/client/draw/draw.api";
import { ResponsiveSheet } from "@/components/ResponsiveSheet";
import { cleanCardText, DRAW_ADD_MAX, DRAW_AI_COUNT, DRAW_CARD_MAX, findSimilarCard } from "@/lib/draw";

/** Một lá đang soạn: tự gõ hoặc AI viết, sửa được trước khi thêm */
type Draft = { id: number; text: string; checked: boolean; ai: boolean };

interface Props {
  roomId: number;
  opened: boolean;
  /** Nội dung các lá đã có trong bộ — để đánh dấu lá trùng */
  deck: string[];
  onClose: () => void;
}

/**
 * Một khung "Thêm lá bài": nhờ AI viết theo chủ đề hoặc tự gõ. Mọi lá nằm chung một danh sách,
 * sửa thẳng trong ô trước khi thêm. Lá trùng / na ná lá đã có trong bộ hoặc lá phía trên thì báo đỏ và không thêm.
 * Bấm "Viết thêm" thì AI viết các lá khác hẳn những lá đang có trong danh sách.
 */
export function AddCardsSheet({ roomId, opened, deck, onClose }: Props) {
  const nextId = useRef(1);
  const make = (text: string, ai: boolean): Draft => ({ id: nextId.current++, text, checked: true, ai });
  const [drafts, setDrafts] = useState<Draft[]>(() => [make("", false)]);
  const [topic, setTopic] = useState("");
  const [focusId, setFocusId] = useState<number | null>(null);

  const add = useAddCards({
    onSuccess: ({ added, skipped }) => {
      showSuccess(added > 0 ? `Đã thêm ${added} lá${skipped ? ` · bỏ qua ${skipped} lá trùng` : ""}` : "Các lá này đã có trong bộ rồi");
      setDrafts([make("", false)]);
      onClose();
    },
  });
  // Lá AI viết nối vào cuối danh sách; ô gõ còn trống thì bỏ đi cho gọn
  const suggest = useSuggestCards({
    onSuccess: (r) => setDrafts((list) => [...list.filter((d) => cleanCardText(d.text)), ...r.cards.map((c) => make(c, true))]),
  });

  // Đếm giây lúc AI đang viết: AI miễn phí có lúc phải xếp hàng, cho người dùng biết app vẫn đang chạy
  const [waited, setWaited] = useState(0);
  useEffect(() => {
    if (!suggest.isPending) return;
    const start = Date.now();
    const tick = setInterval(() => setWaited(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => {
      clearInterval(tick);
      setWaited(0);
    };
  }, [suggest.isPending]);

  // Lá trùng: so với bộ bài và các lá đang chọn phía trên trong danh sách
  const rows = useMemo(() => {
    const seen = [...deck];
    return drafts.map((d) => {
      const clean = cleanCardText(d.text);
      const twin = clean ? findSimilarCard(clean, seen) : null;
      if (clean && !twin && d.checked) seen.push(clean);
      return { ...d, clean, twin, inDeck: twin !== null && deck.includes(twin) };
    });
  }, [drafts, deck]);
  const ready = rows.filter((r) => r.checked && r.clean && !r.twin).map((r) => r.clean);
  const filled = rows.filter((r) => r.clean);
  const allChecked = filled.every((r) => r.checked);
  const aiCount = drafts.filter((d) => d.ai).length;

  const update = (id: number, patch: Partial<Draft>) => setDrafts((list) => list.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  /** Chèn các ô mới sau ô `afterId` (null = cuối danh sách) và đặt con trỏ vào ô cuối vừa chèn */
  const insertAfter = (afterId: number | null, texts: string[]) => {
    const fresh = texts.map((t) => make(t, false));
    setDrafts((list) => {
      const at = afterId === null ? list.length : list.findIndex((d) => d.id === afterId) + 1;
      return [...list.slice(0, at), ...fresh, ...list.slice(at)];
    });
    setFocusId(fresh[fresh.length - 1]?.id ?? null);
  };
  // Enter: xuống ô lá mới (mỗi ô một lá)
  const onKeyDown = (d: Draft) => (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    insertAfter(d.id, [""]);
  };
  // Dán nhiều dòng: mỗi dòng thành một lá
  const onPaste = (d: Draft) => (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const lines = e.clipboardData.getData("text").split(/\r?\n/).map(cleanCardText).filter(Boolean);
    if (lines.length < 2) return;
    e.preventDefault();
    update(d.id, { text: cleanCardText(`${d.text} ${lines[0]}`) });
    insertAfter(d.id, lines.slice(1));
  };

  return (
    <ResponsiveSheet opened={opened} onClose={onClose} title="Thêm lá bài">
      <Stack gap="md">
        <Card bg="brand.0" padding="sm" style={{ borderColor: "var(--mantine-color-brand-2)" }}>
          <Stack gap={8}>
            <Group gap={6}>
              <IconSparkles size={18} color="var(--mantine-color-brand-7)" />
              <Text fw={700} size="sm">
                AI viết giúp
              </Text>
            </Group>
            <TextInput
              placeholder="Bộ bài về gì? VD: tất niên công ty"
              aria-label="Bộ bài về gì?"
              value={topic}
              onChange={(e) => setTopic(e.currentTarget.value)}
              styles={{ input: { fontSize: 16 } }}
            />
            <Button
              variant="light"
              leftSection={<IconSparkles size={18} />}
              disabled={cleanCardText(topic).length < 2}
              loading={suggest.isPending}
              onClick={() => suggest.mutate({ roomId, topic, exclude: filled.map((r) => r.clean) })}
            >
              {aiCount > 0 ? `Viết thêm ${DRAW_AI_COUNT} lá khác` : `Viết ${DRAW_AI_COUNT} lá`}
            </Button>
            {suggest.isPending && (
              <Text size="xs" c="dimmed" ta="center" aria-live="polite">
                {waited < 20
                  ? `AI đang viết… ${waited} giây (thường chỉ vài giây)`
                  : `AI đang viết… ${waited} giây — AI miễn phí đang đông, app đang thử AI dự phòng, chờ thêm chút nhé`}
              </Text>
            )}
          </Stack>
        </Card>

        <Stack gap={8}>
          <Group justify="space-between">
            <Text size="xs" fw={700} c="dimmed" tt="uppercase">
              Lá sắp thêm{filled.length > 0 ? ` · đã chọn ${ready.length}` : ""}
            </Text>
            {filled.length > 1 && (
              <Anchor component="button" type="button" size="sm" onClick={() => setDrafts((list) => list.map((d) => ({ ...d, checked: !allChecked })))}>
                {allChecked ? "Bỏ chọn hết" : "Chọn hết"}
              </Anchor>
            )}
          </Group>
          <Text size="xs" c="dimmed">
            Bấm vào lá để sửa thẳng. Enter để xuống lá mới; dán nhiều dòng thì mỗi dòng một lá.
          </Text>
          {/* Không cuộn riêng: cả bảng cuộn, dòng báo trùng dưới ô không bị che */}
          <Stack gap={8}>
            {rows.map((r) => (
              <Group key={r.id} gap="xs" wrap="nowrap" align="flex-start">
                <Checkbox
                  mt={10}
                  radius="md"
                  checked={r.checked && r.clean !== ""}
                  disabled={!r.clean}
                  onChange={(e) => update(r.id, { checked: e.currentTarget.checked })}
                  aria-label={r.clean ? `Chọn lá: ${r.clean}` : "Chọn lá đang gõ"}
                />
                <Textarea
                  style={{ flex: 1 }}
                  autosize
                  minRows={1}
                  maxRows={4}
                  maxLength={DRAW_CARD_MAX}
                  value={r.text}
                  placeholder="Gõ nội dung lá bài"
                  aria-label="Nội dung lá bài"
                  autoFocus={r.id === focusId}
                  onChange={(e) => update(r.id, { text: e.currentTarget.value })}
                  onKeyDown={onKeyDown(r)}
                  onPaste={onPaste(r)}
                  error={r.twin ? (r.inDeck ? `Trùng lá đã có: “${r.twin}”` : "Trùng lá phía trên") : undefined}
                  rightSection={r.ai ? <IconSparkles size={14} color="var(--mantine-color-brand-4)" aria-label="AI viết" /> : undefined}
                  styles={{ input: { fontSize: 16, opacity: r.checked ? 1 : 0.5 } }}
                />
              </Group>
            ))}
          </Stack>
          <Button variant="default" leftSection={<IconPlus size={18} />} onClick={() => insertAfter(null, [""])}>
            Gõ lá mới
          </Button>
        </Stack>

        {/* Nút thêm dính đáy bảng: danh sách dài vẫn bấm được ngay */}
        <Box pos="sticky" bottom={0} pt={8} pb={4} bg="var(--mantine-color-body)" style={{ zIndex: 1 }}>
          <Button fullWidth disabled={ready.length === 0 || ready.length > DRAW_ADD_MAX} loading={add.isPending} onClick={() => add.mutate({ roomId, contents: ready })}>
            {ready.length > DRAW_ADD_MAX ? `Tối đa ${DRAW_ADD_MAX} lá mỗi lần` : ready.length > 0 ? `Thêm ${ready.length} lá vào bộ bài` : "Thêm vào bộ bài"}
          </Button>
        </Box>
      </Stack>
    </ResponsiveSheet>
  );
}
