-- Đơn hàng nhóm Grab: lưu tên người trên đơn của từng dòng để ghép với thành viên phòng
ALTER TABLE `BillItem` ADD COLUMN `personName` VARCHAR(100) NULL;
