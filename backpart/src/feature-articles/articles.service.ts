import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Article } from './entities/article.entity';
import { DatabaseService } from 'src/database/database.service';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { Role } from '@prisma/client';
import type { RequestWithUser } from 'src/auth/interfaces/request-with-user.interface';
import { CloudinaryService } from 'src/media/cloudinary.service';

@Injectable()
export class ArticlesService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  async create(
    createArticleDto: CreateArticleDto,
    user: RequestWithUser['user'],
  ): Promise<Article> {
    const authorId =
      user.role === Role.ADMIN ? createArticleDto.authorId : user.id;

    const { media, ...articleData } = createArticleDto;

    return this.databaseService.article.create({
      data: {
        ...articleData,
        authorId,
        mediaUrl: media?.url ?? null,
        mediaType: media?.type ?? null,
        mediaPublicId: media?.publicId ?? null,
        mediaFormat: media?.format ?? null,
        mediaSize: media?.size ?? null,
        mediaWidth: media?.width ?? null,
        mediaHeight: media?.height ?? null,
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true,
          },
        },
      },
    });
  }

  async findAll() {
    return this.databaseService.article.findMany({
      include: {
        author: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(id: number) {
    const article = await this.databaseService.article.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true,
          },
        },
      },
    });
    if (!article) {
      throw new NotFoundException('Article not found.');
    }
    return article;
  }

  async update(id: number, updateArticleDto: UpdateArticleDto) {
    const previousArticle = await this.findOne(id);

    const { media, removeMedia, ...articleData } = updateArticleDto;

    if (media && removeMedia) {
      throw new BadRequestException(
        'Impossible de remplacer et de supprimer le média simultanément.',
      );
    }

    const mediaData = removeMedia
      ? {
          mediaUrl: null,
          mediaType: null,
          mediaPublicId: null,
          mediaFormat: null,
          mediaSize: null,
          mediaWidth: null,
          mediaHeight: null,
        }
      : media
        ? {
            mediaUrl: media.url,
            mediaType: media.type,
            mediaPublicId: media.publicId,
            mediaFormat: media.format,
            mediaSize: media.size,
            mediaWidth: media.width ?? null,
            mediaHeight: media.height ?? null,
          }
        : {};

    // 2. Mettre à jour l'article dans PostgreSQL.
    const updatedArticle = await this.databaseService.article.update({
      where: { id },
      data: {
        ...articleData,
        ...mediaData,
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true,
          },
        },
      },
    });

    // 3. Supprimer l'ancien média uniquement si le média a changé.
    const oldPublicId = previousArticle.mediaPublicId;
    const oldMediaType = previousArticle.mediaType;

    const mediaWasChanged = removeMedia === true || media !== undefined;

    const oldMediaIsDifferent =
      oldPublicId !== updatedArticle.mediaPublicId ||
      oldMediaType !== updatedArticle.mediaType;

    if (mediaWasChanged && oldPublicId && oldMediaType && oldMediaIsDifferent) {
      await this.cleanupCloudinaryMedia(oldPublicId, oldMediaType);
    }

    return updatedArticle;
  }

  async remove(id: number): Promise<Article> {
    // 1. Récupérer l'article et ses métadonnées média.
    const article = await this.findOne(id);

    // 2. Supprimer l'article dans PostgreSQL.
    const deletedArticle = await this.databaseService.article.delete({
      where: { id },
    });

    // 3. Supprimer le média Cloudinary après la suppression en base.
    if (article.mediaPublicId && article.mediaType) {
      await this.cleanupCloudinaryMedia(
        article.mediaPublicId,
        article.mediaType,
      );
    }

    return deletedArticle;
  }

  // Nouvelle méthode privée
  private async cleanupCloudinaryMedia(
    publicId: string,
    mediaType: 'IMAGE' | 'VIDEO',
  ): Promise<void> {
    const resourceType = mediaType === 'IMAGE' ? 'image' : 'video';

    try {
      await this.cloudinaryService.delete(publicId, resourceType);

      console.log(`Média Cloudinary supprimé : ${publicId}`);
    } catch (error) {
      console.error(
        `Impossible de supprimer le média Cloudinary ${publicId} :`,
        error,
      );
    }
  }
}
