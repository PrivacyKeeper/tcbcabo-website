-- CreateTable
CREATE TABLE "AreaFleetReport" (
    "id" TEXT NOT NULL,
    "reportDate" DATE NOT NULL,
    "summary" TEXT NOT NULL,
    "species" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "waterTemp" TEXT,
    "sourceCount" INTEGER NOT NULL DEFAULT 0,
    "sourcesFrom" DATE,
    "sourcesTo" DATE,
    "sourceFingerprint" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AreaFleetReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AreaFleetReport_reportDate_key" ON "AreaFleetReport"("reportDate");

-- Server-only table: RLS on, no policies
ALTER TABLE "AreaFleetReport" ENABLE ROW LEVEL SECURITY;
