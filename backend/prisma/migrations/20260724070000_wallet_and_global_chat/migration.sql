-- 내부 가상 잔액(송금) + 전체(오픈) 채팅 기능 추가

-- AlterTable: 사용자 잔액(원 단위 내부 포인트). 기존 행에도 초기 지급액을 부여.
ALTER TABLE "User" ADD COLUMN "balance" INTEGER NOT NULL DEFAULT 1000000;

-- AlterTable: 거래 요청 시점 가격 스냅샷(송금액). 이력 데이터는 없으므로 0으로 채움.
ALTER TABLE "Transaction" ADD COLUMN "amount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "GlobalMessage" (
    "id" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "content" VARCHAR(1000) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GlobalMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GlobalMessage_createdAt_idx" ON "GlobalMessage"("createdAt");

-- AddForeignKey
ALTER TABLE "GlobalMessage" ADD CONSTRAINT "GlobalMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
