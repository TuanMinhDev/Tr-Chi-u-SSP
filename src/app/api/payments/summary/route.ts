import { ok, route } from "@/server/http";
import { paymentSummary } from "@/server/services/payments";
import { requireUser } from "@/server/session";

export const GET = route(async () => ok(await paymentSummary(await requireUser())));
