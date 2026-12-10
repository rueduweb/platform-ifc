
import { min, required, schema } from '@angular/forms/signals';

export type ArticleMediaType = 'IMAGE' | 'VIDEO';

export type ArticleMedia = {
  publicId: string;
  url: string;
  type: ArticleMediaType;
  format: string;
  size: number;
  width?: number;
  height?: number;
};

export type Article = {
  id: number;
  title: string;
  description: string;
  content: string;
  authorId: number;
  media: ArticleMedia | null;
};

export type ArticlesState = {
  articles: Article[];
  selectedId: number | null;
  loading: boolean;
  error: string | null;
};

export type ArticleApiResponse = Omit<Article, 'media'> & {
  mediaUrl: string | null;
  mediaType: ArticleMediaType | null;
  mediaPublicId: string | null;
  mediaFormat: string | null;
  mediaSize: number | null;
  mediaWidth: number | null;
  mediaHeight: number | null;
};

export type AddArticleItem = Omit<Article, 'id'>;

export type UpdateArticleItem = Omit<Article, 'id' | 'media'> & {
  id: number;
  media?: ArticleMedia | null;
  removeMedia?: boolean;
};

export const prepareEmptyArticle = (): AddArticleItem => ({
  title: '',
  description: '',
  content: '',
  authorId: 0,
  media: null
});

export const articleSchema = schema<AddArticleItem>(schema => {
  required(schema.title, { message: 'Le titre est obligatoire.' });
  required(schema.description, { message: 'La description est obligatoire.' });
  required(schema.content, { message: 'Le contenu est obligatoire.' });
  required(schema.authorId, { message: 'Veuillez choisir un auteur.' });
  min(schema.authorId, 1, { message: 'L\'id doit être supérieur à 0.' });
});
