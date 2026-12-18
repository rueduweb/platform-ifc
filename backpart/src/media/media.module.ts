import { Module } from '@nestjs/common';
import { MediaController } from './media.controller';
import { CloudinaryService } from './cloudinary.service';
import { CloudinaryProvider } from './providers/cloudinary.provider';
import { CloudinaryCleanupService } from './cloudinary-cleanup.service';
import { DatabaseModule } from 'src/database/database.module';
import { CloudinaryCleanupWorker } from './cloudinary-cleanup.worker';
// import { CloudinaryCleanupScheduler } from './cloudinary-cleanup.scheduler';

@Module({
  imports: [DatabaseModule],
  controllers: [MediaController],
  providers: [
    CloudinaryProvider,
    CloudinaryService,
    CloudinaryCleanupService,
    CloudinaryCleanupWorker,
    // CloudinaryCleanupScheduler,
  ],
  exports: [
    CloudinaryService,
    CloudinaryCleanupService,
    CloudinaryCleanupWorker,
  ],
})
export class MediaModule {}
