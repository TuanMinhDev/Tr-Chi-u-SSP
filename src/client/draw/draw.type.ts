import type { suggestCards } from "@/server/services/draw/ai";
import type { getDeck } from "@/server/services/draw/deck";
import type { getDrawHistory } from "@/server/services/draw/history";
import type { getDrawState } from "@/server/services/draw/state";

export type IDrawState = Awaited<ReturnType<typeof getDrawState>>;
export type IDrawGame = NonNullable<IDrawState["game"]>;
export type IDrawPerson = IDrawState["members"][number];
export type IDrawHistory = Awaited<ReturnType<typeof getDrawHistory>>;
export type IDrawPick = IDrawHistory["picks"][number];
export type IDeck = Awaited<ReturnType<typeof getDeck>>;
export type IDeckCard = IDeck["cards"][number];
export type ICardSuggestion = Awaited<ReturnType<typeof suggestCards>>;
