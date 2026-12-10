import { ArticleMediaType } from '@prisma/client';

export interface ArticleMediaResponse {
  publicId: string;
  url: string;
  type: ArticleMediaType;
  format: string;
  size: number;
  width?: number;
  height?: number;
}

export type ArticleResponse = {
  id: number;
  title: string;
  description: string;
  content: string;
  authorId: number;
  media: ArticleMediaResponse | null;
  author: {
    id: number;
    username: string;
    email: string;
    role: string;
  };
  createdAt: Date;
  updatedAt: Date;
};
