import { Injectable, NotFoundException } from '@nestjs/common';

import { Role } from '@prisma/client';

import { DatabaseService } from 'src/database/database.service';
import { CloudinaryService } from 'src/media/cloudinary.service';

import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { Article } from './entities/article.entity';

import type { RequestWithUser } from 'src/auth/interfaces/request-with-user.interface';

@Injectable()
export class ArticlesService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  /**
   * Créer un article.
   * Les médias seront ajoutés séparément via MediaService.
   */
  async create(
    createArticleDto: CreateArticleDto,
    user: RequestWithUser['user'],
  ): Promise<Article> {
    const authorId =
      user.role === Role.ADMIN ? createArticleDto.authorId : user.id;

    return this.databaseService.article.create({
      data: {
        title: createArticleDto.title,
        description: createArticleDto.description,
        content: createArticleDto.content,
        authorId,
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
        medias: true,
      },
    });
  }

  /**
   * Récupérer tous les articles avec leurs médias.
   */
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
        medias: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * Récupérer un article par son identifiant.
   */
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
        medias: true,
      },
    });

    if (!article) {
      throw new NotFoundException('Article not found.');
    }

    return article;
  }

  /**
   * Modifier les informations d'un article.
   * La gestion des médias reste indépendante.
   */
  async update(id: number, updateArticleDto: UpdateArticleDto) {
    const article = await this.databaseService.article.findUnique({
      where: { id },
    });

    if (!article) {
      throw new NotFoundException('Article not found.');
    }

    return this.databaseService.article.update({
      where: { id },
      data: {
        ...updateArticleDto,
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
        medias: true,
      },
    });
  }

  /**
   * Supprimer un article et ses médias.
   */
  async remove(id: number): Promise<Article> {
    const article = await this.databaseService.article.findUnique({
      where: { id },
      include: {
        medias: true,
      },
    });

    if (!article) {
      throw new NotFoundException('Article not found.');
    }

    // Supprimer d'abord les fichiers sur Cloudinary.
    for (const media of article.medias) {
      if (!media.public_id) {
        continue;
      }

      if (media.type !== 'image' && media.type !== 'video') {
        throw new Error(`Type de média non reconnu pour le média ${media.id}.`);
      }

      await this.cloudinaryService.delete(media.public_id, media.type);
    }

    // Supprimer ensuite l'article.
    // La relation onDelete: Cascade supprime les lignes Media.
    return this.databaseService.article.delete({
      where: { id },
    });
  }
}
