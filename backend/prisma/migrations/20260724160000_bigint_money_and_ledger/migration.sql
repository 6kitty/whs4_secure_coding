-- 금액 컬럼을 32비트 INTEGER → 64비트 BIGINT 로 확장(오버플로/무결성 오류 방지)
ALTER TABLE "User" ALTER COLUMN "balance" SET DATA TYPE BIGINT;
ALTER TABLE "Product" ALTER COLUMN "price" SET DATA TYPE BIGINT;
ALTER TABLE "Transaction" ALTER COLUMN "amount" SET DATA TYPE BIGINT;

-- CreateEnum: 원장 사유
CREATE TYPE "LedgerReason" AS ENUM ('ESCROW_HOLD', 'SETTLEMENT', 'REFUND');

-- CreateTable: 잔액 증감 감사 추적용 append-only 원장
CREATE TABLE "LedgerEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "delta" BIGINT NOT NULL,
    "balanceAfter" BIGINT NOT NULL,
    "reason" "LedgerReason" NOT NULL,
    "refType" TEXT,
    "refId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LedgerEntry_userId_idx" ON "LedgerEntry"("userId");
CREATE INDEX "LedgerEntry_refId_idx" ON "LedgerEntry"("refId");

-- AddForeignKey
ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
