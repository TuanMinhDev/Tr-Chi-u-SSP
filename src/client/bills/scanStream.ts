"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useReducer, useRef } from "react";
import type { ScanProgress } from "@/server/services/billScan";
import type { finishBillScan } from "@/server/services/bills";
import { compressImages } from "../imageCompress";

export type ScanDone = NonNullable<Awaited<ReturnType<typeof finishBillScan>>>;

/** Một dòng đang hiện trên màn đọc: ai, món gì, bao nhiêu tiền (member = thành viên phòng đã ghép) */
export interface ScanLine {
  name: string;
  personName: string | null;
  quantity: number;
  amount: number;
  /** Giá gạch / giá nhỏ trên đơn (0 = không có) — chỉ để hiện */
  listPrice: number;
  salePrice: number;
  member?: string | null;
}

type ScanEvent =
  | { type: "start"; imageCount: number }
  | ({ type: "progress" } & ScanProgress)
  | ({ type: "done" } & ScanDone)
  | { type: "error"; message: string };

export interface ScanState {
  phase: "idle" | "uploading" | "reading" | "done" | "failed";
  itemCount: number | null;
  items: ScanLine[];
  result: ScanDone | null;
  error: string | null;
}

const IDLE: ScanState = { phase: "idle", itemCount: null, items: [], result: null, error: null };

type Action = { kind: "reset"; phase: ScanState["phase"] } | { kind: "event"; event: ScanEvent } | { kind: "fail"; error: string };

function reducer(state: ScanState, action: Action): ScanState {
  if (action.kind === "reset") return { ...IDLE, phase: action.phase };
  if (action.kind === "fail") return { ...state, phase: "failed", error: action.error };
  const e = action.event;
  switch (e.type) {
    case "start":
      return { ...state, phase: "reading" };
    case "progress":
      return { ...state, phase: "reading", itemCount: e.itemCount ?? state.itemCount, items: e.items };
    case "done":
      return { ...state, phase: "done", itemCount: e.items.length, items: e.items, result: e };
    case "error":
      return { ...state, phase: "failed", error: e.message };
  }
}

/**
 * Gửi 1–6 ảnh cho AI đọc và nhận kết quả dạng stream (NDJSON): món nào đọc xong hiện ngay,
 * kèm "Đã nhận ra 3/5 món". Xong thì có `result.billId` để mở màn kiểm tra & sửa.
 */
export function useScanStream() {
  const [state, dispatch] = useReducer(reducer, IDLE);
  const abortRef = useRef<AbortController | null>(null);
  const qc = useQueryClient();

  const start = useCallback(
    async (roomId: number, images: File[]) => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      dispatch({ kind: "reset", phase: "uploading" });

      const form = new FormData();
      form.append("roomId", String(roomId));
      // Thu nhỏ trên máy trước khi gửi (Vercel giới hạn 4,5 MB mỗi lần gửi)
      for (const image of await compressImages(images)) form.append("images", image);

      try {
        const res = await fetch("/api/bills/scan", { method: "POST", body: form, signal: ctrl.signal });
        if (!res.ok || !res.body) {
          const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
          if (res.status === 401) window.location.assign("/login");
          dispatch({ kind: "fail", error: body?.error?.message ?? "Không gửi được ảnh, thử lại nhé" });
          return;
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let newline: number;
          while ((newline = buffer.indexOf("\n")) >= 0) {
            const line = buffer.slice(0, newline).trim();
            buffer = buffer.slice(newline + 1);
            if (!line) continue;
            const event = JSON.parse(line) as ScanEvent;
            dispatch({ kind: "event", event });
            if (event.type === "done") qc.invalidateQueries();
          }
        }
      } catch {
        if (!ctrl.signal.aborted) dispatch({ kind: "fail", error: "Mất kết nối khi AI đang đọc, thử lại nhé" });
      }
    },
    [qc],
  );

  /** Huỷ (nếu đang đọc) và quay về màn chọn ảnh */
  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    dispatch({ kind: "reset", phase: "idle" });
  }, []);

  return { ...state, start, reset };
}
