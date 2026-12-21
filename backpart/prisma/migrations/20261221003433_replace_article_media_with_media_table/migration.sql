/*
  Warnings:

  - You are about to drop the column `mediaFormat` on the `articles` table. All the data in the column will be lost.
  - You are about to drop the column `mediaHeight` on the `articles` table. All the data in the column will be lost.
  - You are about to drop the column `mediaPublicId` on the `articles` table. All the data in the column will be lost.
  - You are about to drop the column `mediaSize` on the `articles` table. All the data in the column will be lost.
  - You are about to drop the column `mediaType` on the `articles` table. All the data in the column will be lost.
  - You are about to drop the column `mediaUrl` on the `articles` table. All the data in the column will be lost.
  - You are about to drop the column `mediaWidth` on the `articles` table. All the data in the column will be lost.
  - You are about to drop the `cloudinary_cleanup_jobs` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE "articles" DROP COLUMN "mediaFormat",
DROP COLUMN "mediaHeight",
DROP COLUMN "mediaPublicId",
DROP COLUMN "mediaSize",
DROP COLUMN "mediaType",
DROP COLUMN "mediaUrl",
DROP COLUMN "mediaWidth";

-- DropTable
DROP TABLE "cloudinary_cleanup_jobs";

-- DropEnum
DROP TYPE "ArticleMediaType";

-- DropEnum
DROP TYPE "CloudinaryCleanupStatus";

-- DropEnum
DROP TYPE "CloudinaryResourceType";

-- CreateTable
CREATE TABLE "medias" (
    "id" TEXT NOT NULL,
    "public_id" TEXT,
    "type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "articleId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "medias_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "medias_public_id_key" ON "medias"("public_id");

-- AddForeignKey
ALTER TABLE "medias" ADD CONSTRAINT "medias_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
