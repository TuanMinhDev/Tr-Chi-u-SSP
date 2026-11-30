-- Vòng quay ý kiến theo phòng: vòng (mỗi phòng một vòng trong ngày), ý kiến, các lần quay. Chỉ thêm bảng mới.
-- CreateTable
CREATE TABLE "WheelRound" (
    "id" SERIAL NOT NULL,
    "roomId" INTEGER NOT NULL,
    "createdById" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "WheelRound_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WheelEntry" (
    "id" SERIAL NOT NULL,
    "roundId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "text" VARCHAR(40) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "removedAt" TIMESTAMP(3),

    CONSTRAINT "WheelEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WheelSpin" (
    "id" SERIAL NOT NULL,
    "roundId" INTEGER NOT NULL,
    "number" INTEGER NOT NULL,
    "spunById" INTEGER NOT NULL,
    "entryId" INTEGER NOT NULL,
    "entryCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WheelSpin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WheelRound_roomId_createdAt_idx" ON "WheelRound"("roomId", "createdAt");

-- CreateIndex
CREATE INDEX "WheelEntry_roundId_idx" ON "WheelEntry"("roundId");

-- CreateIndex
CREATE INDEX "WheelSpin_entryId_idx" ON "WheelSpin"("entryId");

-- CreateIndex
CREATE UNIQUE INDEX "WheelSpin_roundId_number_key" ON "WheelSpin"("roundId", "number");

-- AddForeignKey
ALTER TABLE "WheelRound" ADD CONSTRAINT "WheelRound_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WheelRound" ADD CONSTRAINT "WheelRound_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WheelEntry" ADD CONSTRAINT "WheelEntry_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "WheelRound"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WheelEntry" ADD CONSTRAINT "WheelEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WheelSpin" ADD CONSTRAINT "WheelSpin_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "WheelRound"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WheelSpin" ADD CONSTRAINT "WheelSpin_spunById_fkey" FOREIGN KEY ("spunById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WheelSpin" ADD CONSTRAINT "WheelSpin_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "WheelEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

