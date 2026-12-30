-- CreateTable
CREATE TABLE "HealthInsight" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "candidateKey" TEXT NOT NULL,
    "dateKey" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "evidenceJson" JSONB NOT NULL,
    "recommendedAction" TEXT,
    "destination" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "HealthInsight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HealthBriefing" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "dateKey" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "structuredData" JSONB NOT NULL,
    "aiSource" TEXT NOT NULL DEFAULT 'deterministic-fallback',
    "aiModel" TEXT,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HealthBriefing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HealthInsight_userId_status_dateKey_idx" ON "HealthInsight"("userId", "status", "dateKey");

-- CreateIndex
CREATE UNIQUE INDEX "HealthInsight_userId_candidateKey_key" ON "HealthInsight"("userId", "candidateKey");

-- CreateIndex
CREATE INDEX "HealthBriefing_userId_dateKey_idx" ON "HealthBriefing"("userId", "dateKey");

-- CreateIndex
CREATE UNIQUE INDEX "HealthBriefing_userId_dateKey_key" ON "HealthBriefing"("userId", "dateKey");

-- AddForeignKey
ALTER TABLE "HealthInsight" ADD CONSTRAINT "HealthInsight_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HealthBriefing" ADD CONSTRAINT "HealthBriefing_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
