-- Nút "Nhắc": người trả quán nhắc người còn nợ (lưu lúc nhắc gần nhất để giới hạn 12 giờ một lần)

-- AlterTable
ALTER TABLE "BillShare" ADD COLUMN     "remindedAt" TIMESTAMP(3);

