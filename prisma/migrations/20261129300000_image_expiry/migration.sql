-- Ảnh tự xoá sau 30 ngày: ghi ngày tạo + dấu "đã xoá" cho ảnh hoá đơn / ảnh hoá đơn xe
ALTER TABLE `BillImage` ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `deletedAt` DATETIME(3) NULL;

-- Ảnh có từ trước: lấy ngày tạo hoá đơn
UPDATE `BillImage` bi JOIN `Bill` b ON b.`id` = bi.`billId` SET bi.`createdAt` = b.`createdAt`;

CREATE INDEX `BillImage_deletedAt_createdAt_idx` ON `BillImage`(`deletedAt`, `createdAt`);
