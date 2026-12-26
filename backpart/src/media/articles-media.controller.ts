import {
  Controller,
  Post,
  Param,
  ParseIntPipe,
  UploadedFile,
  UseInterceptors,
  UseGuards,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import { Role } from '@prisma/client';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import type { RequestWithUser } from 'src/auth/interfaces/request-with-user.interface';

import { Request } from '@nestjs/common';
import { MediaService } from './media.service';
import type { UploadedMediaFile } from './cloudinary.service';

@Controller('articles/:articleId/media')
export class ArticlesMediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.USER, Role.ADMIN)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 50 * 1024 * 1024,
      },
    }),
  )
  upload(
    @Param('articleId', ParseIntPipe) articleId: number,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({
            maxSize: 50 * 1024 * 1024,
          }),
          new FileTypeValidator({
            fileType:
              /^(image\/(png|jpeg|webp|gif)|video\/(mp4|webm|quicktime))$/,
            fallbackToMimetype: false,
          }),
        ],
      }),
    )
    file: UploadedMediaFile,
    @Request() req: RequestWithUser,
  ) {
    return this.mediaService.upload(articleId, file, req.user);
  }
}
