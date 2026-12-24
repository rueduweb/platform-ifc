import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';

import { fileTypeFromBuffer } from 'file-type';

import { Role } from '@prisma/client';

import { DatabaseService } from 'src/database/database.service';
import { CloudinaryService } from './cloudinary.service';
import type { RequestWithUser } from 'src/auth/interfaces/request-with-user.interface';
import type {
  UploadedMediaFile,
  CloudinaryUploadResult,
} from './cloudinary.service';
//--------- medias acceptés ---------
const ALLOWED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const;

const ALLOWED_VIDEO_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
] as const;

@Injectable()
export class MediaService {
  constructor(
    private readonly database: DatabaseService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  async upload(
    articleId: number,
    file: UploadedMediaFile,
    user: RequestWithUser['user'],
  ) {
    const article = await this.database.article.findUnique({
      where: { id: articleId },
      select: {
        id: true,
        authorId: true,
      },
    });

    if (!article) {
      throw new NotFoundException('Article introuvable.');
    }

    if (user.role !== Role.ADMIN && article.authorId !== user.id) {
      throw new ForbiddenException(
        "Vous n'avez pas l'autorisation d'ajouter un média à cet article.",
      );
    }

    if (!file?.buffer?.length) {
      throw new BadRequestException('Fichier absent ou vide.');
    }

    let uploadedMedia: CloudinaryUploadResult;

    const detectedFileType = await fileTypeFromBuffer(file.buffer);

    if (!detectedFileType) {
      throw new BadRequestException(
        'Impossible de déterminer le format réel du fichier.',
      );
    }

    if (
      (ALLOWED_IMAGE_TYPES as readonly string[]).includes(detectedFileType.mime)
    ) {
      uploadedMedia = await this.cloudinaryService.uploadImage(file);
    } else if (
      (ALLOWED_VIDEO_TYPES as readonly string[]).includes(detectedFileType.mime)
    ) {
      uploadedMedia = await this.cloudinaryService.uploadVideo(file);
    } else {
      throw new BadRequestException(
        `Format de fichier non autorisé : ${detectedFileType.mime}.`,
      );
    }

    try {
      return await this.database.media.create({
        data: {
          public_id: uploadedMedia.publicId,
          type: uploadedMedia.resourceType,
          size: uploadedMedia.size,
          url: uploadedMedia.url,
          articleId: article.id,
        },
      });
    } catch {
      try {
        await this.cloudinaryService.delete(
          uploadedMedia.publicId,
          uploadedMedia.resourceType,
        );
      } catch (cleanupError) {
        console.error(
          'Impossible de supprimer le fichier Cloudinary après échec de sauvegarde :',
          cleanupError,
        );
      }

      throw new InternalServerErrorException(
        'Le média a été envoyé, mais son enregistrement en base de données a échoué.',
      );
    }
  }

  // Récupérer tous les médias
  async findAll() {
    return this.database.media.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // Récupérer un média par son ID
  async findOne(id: string) {
    const media = await this.database.media.findUnique({
      where: { id },
    });

    if (!media) {
      throw new NotFoundException('Média introuvable.');
    }

    return media;
  }

  // Supprimer un média
  async remove(id: string, user: RequestWithUser['user']) {
    const media = await this.database.media.findUnique({
      where: { id },
      include: {
        article: {
          select: {
            authorId: true,
          },
        },
      },
    });

    if (!media) {
      throw new NotFoundException('Média introuvable.');
    }

    // Vérifier les droits de suppression
    if (user.role !== Role.ADMIN && media.article.authorId !== user.id) {
      throw new ForbiddenException(
        "Vous n'avez pas l'autorisation de supprimer ce média.",
      );
    }

    // Supprimer le fichier sur Cloudinary si nécessaire
    if (media.public_id) {
      if (media.type !== 'image' && media.type !== 'video') {
        throw new InternalServerErrorException('Type de média non reconnu.');
      }

      await this.cloudinaryService.delete(media.public_id, media.type);
    }

    // Supprimer ensuite les métadonnées en base
    return this.database.media.delete({
      where: { id },
    });
  }
}
