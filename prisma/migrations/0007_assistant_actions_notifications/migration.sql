-- CreateTable
CREATE TABLE "AssistantActionProposal" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "actionKey" TEXT NOT NULL,
    "actionType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "expectedChange" TEXT NOT NULL DEFAULT '',
    "payloadJson" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "executionError" TEXT,
    "executedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AssistantActionProposal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AppNotification" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "notificationKey" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "destination" TEXT NOT NULL DEFAULT '/',
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "isDismissed" BOOLEAN NOT NULL DEFAULT false,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppNotification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AssistantActionProposal_userId_status_idx" ON "AssistantActionProposal"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AssistantActionProposal_userId_actionKey_key" ON "AssistantActionProposal"("userId", "actionKey");

-- CreateIndex
CREATE INDEX "AppNotification_userId_isDismissed_isRead_idx" ON "AppNotification"("userId", "isDismissed", "isRead");

-- CreateIndex
CREATE UNIQUE INDEX "AppNotification_userId_notificationKey_key" ON "AppNotification"("userId", "notificationKey");

-- AddForeignKey
ALTER TABLE "AssistantActionProposal" ADD CONSTRAINT "AssistantActionProposal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AppNotification" ADD CONSTRAINT "AppNotification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
