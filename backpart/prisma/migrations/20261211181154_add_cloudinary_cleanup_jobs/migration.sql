-- CreateEnum
CREATE TYPE "CloudinaryCleanupStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "cloudinary_cleanup_jobs" (
    "id" SERIAL NOT NULL,
    "publicId" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "status" "CloudinaryCleanupStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 10,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "cloudinary_cleanup_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cloudinary_cleanup_jobs_status_nextAttemptAt_idx" ON "cloudinary_cleanup_jobs"("status", "nextAttemptAt");

-- CreateIndex
CREATE INDEX "cloudinary_cleanup_jobs_publicId_idx" ON "cloudinary_cleanup_jobs"("publicId");
