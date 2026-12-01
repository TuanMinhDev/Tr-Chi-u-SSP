-- Loại phòng (chia tiền / bốc thăm), phí mở phòng khi thành viên tự tạo, bộ bài + ván bốc thăm
-- CreateEnum
CREATE TYPE "RoomKind" AS ENUM ('BILL', 'DRAW');

-- AlterTable
ALTER TABLE "Room" ADD COLUMN     "approvedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "feeAmount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "feeClaimedAt" TIMESTAMP(3),
ADD COLUMN     "kind" "RoomKind" NOT NULL DEFAULT 'BILL';

-- CreateTable
CREATE TABLE "DrawCard" (
    "id" SERIAL NOT NULL,
    "roomId" INTEGER NOT NULL,
    "content" VARCHAR(200) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DrawCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DrawGame" (
    "id" SERIAL NOT NULL,
    "roomId" INTEGER NOT NULL,
    "startedById" INTEGER NOT NULL,
    "turnOrder" INTEGER[],
    "deck" INTEGER[],
    "total" INTEGER NOT NULL,
    "drawnCount" INTEGER NOT NULL DEFAULT 0,
    "lastDrawAt" TIMESTAMP(3),
    "shuffleCount" INTEGER NOT NULL DEFAULT 0,
    "lastShuffleAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "DrawGame_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DrawPick" (
    "id" SERIAL NOT NULL,
    "gameId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "turn" INTEGER NOT NULL,
    "cardId" INTEGER,
    "content" VARCHAR(200) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DrawPick_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DrawCard_roomId_sortOrder_idx" ON "DrawCard"("roomId", "sortOrder");

-- CreateIndex
CREATE INDEX "DrawGame_roomId_startedAt_idx" ON "DrawGame"("roomId", "startedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DrawPick_gameId_turn_key" ON "DrawPick"("gameId", "turn");

-- AddForeignKey
ALTER TABLE "DrawCard" ADD CONSTRAINT "DrawCard_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DrawGame" ADD CONSTRAINT "DrawGame_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DrawGame" ADD CONSTRAINT "DrawGame_startedById_fkey" FOREIGN KEY ("startedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DrawPick" ADD CONSTRAINT "DrawPick_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "DrawGame"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DrawPick" ADD CONSTRAINT "DrawPick_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Phòng có từ trước: đã mở sẵn (do admin tạo, không có phí)
UPDATE "Room" SET "approvedAt" = "createdAt" WHERE "approvedAt" IS NULL;
