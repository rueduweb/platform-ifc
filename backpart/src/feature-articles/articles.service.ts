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

@Injectable()
export class ArticlesService {
  constructor(private readonly databaseService: DatabaseService) {}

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
    await this.findOne(id);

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

    return this.databaseService.article.update({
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
  }

  async remove(id: number): Promise<Article> {
    const article = await this.databaseService.article.findUnique({
      where: { id },
    });
    if (!article) {
      throw new NotFoundException('Article not found.');
    }
    return await this.databaseService.article.delete({
      where: { id },
    });
  }
}
