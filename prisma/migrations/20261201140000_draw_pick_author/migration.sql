-- Lá vừa bốc hiện tên người đã thêm lá đó vào bộ (lưu lúc bốc)

-- AlterTable
ALTER TABLE "DrawPick" ADD COLUMN     "authorId" INTEGER;

-- Lượt đã bốc trước đây: lấy người thêm của lá (nếu lá còn trong bộ)
UPDATE "DrawPick" AS p SET "authorId" = c."createdById" FROM "DrawCard" AS c WHERE p."cardId" = c."id" AND p."authorId" IS NULL;

-- AddForeignKey
ALTER TABLE "DrawPick" ADD CONSTRAINT "DrawPick_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
