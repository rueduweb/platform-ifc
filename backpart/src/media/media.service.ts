import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

import { Role } from '@prisma/client';

import { DatabaseService } from 'src/database/database.service';
import { CloudinaryService } from './cloudinary.service';
import type { RequestWithUser } from 'src/auth/interfaces/request-with-user.interface';

@Injectable()
export class MediaService {
  constructor(
    private readonly database: DatabaseService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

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
