-- Khoản của người bị admin bỏ khỏi hoá đơn (đã trả / đang báo chuyển) được giữ lại nhưng không còn trong danh sách chia
ALTER TABLE `BillShare` ADD COLUMN `participant` BOOLEAN NOT NULL DEFAULT true;
