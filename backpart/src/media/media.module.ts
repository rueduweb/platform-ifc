import { Module } from '@nestjs/common';

import { DatabaseModule } from 'src/database/database.module';

import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { CloudinaryService } from './cloudinary.service';
import { CloudinaryProvider } from './providers/cloudinary.provider';
import { ArticlesMediaController } from './articles-media.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [MediaController, ArticlesMediaController],
  providers: [CloudinaryProvider, CloudinaryService, MediaService],
  exports: [MediaService, CloudinaryService],
})
export class MediaModule {}
