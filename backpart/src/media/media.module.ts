import { Module } from '@nestjs/common';
import { MediaController } from './media.controller';
import { CloudinaryService } from './cloudinary.service';
import { CloudinaryProvider } from './providers/cloudinary.provider';

@Module({
  controllers: [MediaController],
  providers: [CloudinaryProvider, CloudinaryService],
  exports: [CloudinaryService],
})
export class MediaModule {}
