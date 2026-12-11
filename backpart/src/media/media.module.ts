import { Module } from '@nestjs/common';
import { MediaController } from './media.controller';
import { CloudinaryService } from './cloudinary.service';
import { CloudinaryProvider } from './providers/cloudinary.provider';
import { CloudinaryCleanupService } from './cloudinary-cleanup.service';

@Module({
  controllers: [MediaController],
  providers: [CloudinaryProvider, CloudinaryService, CloudinaryCleanupService],
  exports: [CloudinaryService, CloudinaryCleanupService],
})
export class MediaModule {}
