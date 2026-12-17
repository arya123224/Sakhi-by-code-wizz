-- CreateTable
CREATE TABLE "WristbandSlot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT,
    "ownerKey" TEXT NOT NULL,
    "deviceName" TEXT NOT NULL DEFAULT 'Sakhi Safety & Wellness Band',
    "deviceId" TEXT,
    "apiKeyHash" TEXT NOT NULL,
    "apiKeyPrefix" TEXT NOT NULL,
    "autoSosEnabled" BOOLEAN NOT NULL DEFAULT true,
    "hrHighThreshold" INTEGER NOT NULL DEFAULT 145,
    "hrLowThreshold" INTEGER NOT NULL DEFAULT 45,
    "spo2LowThreshold" INTEGER NOT NULL DEFAULT 92,
    "tempHighThreshold" REAL NOT NULL DEFAULT 38.2,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastSeenAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "revokedAt" DATETIME,
    CONSTRAINT "WristbandSlot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WristbandTelemetry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slotId" TEXT NOT NULL,
    "heartRate" INTEGER,
    "spo2" INTEGER,
    "skinTemp" REAL,
    "steps" INTEGER,
    "sleepMinutes" INTEGER,
    "hrv" INTEGER,
    "stressLevel" INTEGER,
    "battery" INTEGER,
    "latitude" REAL,
    "longitude" REAL,
    "accuracy" REAL,
    "sosTriggered" BOOLEAN NOT NULL DEFAULT false,
    "fallDetected" BOOLEAN NOT NULL DEFAULT false,
    "riskLevel" TEXT NOT NULL DEFAULT 'normal',
    "alertsJson" TEXT NOT NULL DEFAULT '[]',
    "rawPayload" TEXT,
    "recordedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WristbandTelemetry_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "WristbandSlot" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "WristbandSlot_apiKeyHash_key" ON "WristbandSlot"("apiKeyHash");

-- CreateIndex
CREATE INDEX "WristbandSlot_userId_isActive_revokedAt_idx" ON "WristbandSlot"("userId", "isActive", "revokedAt");

-- CreateIndex
CREATE INDEX "WristbandSlot_ownerKey_isActive_revokedAt_idx" ON "WristbandSlot"("ownerKey", "isActive", "revokedAt");

-- CreateIndex
CREATE INDEX "WristbandTelemetry_slotId_recordedAt_idx" ON "WristbandTelemetry"("slotId", "recordedAt");
