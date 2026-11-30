import type { listPeople } from "@/server/services/people";

export type IPerson = Awaited<ReturnType<typeof listPeople>>[number];
