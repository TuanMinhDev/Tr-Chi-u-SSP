-- Lá AI vừa gợi ý cho từng người trong phòng (giữ 24 giờ) — để AI không gợi ý trùng cho người khác

-- CreateTable
CREATE TABLE "DrawIdea" (
    "id" SERIAL NOT NULL,
    "roomId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "content" VARCHAR(200) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DrawIdea_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DrawIdea_roomId_createdAt_idx" ON "DrawIdea"("roomId", "createdAt");

-- AddForeignKey
ALTER TABLE "DrawIdea" ADD CONSTRAINT "DrawIdea_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DrawIdea" ADD CONSTRAINT "DrawIdea_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

