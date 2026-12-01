-- Ai thêm lá bài: mọi người trong phòng bốc thăm thêm lá được, người thêm và chủ phòng sửa / xoá được

-- AlterTable
ALTER TABLE "DrawCard" ADD COLUMN     "createdById" INTEGER;

-- Lá đã có trước đây do chủ phòng soạn
UPDATE "DrawCard" AS c SET "createdById" = r."createdById" FROM "Room" AS r WHERE c."roomId" = r."id" AND c."createdById" IS NULL;

-- AddForeignKey
ALTER TABLE "DrawCard" ADD CONSTRAINT "DrawCard_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
