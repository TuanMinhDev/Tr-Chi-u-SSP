-- Trả gộp nhiều hoá đơn trong 1 lần: các lần báo trả cùng một lần có chung batchId (Lịch sử gom theo mã này)
ALTER TABLE `ShareEvent` ADD COLUMN `batchId` VARCHAR(36) NULL;

CREATE INDEX `ShareEvent_batchId_idx` ON `ShareEvent`(`batchId`);
