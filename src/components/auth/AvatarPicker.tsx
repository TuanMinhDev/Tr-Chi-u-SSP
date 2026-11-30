"use client";

import { Button, Card, Group, SegmentedControl, Stack, Text } from "@mantine/core";
import { IconRefresh, IconUserQuestion } from "@tabler/icons-react";
import { useFormContext, useWatch } from "react-hook-form";
import { AvatarFace } from "@/components/avatar/AvatarFace";
import { randomLook, type AvatarLook, type Gender } from "@/lib/avatar/look";

type Values = { gender?: Gender; avatar?: AvatarLook };

/**
 * Chọn Nam / Nữ → app chọn ngẫu nhiên avatar nhân vật hợp giới tính; bấm "Đổi avatar khác" tới khi ưng.
 * Gắn vào form đăng ký (trường `gender` + `avatar`).
 */
export function AvatarPicker() {
  const { control, setValue, formState } = useFormContext<Values>();
  const gender = useWatch({ control, name: "gender" });
  const look = useWatch({ control, name: "avatar" });
  const error = formState.errors.gender?.message ?? formState.errors.avatar?.message;

  const roll = (g: Gender) => {
    setValue("gender", g, { shouldValidate: true, shouldDirty: true });
    setValue("avatar", randomLook(g), { shouldValidate: true, shouldDirty: true });
  };

  return (
    <Card bg="brand.0" style={{ borderColor: "var(--mantine-color-brand-1)" }}>
      <Group wrap="nowrap" gap="md">
        {look ? (
          <AvatarFace key={JSON.stringify(look)} look={look} size={84} label="Avatar của bạn" className="tc-pop" style={{ boxShadow: "0 0 0 3px #fff" }} />
        ) : (
          <div
            style={{
              width: 84,
              height: 84,
              borderRadius: "50%",
              flex: "none",
              display: "grid",
              placeItems: "center",
              background: "#fff",
              border: "2px dashed var(--mantine-color-brand-2)",
              color: "var(--mantine-color-brand-5)",
            }}
          >
            <IconUserQuestion size={34} stroke={1.6} />
          </div>
        )}
        <Stack gap={8} style={{ flex: 1, minWidth: 0 }}>
          <SegmentedControl
            fullWidth
            value={gender ?? ""}
            onChange={(v) => roll(v as Gender)}
            data={[
              { value: "MALE", label: "Nam" },
              { value: "FEMALE", label: "Nữ" },
            ]}
            aria-label="Giới tính"
          />
          <Button variant="light" size="sm" leftSection={<IconRefresh size={16} />} disabled={!gender} onClick={() => gender && roll(gender)}>
            Đổi avatar khác
          </Button>
        </Stack>
      </Group>
      <Text size="xs" c={error ? "red" : "dimmed"} mt="sm">
        {error ?? "Chọn Nam hoặc Nữ, app chọn ngẫu nhiên avatar hợp giới tính. Sau này đổi lại được ở mục Tôi."}
      </Text>
    </Card>
  );
}
