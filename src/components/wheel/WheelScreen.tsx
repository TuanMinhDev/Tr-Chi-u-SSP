"use client";

import { ActionIcon, Badge, Button, Card, Group, SegmentedControl, Stack, Text, TextInput } from "@mantine/core";
import { IconPlus, IconRefresh, IconX } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { Confetti } from "@/components/Confetti";
import { DrinkIcon } from "@/components/drink/DrinkIcon";
import { PageHeader } from "@/components/layout/PageHeader";
import { spinTo } from "@/lib/wheel";
import { SpinWheel } from "./SpinWheel";

type Mode = "drink" | "food";

const PRESETS: Record<Mode, string[]> = {
  drink: ["Trà sữa trân châu", "Trà đào cam sả", "Bạc xỉu", "Cà phê muối", "Trà chanh", "Matcha latte", "Sinh tố bơ", "Trà vải"],
  food: ["Bánh tráng trộn", "Bánh mì", "Xôi", "Bún đậu", "Mì trộn", "Bánh tart trứng", "Khoai lang lắc", "Hướng dương"],
};
const MAX_OPTIONS = 12;
const storageKey = (mode: Mode) => `tcssp-wheel-${mode}`;

/** Đọc danh sách món đã lưu trên máy (lỗi / chưa có thì dùng gợi ý sẵn) */
function loadOptions(mode: Mode): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(mode)) ?? "null") as unknown;
    if (Array.isArray(saved) && saved.every((v) => typeof v === "string")) return saved.slice(0, MAX_OPTIONS);
  } catch {
    // localStorage bị chặn → dùng gợi ý sẵn
  }
  return PRESETS[mode].slice(0, 6);
}

/** Vòng quay "Hôm nay ăn gì / uống gì": nhập món, quay cho vui. Danh sách lưu trên máy, không báo ai. */
export function WheelScreen() {
  const [mode, setMode] = useState<Mode>("drink");
  const [options, setOptions] = useState<string[]>(PRESETS.drink.slice(0, 6));
  const [draft, setDraft] = useState("");
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  /** Món sẽ trúng của lần quay đang chạy — hiện ra khi vòng dừng */
  const pending = useRef<string | null>(null);

  useEffect(() => setOptions(loadOptions(mode)), [mode]);
  const save = (next: string[]) => {
    setOptions(next);
    setWinner(null);
    try {
      localStorage.setItem(storageKey(mode), JSON.stringify(next));
    } catch {
      // không lưu được cũng không sao
    }
  };

  const add = (name: string) => {
    const clean = name.trim().slice(0, 40);
    if (!clean || options.includes(clean) || options.length >= MAX_OPTIONS) return;
    save([...options, clean]);
    setDraft("");
  };
  const spin = () => {
    if (spinning || options.length < 2) return;
    const next = spinTo(options.length, rotation);
    setWinner(null);
    setSpinning(true);
    setRotation(next.rotation);
    pending.current = options[next.index];
  };
  const onSpinEnd = () => {
    setSpinning(false);
    setWinner(pending.current);
  };
  const suggestions = PRESETS[mode].filter((p) => !options.includes(p));

  return (
    <Stack gap="md">
      <PageHeader title="Hôm nay ăn gì?" subtitle="Quay cho vui, trúng món nào gọi món đó" backHref="/" />
      <SegmentedControl
        fullWidth
        value={mode}
        onChange={(v) => {
          setMode(v as Mode);
          setWinner(null);
        }}
        data={[
          { value: "drink", label: "Uống gì" },
          { value: "food", label: "Ăn gì" },
        ]}
      />

      <Card>
        <Stack gap="md" align="center">
          <SpinWheel options={options} rotation={rotation} spinning={spinning} onSpinEnd={onSpinEnd} />
          <Button size="lg" fullWidth leftSection={<IconRefresh size={20} />} onClick={spin} loading={spinning} disabled={options.length < 2}>
            Quay
          </Button>
          {options.length < 2 && (
            <Text size="sm" c="dimmed">
              Thêm ít nhất 2 món để quay
            </Text>
          )}
        </Stack>
      </Card>

      {winner && (
        <Card bg="brand.0" className="tc-pop" style={{ borderColor: "var(--mantine-color-brand-2)" }} aria-live="polite">
          <Group wrap="nowrap">
            <DrinkIcon name={winner} size={48} />
            <div>
              <Text size="sm" c="dimmed">
                Trúng rồi!
              </Text>
              <Text fw={800} size="xl" c="brand.9">
                {winner}
              </Text>
            </div>
          </Group>
        </Card>
      )}
      <Confetti active={Boolean(winner)} />

      <Card>
        <Stack gap="sm">
          <Group justify="space-between">
            <Text fw={700}>
              Các món trên vòng <Text span c="dimmed" fw={500}>({options.length}/{MAX_OPTIONS})</Text>
            </Text>
          </Group>
          <Group gap={8}>
            {options.map((o) => (
              <Badge
                key={o}
                size="lg"
                variant="light"
                radius="xl"
                leftSection={<DrinkIcon name={o} size={20} />}
                rightSection={
                  <ActionIcon size="xs" variant="transparent" color="brand" aria-label={`Bỏ ${o}`} onClick={() => save(options.filter((x) => x !== o))}>
                    <IconX size={12} />
                  </ActionIcon>
                }
                styles={{ label: { textTransform: "none", fontWeight: 600 } }}
              >
                {o}
              </Badge>
            ))}
          </Group>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              add(draft);
            }}
          >
            <Group gap="xs" wrap="nowrap">
              <TextInput
                aria-label="Thêm món"
                placeholder={mode === "drink" ? "VD: Trà sữa ô long" : "VD: Bánh mì nướng"}
                value={draft}
                onChange={(e) => setDraft(e.currentTarget.value)}
                maxLength={40}
                style={{ flex: 1 }}
              />
              <Button type="submit" variant="light" leftSection={<IconPlus size={16} />} disabled={!draft.trim() || options.length >= MAX_OPTIONS}>
                Thêm
              </Button>
            </Group>
          </form>
          {suggestions.length > 0 && options.length < MAX_OPTIONS && (
            <Group gap={6}>
              <Text size="xs" c="dimmed">
                Gợi ý:
              </Text>
              {suggestions.map((s) => (
                <Button key={s} size="compact-xs" variant="default" radius="xl" onClick={() => add(s)}>
                  + {s}
                </Button>
              ))}
            </Group>
          )}
        </Stack>
      </Card>
    </Stack>
  );
}
