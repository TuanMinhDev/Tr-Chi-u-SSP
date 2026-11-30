import type { livePulse } from "@/server/services/live";

export type ILivePulse = Awaited<ReturnType<typeof livePulse>>;
export type ILiveNotice = ILivePulse["latest"][number];
