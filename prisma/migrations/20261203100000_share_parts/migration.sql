-- Chia đều: một người trả nhiều phần (vd trả hộ bạn không dùng app). Hoá đơn cũ = 1 phần mỗi người

-- AlterTable
ALTER TABLE "BillShare" ADD COLUMN     "parts" INTEGER NOT NULL DEFAULT 1;
