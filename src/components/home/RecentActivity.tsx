"use client";

import { Anchor, Text, ThemeIcon } from "@mantine/core";
import Link from "next/link";
import { useGetHistory } from "@/client/history/history.api";
import { entryView } from "@/components/history/entryView";
import { formatTime } from "@/lib/history";
import { formatVnd } from "@/lib/money";
import classes from "./Home.module.css";

/** Cột phải Trang chủ máy tính: vài hoạt động tiền mới nhất của nhóm (chụp, chốt, báo trả, xác nhận) */
export function RecentActivity({ meId }: { meId: number }) {
  const history = useGetHistory({ userId: null, kind: "all", until: null });
  const entries = (history.data ?? []).slice(0, 6);

  return (
    <section className={classes.panel} aria-label="Hoạt động">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <Text fw={800} fz={15.5}>
          Hoạt động
        </Text>
        <Anchor component={Link} href="/history" size="xs">
          Xem tất cả
        </Anchor>
      </div>
      {entries.length === 0 ? (
        <Text size="sm" c="dimmed" mt="sm">
          {history.isPending ? "Đang tải…" : "Chưa có hoạt động nào."}
        </Text>
      ) : (
        <div className={classes.timeline}>
          {entries.map((entry, i) => {
            const view = entryView(entry, meId);
            const Icon = view.icon;
            return (
              <Link key={`${entry.at}-${i}`} href={`/bills/${entry.bill.id}`} className={classes.tlItem}>
                <ThemeIcon variant="light" color={view.color} radius="xl" size={28} style={{ flex: "none" }}>
                  <Icon size={16} />
                </ThemeIcon>
                <div className={classes.tlText}>
                  {view.title}
                  {view.amount !== null && <b> · {formatVnd(view.amount)}</b>}
                  <small>
                    {entry.bill.title} · {formatTime(entry.at)}
                  </small>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
