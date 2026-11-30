import "server-only";
import { PrismaClient } from "@prisma/client";

// Giữ 1 PrismaClient khi `next dev` nạp lại code, tránh mở quá nhiều kết nối MySQL
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
