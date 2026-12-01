import "server-only";
import type { User } from "@prisma/client";
import bcrypt from "bcryptjs";
import { resolveLook } from "@/lib/avatar/look";
import { findBank } from "@/lib/banks";
import { isValidPhone } from "@/lib/phone";
import { toBankAccountName, vietQrUrl } from "@/lib/vietqr";
import { badRequest, conflict, notFound } from "../http";
import { prisma } from "../prisma";
import type { UpdateAvatarInput } from "../validators/avatar";
import { BANK_REQUIRED_MESSAGE } from "../validators/auth";
import type { UpdateMeInput, UpdateUserInput } from "../validators/users";

export const hashPassword = (password: string) => bcrypt.hash(password, 10);

/** Avatar để hiện: đã lưu, hoặc avatar cố định theo id cho người cũ chưa chọn */
export const lookOf = (user: Pick<User, "id" | "gender" | "avatar">) => resolveLook(user.id, user.gender, user.avatar);

/** Tài khoản ngân hàng nhận tiền, null nếu chưa khai báo */
export function bankOf(user: Pick<User, "bankBin" | "bankAccountNo" | "bankAccountName">) {
  const bank = findBank(user.bankBin);
  if (!bank || !user.bankAccountNo || !user.bankAccountName) return null;
  return {
    bin: bank.bin,
    shortName: bank.shortName,
    accountNo: user.bankAccountNo,
    accountName: user.bankAccountName,
  };
}

/** Thông tin người đang đăng nhập trả về client (kèm mã QR nhận tiền không ghi số tiền) */
export function toMe(user: User) {
  const bank = bankOf(user);
  return {
    id: user.id,
    phone: user.phone,
    /** Tài khoản admin tạo sẵn chưa có SĐT thật → bắt nhập khi đổi mật khẩu lần đầu */
    hasPhone: isValidPhone(user.phone),
    fullName: user.fullName,
    displayName: user.displayName,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
    gender: user.gender,
    avatar: lookOf(user),
    bank,
    receiveQrUrl: bank ? vietQrUrl({ ...bank, amount: 0, note: "" }) : null,
  };
}

/** Báo lỗi dễ hiểu khi SĐT đã có người dùng */
export async function assertPhoneFree(phone: string, exceptUserId?: number) {
  const owner = await prisma.user.findUnique({ where: { phone } });
  if (owner && owner.id !== exceptUserId) throw conflict("Số điện thoại này đã có tài khoản");
}

export async function adminListUsers() {
  const users = await prisma.user.findMany({
    orderBy: [{ active: "desc" }, { displayName: "asc" }],
    include: { rooms: { where: { room: { archived: false } }, select: { room: { select: { id: true, name: true, kind: true } } } } },
  });
  return users.map((u) => ({
    id: u.id,
    phone: u.phone,
    fullName: u.fullName,
    displayName: u.displayName,
    role: u.role,
    active: u.active,
    mustChangePassword: u.mustChangePassword,
    hasBank: bankOf(u) !== null,
    avatar: lookOf(u),
    /** Phòng đang ở (mỗi người tối đa 1 phòng mỗi loại; admin không ở phòng nào) */
    rooms: u.rooms.map((r) => r.room),
    createdAt: u.createdAt.toISOString(),
  }));
}

export async function updateUser(admin: User, id: number, input: UpdateUserInput) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw notFound("Không tìm thấy thành viên");
  if (id === admin.id && (input.active === false || input.role === "MEMBER")) {
    throw badRequest("Không thể tự khoá hoặc tự bỏ quyền admin của chính mình");
  }
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id },
      data: {
        ...input,
        // Khoá tài khoản thì đăng xuất mọi phiên đang mở
        ...(input.active === false && user.active ? { tokenVersion: { increment: 1 } } : {}),
      },
    });
    // Lên admin thì rút khỏi mọi phòng (admin không ở phòng nào); hoá đơn cũ của họ vẫn giữ nguyên
    if (input.role === "ADMIN" && user.role !== "ADMIN") await tx.roomMember.deleteMany({ where: { userId: id } });
  });
}

/** Admin đặt mật khẩu tạm cho người quên mật khẩu: bắt đổi ở lần đăng nhập kế tiếp */
export async function resetPassword(id: number, password: string) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw notFound("Không tìm thấy thành viên");
  await prisma.user.update({
    where: { id },
    data: { passwordHash: await hashPassword(password), mustChangePassword: true, tokenVersion: { increment: 1 } },
  });
}

export async function updateMe(user: User, input: UpdateMeInput) {
  const phone = input.phone || user.phone;
  await assertPhoneFree(phone, user.id);
  const hasBank = Boolean(input.bankBin && input.bankAccountNo);
  // Đang ở phòng chia tiền thì không bỏ trống tài khoản nhận tiền được
  if (!hasBank) {
    const billRoom = await prisma.roomMember.findFirst({ where: { userId: user.id, room: { kind: "BILL", archived: false } }, select: { roomId: true } });
    if (billRoom) throw badRequest(`Bạn đang ở phòng chia tiền — ${BANK_REQUIRED_MESSAGE.charAt(0).toLowerCase()}${BANK_REQUIRED_MESSAGE.slice(1)}`, "BANK_REQUIRED");
    // Còn người chưa trả mình thì họ cần mã QR → giữ tài khoản
    const owed = await prisma.billShare.findFirst({
      where: { userId: { not: user.id }, status: { in: ["PENDING", "CLAIMED", "DISPUTED"] }, bill: { payerId: user.id, status: { not: "DRAFT" } } },
      select: { id: true },
    });
    if (owed) throw badRequest("Còn người chưa trả bạn — giữ tài khoản nhận tiền để họ quét mã chuyển nhé", "BANK_REQUIRED");
  }
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      fullName: input.fullName,
      displayName: input.displayName,
      phone,
      bankBin: hasBank ? input.bankBin : null,
      bankAccountNo: hasBank ? input.bankAccountNo : null,
      bankAccountName: hasBank ? toBankAccountName(input.fullName) : null,
    },
  });
  return toMe(updated);
}

/** Đổi avatar nhân vật (bấm "Đổi avatar khác" ở mục Tôi) */
export async function updateAvatar(user: User, input: UpdateAvatarInput) {
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { gender: input.gender, avatar: { ...input.avatar } },
  });
  return toMe(updated);
}
