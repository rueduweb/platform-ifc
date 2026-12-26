-- CreateEnum
CREATE TYPE "ArticleMediaType" AS ENUM ('IMAGE', 'VIDEO');

-- AlterTable
ALTER TABLE "articles" ADD COLUMN     "mediaPublicId" TEXT,
ADD COLUMN     "mediaType" "ArticleMediaType",
ADD COLUMN     "mediaUrl" VARCHAR(2048);
