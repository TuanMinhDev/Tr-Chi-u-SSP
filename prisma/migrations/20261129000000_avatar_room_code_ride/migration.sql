-- Avatar nhân vật theo giới tính
ALTER TABLE `User` ADD COLUMN `gender` ENUM('MALE', 'FEMALE') NULL,
    ADD COLUMN `avatar` JSON NULL;

-- Mã vào phòng (phòng cũ được tạo mã khi mở lần đầu)
ALTER TABLE `Room` ADD COLUMN `joinCode` VARCHAR(10) NULL;
CREATE UNIQUE INDEX `Room_joinCode_key` ON `Room`(`joinCode`);

-- Tiền xe trong hoá đơn: dòng món loại RIDE + ảnh hoá đơn xe
ALTER TABLE `BillItem` ADD COLUMN `kind` ENUM('FOOD', 'RIDE') NOT NULL DEFAULT 'FOOD',
    ADD COLUMN `imageId` INTEGER NULL;
ALTER TABLE `BillImage` ADD COLUMN `kind` ENUM('BILL', 'RIDE') NOT NULL DEFAULT 'BILL';
