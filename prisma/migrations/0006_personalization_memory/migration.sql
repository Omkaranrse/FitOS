-- CreateTable
CREATE TABLE "UserPersonalizationPreference" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "valueJson" JSONB NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'user',
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "isExplicit" BOOLEAN NOT NULL DEFAULT true,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPersonalizationPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecommendationFeedback" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "recommendationKey" TEXT NOT NULL,
    "feedbackType" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecommendationFeedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserPersonalizationPreference_userId_enabled_idx" ON "UserPersonalizationPreference"("userId", "enabled");

-- CreateIndex
CREATE UNIQUE INDEX "UserPersonalizationPreference_userId_key_key" ON "UserPersonalizationPreference"("userId", "key");

-- CreateIndex
CREATE INDEX "RecommendationFeedback_userId_feedbackType_idx" ON "RecommendationFeedback"("userId", "feedbackType");

-- CreateIndex
CREATE UNIQUE INDEX "RecommendationFeedback_userId_recommendationKey_key" ON "RecommendationFeedback"("userId", "recommendationKey");

-- AddForeignKey
ALTER TABLE "UserPersonalizationPreference" ADD CONSTRAINT "UserPersonalizationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecommendationFeedback" ADD CONSTRAINT "RecommendationFeedback_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
