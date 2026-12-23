import { Module } from '@nestjs/common';

import { DatabaseModule } from 'src/database/database.module';

import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { CloudinaryService } from './cloudinary.service';
import { CloudinaryProvider } from './providers/cloudinary.provider';

@Module({
  imports: [DatabaseModule],
  controllers: [MediaController],
  providers: [CloudinaryProvider, CloudinaryService, MediaService],
  exports: [MediaService, CloudinaryService],
})
export class MediaModule {}
