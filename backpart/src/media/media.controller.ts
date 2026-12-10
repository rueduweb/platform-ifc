import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { CloudinaryService } from './cloudinary.service';

@Controller('medias')
export class MediaController {
  constructor(private readonly cloudinaryService: CloudinaryService) {}

  @Post('upload/image')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: {
        fileSize: 50 * 1024 * 1024, // 50 MB
      },
    }),
  )
  uploadImage(@UploadedFile() file: Express.Multer.File) {
    this.validateFile(file, ['image/jpeg', 'image/png', 'image/webp']);

    return this.cloudinaryService.uploadImage(file);
  }

  @Post('upload/video')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: {
        fileSize: 50 * 1024 * 1024, // 50 MB
      },
    }),
  )
  uploadVideo(@UploadedFile() file: Express.Multer.File) {
    console.log('MIME TYPE:', file?.mimetype);
    console.log('ORIGINAL NAME:', file?.originalname);
    this.validateFile(file, ['video/mp4', 'video/webm']);

    return this.cloudinaryService.uploadVideo(file);
  }

  private validateFile(
    file: Express.Multer.File | undefined,
    allowedMimeTypes: string[],
  ): void {
    if (!file) {
      throw new BadRequestException('Aucun fichier reçu.');
    }

    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Format de fichier non autorisé.');
    }
  }
}
