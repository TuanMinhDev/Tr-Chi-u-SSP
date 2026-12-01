import "server-only";
import type { User } from "@prisma/client";
import bcrypt from "bcryptjs";
import { toBankAccountName } from "@/lib/vietqr";
import { badRequest, HttpError } from "../http";
import { prisma } from "../prisma";
import type { ChangePasswordInput, LoginInput, RegisterInput } from "../validators/auth";
import { notifyAdmins } from "./notifications";
import { joinByCode } from "./roomJoin";
import { assertPhoneFree, hashPassword } from "./users";

export async function login(input: LoginInput): Promise<User> {
  const user = await prisma.user.findUnique({ where: { phone: input.phone } });
  const valid = user ? await bcrypt.compare(input.password, user.passwordHash) : false;
  if (!user || !valid) throw new HttpError(401, "INVALID_LOGIN", "Sai số điện thoại hoặc mật khẩu");
  if (!user.active) throw new HttpError(403, "LOCKED", "Tài khoản đã bị khoá, liên hệ admin");
  return user;
}

/**
 * Tự đăng ký. Có mã phòng thì vào thẳng phòng; không có thì admin thêm vào phòng mới thấy hoá đơn
 * (admin được báo).
 */
export async function register(input: RegisterInput): Promise<User> {
  await assertPhoneFree(input.phone);
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        phone: input.phone,
        fullName: input.fullName,
        displayName: input.displayName,
        passwordHash: await hashPassword(input.password),
        // Tài khoản nhận tiền không bắt buộc (vào phòng chia tiền thì joinByCode bắt có)
        ...(input.bankBin && input.bankAccountNo
          ? { bankBin: input.bankBin, bankAccountNo: input.bankAccountNo, bankAccountName: toBankAccountName(input.fullName) }
          : {}),
        gender: input.gender,
        avatar: { ...input.avatar },
      },
    });
    if (input.roomCode) await joinByCode(tx, user, input.roomCode);
    else await notifyAdmins(tx, null, `${input.displayName} (${input.fullName}) vừa đăng ký — thêm vào phòng để dùng`);
    return user;
  });
}

/**
 * Đổi mật khẩu: bỏ cờ bắt đổi, tăng tokenVersion để đăng xuất các máy khác.
 * SĐT không bắt buộc: tài khoản "admin" tạo sẵn giữ nguyên tên đăng nhập; có nhập SĐT thì lần sau đăng nhập bằng SĐT.
 */
export async function changePassword(user: User, input: ChangePasswordInput): Promise<User> {
  if (!(await bcrypt.compare(input.currentPassword, user.passwordHash))) {
    throw badRequest("Mật khẩu hiện tại không đúng", "WRONG_PASSWORD");
  }
  if (input.currentPassword === input.newPassword) throw badRequest("Mật khẩu mới phải khác mật khẩu hiện tại");
  if (input.phone) await assertPhoneFree(input.phone, user.id);

  return prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(input.newPassword),
      mustChangePassword: false,
      tokenVersion: { increment: 1 },
      ...(input.phone ? { phone: input.phone } : {}),
    },
  });
}
