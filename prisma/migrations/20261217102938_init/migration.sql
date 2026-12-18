-- CreateEnum
CREATE TYPE "PartCategory" AS ENUM ('CARTRIDGE', 'DRUM', 'FUSER', 'DEVELOPER', 'OTHER');

-- CreateEnum
CREATE TYPE "PartCondition" AS ENUM ('NEW', 'REFILLED', 'USED');

-- CreateEnum
CREATE TYPE "PartStatus" AS ENUM ('ON_SHELF', 'IN_REPAIR_BOX', 'IN_REPAIR', 'WRITTEN_OFF');

-- CreateEnum
CREATE TYPE "TransferType" AS ENUM ('TO_REPAIR', 'FROM_REPAIR', 'WRITE_OFF', 'ADJUST');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'VIEWER');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'ADMIN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartModel" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "PartCategory" NOT NULL,
    "vendor" TEXT,
    "compatibleWith" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PartModel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartItem" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "condition" "PartCondition" NOT NULL DEFAULT 'REFILLED',
    "status" "PartStatus" NOT NULL DEFAULT 'ON_SHELF',
    "serialNumber" TEXT,
    "location" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PartItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Transfer" (
    "id" TEXT NOT NULL,
    "type" "TransferType" NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "driverName" TEXT,
    "contractor" TEXT,
    "documentNumber" TEXT,
    "notes" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Transfer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransferLine" (
    "id" TEXT NOT NULL,
    "transferId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "snapshotModelName" TEXT NOT NULL,
    "snapshotCategory" "PartCategory" NOT NULL,
    "snapshotCondition" "PartCondition" NOT NULL,

    CONSTRAINT "TransferLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Movement" (
    "id" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "fromStatus" "PartStatus",
    "toStatus" "PartStatus" NOT NULL,
    "reason" TEXT,
    "transferId" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Movement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE INDEX "PartModel_category_idx" ON "PartModel"("category");

-- CreateIndex
CREATE INDEX "PartModel_vendor_idx" ON "PartModel"("vendor");

-- CreateIndex
CREATE INDEX "PartItem_status_idx" ON "PartItem"("status");

-- CreateIndex
CREATE INDEX "PartItem_modelId_idx" ON "PartItem"("modelId");

-- CreateIndex
CREATE INDEX "PartItem_status_modelId_idx" ON "PartItem"("status", "modelId");

-- CreateIndex
CREATE INDEX "Transfer_type_idx" ON "Transfer"("type");

-- CreateIndex
CREATE INDEX "Transfer_occurredAt_idx" ON "Transfer"("occurredAt");

-- CreateIndex
CREATE INDEX "TransferLine_transferId_idx" ON "TransferLine"("transferId");

-- CreateIndex
CREATE INDEX "TransferLine_itemId_idx" ON "TransferLine"("itemId");

-- CreateIndex
CREATE INDEX "Movement_itemId_idx" ON "Movement"("itemId");

-- CreateIndex
CREATE INDEX "Movement_createdAt_idx" ON "Movement"("createdAt");

-- CreateIndex
CREATE INDEX "Movement_toStatus_idx" ON "Movement"("toStatus");

-- AddForeignKey
ALTER TABLE "PartItem" ADD CONSTRAINT "PartItem_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "PartModel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransferLine" ADD CONSTRAINT "TransferLine_transferId_fkey" FOREIGN KEY ("transferId") REFERENCES "Transfer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransferLine" ADD CONSTRAINT "TransferLine_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "PartItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movement" ADD CONSTRAINT "Movement_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "PartItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
