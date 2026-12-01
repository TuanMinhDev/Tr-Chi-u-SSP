-- Chủ phòng: mời người ra khỏi phòng; admin phong ai làm chủ phòng

-- AlterTable
ALTER TABLE "Room" ADD COLUMN     "ownerId" INTEGER;

-- Phòng thành viên tự tạo: người tạo (đang ở trong phòng) là chủ phòng. Phòng admin tạo chờ admin phong
UPDATE "Room" AS r SET "ownerId" = r."createdById"
WHERE r."ownerId" IS NULL
  AND EXISTS (SELECT 1 FROM "RoomMember" AS m WHERE m."roomId" = r."id" AND m."userId" = r."createdById");

-- AddForeignKey
ALTER TABLE "Room" ADD CONSTRAINT "Room_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
