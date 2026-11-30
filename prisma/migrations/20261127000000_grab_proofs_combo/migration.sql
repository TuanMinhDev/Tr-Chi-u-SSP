-- Đăng ký bằng số điện thoại, ảnh Grab nhiều tấm, combo chia theo phần, ảnh bill chuyển khoản,
-- tự duyệt sau 2 ngày, admin xử lý mâu thuẫn. Viết tay để GIỮ dữ liệu cũ.

-- User: username → phone (giữ giá trị, admin vẫn đăng nhập bằng "admin"), thêm Họ và tên
DROP INDEX `User_username_key` ON `User`;
ALTER TABLE `User` RENAME COLUMN `username` TO `phone`;
ALTER TABLE `User`
    ADD COLUMN `fullName` VARCHAR(100) NOT NULL DEFAULT '',
    MODIFY `mustChangePassword` BOOLEAN NOT NULL DEFAULT false;
UPDATE `User` SET `fullName` = `displayName` WHERE `fullName` = '';
ALTER TABLE `User` ALTER COLUMN `fullName` DROP DEFAULT;
CREATE UNIQUE INDEX `User_phone_key` ON `User`(`phone`);

-- Ảnh hoá đơn: 1 cột → bảng BillImage (1–3 ảnh)
CREATE TABLE `BillImage` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `billId` INTEGER NOT NULL,
    `path` VARCHAR(255) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,

    INDEX `BillImage_billId_idx`(`billId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
INSERT INTO `BillImage` (`billId`, `path`, `sortOrder`)
    SELECT `id`, `imagePath`, 0 FROM `Bill` WHERE `imagePath` IS NOT NULL;
ALTER TABLE `Bill` DROP COLUMN `imagePath`;
ALTER TABLE `BillImage` ADD CONSTRAINT `BillImage_billId_fkey` FOREIGN KEY (`billId`) REFERENCES `Bill`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Combo: số phần của món + số phần mỗi người lấy
ALTER TABLE `BillItem` ADD COLUMN `portions` INTEGER NOT NULL DEFAULT 1;
UPDATE `BillItem` SET `portions` = GREATEST(`quantity`, 1);
ALTER TABLE `BillItemShare` ADD COLUMN `portions` INTEGER NOT NULL DEFAULT 1;

-- Khoản phải trả: số đã trả, số đang báo chuyển, thêm trạng thái mâu thuẫn / hoàn tiền
ALTER TABLE `BillShare`
    ADD COLUMN `claimAmount` INTEGER NULL,
    ADD COLUMN `paidAmount` INTEGER NOT NULL DEFAULT 0,
    MODIFY `status` ENUM('PENDING', 'CLAIMED', 'DISPUTED', 'REFUND', 'CONFIRMED') NOT NULL DEFAULT 'PENDING';
UPDATE `BillShare` SET `paidAmount` = `amount` WHERE `status` = 'CONFIRMED';
UPDATE `BillShare` SET `claimAmount` = `amount` WHERE `status` = 'CLAIMED';
CREATE INDEX `BillShare_status_claimedAt_idx` ON `BillShare`(`status`, `claimedAt`);

-- Lịch sử từng khoản (kèm ảnh bill chuyển khoản / ảnh admin)
CREATE TABLE `ShareEvent` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `shareId` INTEGER NOT NULL,
    `actorId` INTEGER NULL,
    `type` ENUM('CLAIM', 'CLAIM_NO_PROOF', 'CONFIRM', 'AUTO_CONFIRM', 'REJECT', 'REFUND_SENT', 'ADMIN_RESOLVE', 'BILL_REVISED') NOT NULL,
    `amount` INTEGER NULL,
    `note` VARCHAR(500) NULL,
    `imagePath` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ShareEvent_shareId_idx`(`shareId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE `ShareEvent` ADD CONSTRAINT `ShareEvent_shareId_fkey` FOREIGN KEY (`shareId`) REFERENCES `BillShare`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `ShareEvent` ADD CONSTRAINT `ShareEvent_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
