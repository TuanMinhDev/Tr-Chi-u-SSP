"use client";

import { Card, SimpleGrid, Stack } from "@mantine/core";
import { IconBuildingStore } from "@tabler/icons-react";
import { Field } from "@/components/form/Field";
import { BillImages } from "../BillImages";

/** Ảnh + tên quán + ngày + tổng in trên hoá đơn (để đối chiếu) */
export function InfoSection({ billId, imageCount, expiredImageCount = 0 }: { billId: number; imageCount: number; expiredImageCount?: number }) {
  return (
    <Card>
      <Stack gap="sm">
        <BillImages billId={billId} count={imageCount} expiredCount={expiredImageCount} height={88} />
        <Stack gap="sm">
          <Field type="text" name="title" label="Tên quán" leftSection={<IconBuildingStore size={18} />} />
          <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm">
            <Field type="date" name="billDate" label="Ngày" />
            <Field type="money" name="printedTotal" label="Tổng trên hoá đơn" description="Để đối chiếu" />
          </SimpleGrid>
        </Stack>
      </Stack>
    </Card>
  );
}
