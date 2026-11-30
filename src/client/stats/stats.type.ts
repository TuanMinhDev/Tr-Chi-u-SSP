import type { getStats } from "@/server/services/stats";

export type IStats = Awaited<ReturnType<typeof getStats>>;
export type IStatsBoards = IStats["boards"];
