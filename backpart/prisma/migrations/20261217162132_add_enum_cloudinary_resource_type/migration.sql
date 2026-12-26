-- CreateEnum
CREATE TYPE "CloudinaryResourceType" AS ENUM ('image', 'video');

-- AlterTable
ALTER TABLE "cloudinary_cleanup_jobs"
ADD COLUMN "maxRecoveries" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN "recoveries" INTEGER NOT NULL DEFAULT 0;

-- Convert resourceType from TEXT to CloudinaryResourceType
ALTER TABLE "cloudinary_cleanup_jobs"
ALTER COLUMN "resourceType" TYPE "CloudinaryResourceType"
USING ("resourceType"::text::"CloudinaryResourceType");
