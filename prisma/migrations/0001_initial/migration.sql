-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" UUID NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "UserHealthProfile" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "onboardingCompleted" BOOLEAN NOT NULL DEFAULT true,
    "onboardingCompletedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "displayName" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "biologicalSex" TEXT NOT NULL,
    "heightCm" DOUBLE PRECISION NOT NULL,
    "weightKg" DOUBLE PRECISION NOT NULL,
    "targetWeightKg" DOUBLE PRECISION NOT NULL,
    "primaryGoal" TEXT NOT NULL,
    "targetTimelineWeeks" INTEGER,
    "activityLevel" TEXT NOT NULL,
    "occupation" TEXT NOT NULL,
    "workoutFrequencyPerWeek" INTEGER NOT NULL,
    "workoutExperience" TEXT NOT NULL,
    "wakeUpTime" TEXT NOT NULL,
    "sleepTime" TEXT NOT NULL,
    "workSchedule" TEXT NOT NULL,
    "workoutTiming" TEXT NOT NULL,
    "foodPreference" TEXT NOT NULL,
    "eggsPreference" TEXT NOT NULL,
    "allergies" TEXT[],
    "dietaryRestrictions" TEXT[],
    "dislikedFoods" TEXT[],
    "cuisinePreferences" TEXT[],
    "foodBudget" TEXT NOT NULL,
    "healthConditions" TEXT[],
    "healthNotes" TEXT NOT NULL DEFAULT '',
    "bmi" DOUBLE PRECISION NOT NULL,
    "bmiCategory" TEXT NOT NULL,
    "estimatedBmr" INTEGER NOT NULL,
    "estimatedTdee" INTEGER NOT NULL,
    "targetCalories" INTEGER NOT NULL,
    "proteinGrams" INTEGER NOT NULL,
    "carbsGrams" INTEGER NOT NULL,
    "fatGrams" INTEGER NOT NULL,
    "waterMl" INTEGER NOT NULL,
    "dailySteps" INTEGER NOT NULL,
    "sleepHours" DOUBLE PRECISION NOT NULL,
    "formulaVersion" TEXT NOT NULL,
    "calculatedTargetsJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserHealthProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Food" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "aliases" TEXT[],
    "category" TEXT NOT NULL,
    "cuisine" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "prepState" TEXT NOT NULL,
    "servingSize" DOUBLE PRECISION NOT NULL,
    "servingUnit" TEXT NOT NULL,
    "caloriesPer100g" DECIMAL(8,2) NOT NULL,
    "proteinPer100g" DECIMAL(8,2) NOT NULL,
    "carbsPer100g" DECIMAL(8,2) NOT NULL,
    "fatPer100g" DECIMAL(8,2) NOT NULL,
    "fiberPer100g" DECIMAL(8,2),
    "sugarPer100g" DECIMAL(8,2),
    "source" TEXT NOT NULL,
    "sourceReference" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "dietaryTags" TEXT[],
    "allergens" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Food_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FoodServing" (
    "id" TEXT NOT NULL,
    "foodId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "equivalentGrams" DECIMAL(8,2) NOT NULL,
    "isApproximate" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "FoodServing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomFood" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "externalKey" TEXT,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "cuisine" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "servingSize" DOUBLE PRECISION NOT NULL,
    "servingUnit" TEXT NOT NULL,
    "caloriesPer100g" DECIMAL(8,2) NOT NULL,
    "proteinPer100g" DECIMAL(8,2) NOT NULL,
    "carbsPer100g" DECIMAL(8,2) NOT NULL,
    "fatPer100g" DECIMAL(8,2) NOT NULL,
    "fiberPer100g" DECIMAL(8,2),
    "sugarPer100g" DECIMAL(8,2),
    "dietaryTags" TEXT[],
    "allergens" TEXT[],
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomFood_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MealLog" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "externalKey" TEXT,
    "mealType" TEXT NOT NULL,
    "localDateKey" TEXT NOT NULL,
    "loggedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MealLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MealLogItem" (
    "id" UUID NOT NULL,
    "mealLogId" UUID NOT NULL,
    "foodId" TEXT,
    "customFoodId" UUID,
    "foodNameSnapshot" TEXT NOT NULL,
    "quantity" DECIMAL(8,2) NOT NULL,
    "quantityUnit" TEXT NOT NULL,
    "quantityInGrams" DECIMAL(8,2) NOT NULL,
    "servingLabel" TEXT,
    "calories" DECIMAL(8,2) NOT NULL,
    "protein" DECIMAL(8,2) NOT NULL,
    "carbohydrates" DECIMAL(8,2) NOT NULL,
    "fat" DECIMAL(8,2) NOT NULL,
    "fiber" DECIMAL(8,2) NOT NULL,
    "sugar" DECIMAL(8,2) NOT NULL,
    "isCustomFoodSnapshot" BOOLEAN NOT NULL DEFAULT false,
    "isVerifiedSnapshot" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MealLogItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FoodPreference" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "favoriteFoodIds" TEXT[],
    "recentSearches" TEXT[],
    "preferredCuisines" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FoodPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeightLog" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "externalKey" TEXT,
    "localDateKey" TEXT NOT NULL,
    "weightKg" DECIMAL(6,2) NOT NULL,
    "bodyFatPct" DECIMAL(5,2),
    "muscleMassKg" DECIMAL(6,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeightLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HydrationLog" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "externalKey" TEXT,
    "localDateKey" TEXT NOT NULL,
    "amountMl" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "loggedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HydrationLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkoutLog" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "externalKey" TEXT,
    "title" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "durationMin" INTEGER NOT NULL,
    "caloriesBurned" INTEGER NOT NULL,
    "intensity" TEXT NOT NULL,
    "localDateKey" TEXT NOT NULL,
    "loggedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkoutLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SleepLog" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "externalKey" TEXT,
    "localDateKey" TEXT NOT NULL,
    "durationHours" DECIMAL(4,2) NOT NULL,
    "score" INTEGER NOT NULL,
    "deepMin" INTEGER NOT NULL,
    "remMin" INTEGER NOT NULL,
    "lightMin" INTEGER NOT NULL,
    "awakeMin" INTEGER NOT NULL,
    "bedtime" TEXT NOT NULL,
    "wakeTime" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SleepLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataMigrationRecord" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "migrationKey" TEXT NOT NULL,
    "migrationVersion" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL,
    "reportJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DataMigrationRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Account_userId_idx" ON "Account"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Account_provider_providerAccountId_key" ON "Account"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "Session"("sessionToken");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_token_key" ON "VerificationToken"("token");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_identifier_token_key" ON "VerificationToken"("identifier", "token");

-- CreateIndex
CREATE UNIQUE INDEX "UserHealthProfile_userId_key" ON "UserHealthProfile"("userId");

-- CreateIndex
CREATE INDEX "Food_normalizedName_idx" ON "Food"("normalizedName");

-- CreateIndex
CREATE INDEX "Food_category_idx" ON "Food"("category");

-- CreateIndex
CREATE INDEX "FoodServing_foodId_idx" ON "FoodServing"("foodId");

-- CreateIndex
CREATE INDEX "CustomFood_userId_normalizedName_idx" ON "CustomFood"("userId", "normalizedName");

-- CreateIndex
CREATE UNIQUE INDEX "CustomFood_userId_externalKey_key" ON "CustomFood"("userId", "externalKey");

-- CreateIndex
CREATE INDEX "MealLog_userId_localDateKey_idx" ON "MealLog"("userId", "localDateKey");

-- CreateIndex
CREATE UNIQUE INDEX "MealLog_userId_externalKey_key" ON "MealLog"("userId", "externalKey");

-- CreateIndex
CREATE INDEX "MealLogItem_mealLogId_idx" ON "MealLogItem"("mealLogId");

-- CreateIndex
CREATE INDEX "MealLogItem_foodId_idx" ON "MealLogItem"("foodId");

-- CreateIndex
CREATE INDEX "MealLogItem_customFoodId_idx" ON "MealLogItem"("customFoodId");

-- CreateIndex
CREATE UNIQUE INDEX "FoodPreference_userId_key" ON "FoodPreference"("userId");

-- CreateIndex
CREATE INDEX "WeightLog_userId_localDateKey_idx" ON "WeightLog"("userId", "localDateKey");

-- CreateIndex
CREATE UNIQUE INDEX "WeightLog_userId_localDateKey_key" ON "WeightLog"("userId", "localDateKey");

-- CreateIndex
CREATE UNIQUE INDEX "WeightLog_userId_externalKey_key" ON "WeightLog"("userId", "externalKey");

-- CreateIndex
CREATE INDEX "HydrationLog_userId_localDateKey_idx" ON "HydrationLog"("userId", "localDateKey");

-- CreateIndex
CREATE UNIQUE INDEX "HydrationLog_userId_externalKey_key" ON "HydrationLog"("userId", "externalKey");

-- CreateIndex
CREATE INDEX "WorkoutLog_userId_localDateKey_idx" ON "WorkoutLog"("userId", "localDateKey");

-- CreateIndex
CREATE UNIQUE INDEX "WorkoutLog_userId_externalKey_key" ON "WorkoutLog"("userId", "externalKey");

-- CreateIndex
CREATE INDEX "SleepLog_userId_localDateKey_idx" ON "SleepLog"("userId", "localDateKey");

-- CreateIndex
CREATE UNIQUE INDEX "SleepLog_userId_localDateKey_key" ON "SleepLog"("userId", "localDateKey");

-- CreateIndex
CREATE UNIQUE INDEX "SleepLog_userId_externalKey_key" ON "SleepLog"("userId", "externalKey");

-- CreateIndex
CREATE INDEX "DataMigrationRecord_userId_idx" ON "DataMigrationRecord"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DataMigrationRecord_userId_migrationKey_key" ON "DataMigrationRecord"("userId", "migrationKey");

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserHealthProfile" ADD CONSTRAINT "UserHealthProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodServing" ADD CONSTRAINT "FoodServing_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "Food"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomFood" ADD CONSTRAINT "CustomFood_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealLog" ADD CONSTRAINT "MealLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealLogItem" ADD CONSTRAINT "MealLogItem_mealLogId_fkey" FOREIGN KEY ("mealLogId") REFERENCES "MealLog"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealLogItem" ADD CONSTRAINT "MealLogItem_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "Food"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealLogItem" ADD CONSTRAINT "MealLogItem_customFoodId_fkey" FOREIGN KEY ("customFoodId") REFERENCES "CustomFood"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodPreference" ADD CONSTRAINT "FoodPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeightLog" ADD CONSTRAINT "WeightLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HydrationLog" ADD CONSTRAINT "HydrationLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutLog" ADD CONSTRAINT "WorkoutLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SleepLog" ADD CONSTRAINT "SleepLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataMigrationRecord" ADD CONSTRAINT "DataMigrationRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

