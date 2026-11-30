-- Mã phòng admin tự nhập: tối đa 12 ký tự
ALTER TABLE `Room` MODIFY `joinCode` VARCHAR(12) NULL;
