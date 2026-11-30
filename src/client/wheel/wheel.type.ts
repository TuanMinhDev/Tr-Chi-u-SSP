import type { getWheel } from "@/server/services/wheel";

export type IWheel = Awaited<ReturnType<typeof getWheel>>;
export type IWheelEntry = IWheel["entries"][number];
export type IWheelSpin = IWheel["spins"][number];
export type IWheelRound = IWheel["previous"][number];
export type IWheelPerson = IWheelEntry["user"];
