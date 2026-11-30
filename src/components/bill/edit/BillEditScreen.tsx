"use client";

import { Button, Stack } from "@mantine/core";
import { IconLock } from "@tabler/icons-react";
import Link from "next/link";
import { useGetBill } from "@/client/bills/bills.api";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { CardSkeleton, QueryState } from "@/components/QueryState";
import { BillEditForm } from "./BillEditForm";

export function BillEditScreen({ id }: { id: number }) {
  const bill = useGetBill(id);
  return (
    <QueryState
      query={bill}
      loader={
        <Stack gap="md" pt="md">
          <CardSkeleton count={4} height={120} />
        </Stack>
      }
    >
      {(data) =>
        data.canEdit || data.canRevise ? (
          <BillEditForm bill={data} revise={!data.canEdit} />
        ) : (
          <Stack>
            <PageHeader title={data.title} backHref="/" />
            <EmptyState
              icon={<IconLock size={28} />}
              title="Hoá đơn đã chốt"
              description="Hoá đơn đã gửi — chỉ admin sửa được. Thấy sai thì báo admin nhé."
              action={
                <Button component={Link} href={`/bills/${data.id}`}>
                  Xem hoá đơn
                </Button>
              }
            />
          </Stack>
        )
      }
    </QueryState>
  );
}
