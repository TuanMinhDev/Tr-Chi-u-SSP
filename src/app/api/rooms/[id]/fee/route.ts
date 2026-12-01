import { ok, parseId, route } from "@/server/http";
import { claimRoomFee, roomFeeInfo } from "@/server/services/roomFee";
import { requireUser } from "@/server/session";

/** Phí mở phòng của phòng đang chờ duyệt: số tiền, mã QR, nội dung chuyển khoản (người tạo / admin) */
export const GET = route<{ id: string }>(async (_req, { id }) => ok(await roomFeeInfo(await requireUser(), parseId(id))));

/** Người tạo bấm "Tôi đã chuyển" phí mở phòng */
export const POST = route<{ id: string }>(async (_req, { id }) => ok(await claimRoomFee(await requireUser(), parseId(id))));
