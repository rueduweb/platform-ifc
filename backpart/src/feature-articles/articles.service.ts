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
//import { CloudinaryService } from 'src/media/cloudinary.service';
import { CloudinaryCleanupService } from 'src/media/cloudinary-cleanup.service';
@Injectable()
export class ArticlesService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly cloudinaryCleanupService: CloudinaryCleanupService,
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
    return this.databaseService.$transaction(async (tx) => {
      // 1. Récupérer l'article et ses anciennes métadonnées.
      const previousArticle = await tx.article.findUnique({
        where: { id },
      });

      if (!previousArticle) {
        throw new NotFoundException('Article not found.');
      }

      const { media, removeMedia, ...articleData } = updateArticleDto;

      if (media && removeMedia) {
        throw new BadRequestException(
          'Impossible de remplacer et de supprimer le média simultanément.',
        );
      }

      // 2. Préparer les nouvelles métadonnées média.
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

      // 3. Mettre à jour l'article.
      const updatedArticle = await tx.article.update({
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

      // 4. Déterminer si l'ancien média doit être supprimé.
      const oldPublicId = previousArticle.mediaPublicId;
      const oldMediaType = previousArticle.mediaType;

      const mediaWasChanged = removeMedia === true || media !== undefined;

      const oldMediaIsDifferent =
        oldPublicId !== updatedArticle.mediaPublicId ||
        oldMediaType !== updatedArticle.mediaType;

      // 5. Enregistrer la tâche de nettoyage dans la transaction.
      if (
        mediaWasChanged &&
        oldPublicId &&
        oldMediaType &&
        oldMediaIsDifferent
      ) {
        const resourceType = oldMediaType === 'IMAGE' ? 'image' : 'video';

        await this.cloudinaryCleanupService.enqueue(
          tx,
          oldPublicId,
          resourceType,
        );
      }

      return updatedArticle;
    });
  }

  async remove(id: number): Promise<Article> {
    return this.databaseService.$transaction(async (tx) => {
      // 1. Récupérer l'article et ses métadonnées.
      const article = await tx.article.findUnique({
        where: { id },
      });

      if (!article) {
        throw new NotFoundException('Article not found.');
      }

      // 2. Supprimer l'article.
      const deletedArticle = await tx.article.delete({
        where: { id },
      });

      // 3. Enregistrer la tâche de nettoyage.
      if (article.mediaPublicId && article.mediaType) {
        const resourceType = article.mediaType === 'IMAGE' ? 'image' : 'video';

        await this.cloudinaryCleanupService.enqueue(
          tx,
          article.mediaPublicId,
          resourceType,
        );
      }

      return deletedArticle;
    });
  }
}
