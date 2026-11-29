-- CreateTable
CREATE TABLE "GovernmentScheme" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "ministry" TEXT,
    "department" TEXT,
    "state" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "beneficiaryType" TEXT NOT NULL,
    "benefits" TEXT NOT NULL,
    "eligibilityText" TEXT NOT NULL,
    "applicationProcess" TEXT NOT NULL,
    "documentsRequired" TEXT NOT NULL,
    "applyUrl" TEXT,
    "officialUrl" TEXT,
    "eligibilityAgeMin" REAL,
    "eligibilityAgeMax" REAL,
    "eligibilityGender" TEXT NOT NULL DEFAULT 'all',
    "eligibilityCaste" TEXT NOT NULL DEFAULT '[]',
    "eligibilityIncomeMax" REAL,
    "eligibilityResidence" TEXT NOT NULL DEFAULT 'both',
    "eligibilityState" TEXT NOT NULL DEFAULT '[]',
    "eligibilityDisability" BOOLEAN NOT NULL DEFAULT false,
    "eligibilityBpl" BOOLEAN NOT NULL DEFAULT false,
    "scrapedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "GovernmentScheme_slug_key" ON "GovernmentScheme"("slug");

-- CreateIndex
CREATE INDEX "GovernmentScheme_state_category_idx" ON "GovernmentScheme"("state", "category");

-- CreateIndex
CREATE INDEX "GovernmentScheme_eligibilityGender_eligibilityBpl_idx" ON "GovernmentScheme"("eligibilityGender", "eligibilityBpl");
