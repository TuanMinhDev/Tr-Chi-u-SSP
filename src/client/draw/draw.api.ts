import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosResponse } from "axios";
import { DRAW_POLL_MS } from "@/lib/draw";
import { api, showError, type ApiResponse, type MutationCallbacks } from "../api";
import { GET_NOTIFICATIONS } from "../notifications/notifications.api";
import type { ICardSuggestion, IDeck, IDrawHistory, IDrawState } from "./draw.type";

export const GET_DRAW = "draw";
export const GET_DRAW_HISTORY = "draw/history";
export const GET_DECK = "deck";

const uri = {
  draw: (roomId: number) => `/rooms/${roomId}/draw`,
  pick: (roomId: number) => `/rooms/${roomId}/draw/pick`,
  shuffle: (roomId: number) => `/rooms/${roomId}/draw/shuffle`,
  end: (roomId: number) => `/rooms/${roomId}/draw/end`,
  history: (roomId: number) => `/rooms/${roomId}/draw/history`,
  deck: (roomId: number) => `/rooms/${roomId}/deck`,
  card: (roomId: number, cardId: number) => `/rooms/${roomId}/deck/${cardId}`,
  suggest: (roomId: number) => `/rooms/${roomId}/deck/suggest`,
};

type DrawRes = Promise<AxiosResponse<ApiResponse<IDrawState>>>;
type DeckRes = Promise<AxiosResponse<ApiResponse<IDeck>>>;

export const drawApis = {
  state: (roomId: number): DrawRes => api.get(uri.draw(roomId)),
  start: (roomId: number): DrawRes => api.post(uri.draw(roomId)),
  pick: (roomId: number): DrawRes => api.post(uri.pick(roomId)),
  shuffle: (roomId: number): DrawRes => api.post(uri.shuffle(roomId)),
  end: (roomId: number): DrawRes => api.post(uri.end(roomId)),
  history: (roomId: number, gameId?: number) => api.get<ApiResponse<IDrawHistory>>(uri.history(roomId), { params: { gameId } }),
  deck: (roomId: number): DeckRes => api.get(uri.deck(roomId)),
  addCards: ({ roomId, contents }: { roomId: number; contents: string[] }) =>
    api.post<ApiResponse<{ added: number; skipped: number; deck: IDeck }>>(uri.deck(roomId), { contents }),
  updateCard: ({ roomId, cardId, content }: { roomId: number; cardId: number; content: string }): DeckRes =>
    api.patch(uri.card(roomId, cardId), { content }),
  deleteCard: ({ roomId, cardId }: { roomId: number; cardId: number }): DeckRes => api.delete(uri.card(roomId, cardId)),
  /** exclude: lá đang soạn dở — AI viết lá khác */
  suggest: ({ roomId, topic, exclude }: { roomId: number; topic: string; exclude: string[] }) =>
    api.post<ApiResponse<ICardSuggestion>>(uri.suggest(roomId), { topic, exclude }, { timeout: 120_000 }),
};

// -- Bàn bốc thăm --

/** Trạng thái bàn bốc, hỏi lại mỗi DRAW_POLL_MS khi đang mở trang (ẩn tab thì thôi) → lượt / lá mới hiện gần như ngay */
export function useGetDraw(roomId: number | null, pollMs = DRAW_POLL_MS) {
  return useQuery({
    queryKey: [GET_DRAW, roomId],
    queryFn: () => drawApis.state(roomId ?? 0),
    select: (r) => r.data.data,
    enabled: roomId !== null,
    refetchInterval: pollMs,
    refetchIntervalInBackground: false,
  });
}

/** Thao tác nào cũng trả lại cả bàn → ghi thẳng vào cache, máy mình thấy ngay không chờ lần hỏi kế */
function useDrawMutation(fn: (roomId: number) => DrawRes, cb?: MutationCallbacks) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onMutate: (roomId) => qc.cancelQueries({ queryKey: [GET_DRAW, roomId] }),
    onSuccess: (res, roomId) => {
      qc.setQueryData([GET_DRAW, roomId], res);
      qc.invalidateQueries({ queryKey: [GET_DRAW_HISTORY, roomId] });
      qc.invalidateQueries({ queryKey: [GET_NOTIFICATIONS] });
      cb?.onSuccess?.();
    },
    onError: cb?.onError ?? showError,
  });
}

export const useStartDraw = (cb?: MutationCallbacks) => useDrawMutation(drawApis.start, cb);
export const usePickCard = (cb?: MutationCallbacks) => useDrawMutation(drawApis.pick, cb);
export const useShuffleDeck = (cb?: MutationCallbacks) => useDrawMutation(drawApis.shuffle, cb);
export const useEndDraw = (cb?: MutationCallbacks) => useDrawMutation(drawApis.end, cb);

/** Lịch sử bốc của một ván (mặc định ván gần nhất) — cũng hỏi lại định kỳ */
export function useGetDrawHistory(roomId: number | null, gameId?: number) {
  return useQuery({
    queryKey: [GET_DRAW_HISTORY, roomId, gameId ?? "latest"],
    queryFn: () => drawApis.history(roomId ?? 0, gameId),
    select: (r) => r.data.data,
    enabled: roomId !== null,
    refetchInterval: DRAW_POLL_MS * 2,
    refetchIntervalInBackground: false,
  });
}

// -- Bộ bài --

/** Bộ bài — ai trong phòng cũng thêm lá được nên hỏi lại mỗi 3 giây khi đang mở trang: lá người khác vừa thêm hiện gần như ngay */
export function useGetDeck(roomId: number | null) {
  return useQuery({
    queryKey: [GET_DECK, roomId],
    queryFn: () => drawApis.deck(roomId ?? 0),
    select: (r) => r.data.data,
    enabled: roomId !== null,
    refetchInterval: DRAW_POLL_MS * 2,
    refetchIntervalInBackground: false,
  });
}

function useDeckMutation<V extends { roomId: number }>(fn: (vars: V) => DeckRes, cb?: MutationCallbacks) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res, vars) => {
      qc.setQueryData([GET_DECK, vars.roomId], res);
      qc.invalidateQueries({ queryKey: [GET_DRAW, vars.roomId] });
      cb?.onSuccess?.();
    },
    onError: cb?.onError ?? showError,
  });
}

export const useUpdateCard = (cb?: MutationCallbacks) => useDeckMutation(drawApis.updateCard, cb);
export const useDeleteCard = (cb?: MutationCallbacks) => useDeckMutation(drawApis.deleteCard, cb);

export function useAddCards(cb?: MutationCallbacks<{ added: number; skipped: number }>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: drawApis.addCards,
    onSuccess: (res, vars) => {
      const { deck, added, skipped } = res.data.data;
      qc.setQueryData([GET_DECK, vars.roomId], { ...res, data: { data: deck } });
      qc.invalidateQueries({ queryKey: [GET_DRAW, vars.roomId] });
      cb?.onSuccess?.({ added, skipped });
    },
    onError: cb?.onError ?? showError,
  });
}

export function useSuggestCards(cb?: MutationCallbacks<ICardSuggestion>) {
  return useMutation({
    mutationFn: drawApis.suggest,
    onSuccess: (res) => cb?.onSuccess?.(res.data.data),
    onError: cb?.onError ?? showError,
  });
}
