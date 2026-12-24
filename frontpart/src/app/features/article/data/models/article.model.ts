import { min, required, schema } from '@angular/forms/signals';
import type { Media } from '../../../media/data/models/media.model';

/**
 * Fichier sélectionné dans le formulaire,
 * mais pas encore envoyé au backend.
 */
export type SelectedMediaFile = {
  file: File;
  type: Media;
  previewUrl: string;
};

/**
 * Auteur renvoyé avec l'article par le backend.
 */
export type ArticleAuthor = {
  id: number;
  username: string;
  email: string;
  role: string;
};

/**
 * Article renvoyé par l'API.
 */
export type Article = {
  id: number;
  title: string;
  description: string;
  content: string;
  authorId: number;
  medias: Media[];
  author: ArticleAuthor;
  createdAt: string;
  updatedAt: string;
};

/**
 * État du store Articles.
 */
export type ArticlesState = {
  articles: Article[];
  selectedId: number | null;
  loading: boolean;
  error: string | null;
};

/**
 * Données nécessaires à la création d'un article.
 * Les médias seront envoyés séparément.
 */
export type AddArticleItem = {
  title: string;
  description: string;
  content: string;
  authorId: number;
};

/**
 * Données nécessaires à la modification d'un article.
 * L'identifiant est conservé dans le type.
 */
export type UpdateArticleItem = {
  id: number;
  title?: string;
  description?: string;
  content?: string;
};

/**
 * Préparation d'un formulaire vide.
 */
export const prepareEmptyArticle = (): AddArticleItem => ({
  title: '',
  description: '',
  content: '',
  authorId: 0,
});

/**
 * Validation du formulaire Article.
 */
export const articleSchema = schema<AddArticleItem>(schema => {
  required(schema.title, {
    message: 'Le titre est obligatoire.',
  });

  required(schema.description, {
    message: 'La description est obligatoire.',
  });

  required(schema.content, {
    message: 'Le contenu est obligatoire.',
  });

  required(schema.authorId, {
    message: 'Veuillez choisir un auteur.',
  });

  min(schema.authorId, 1, {
    message: "L'id doit être supérieur à 0.",
  });
});
