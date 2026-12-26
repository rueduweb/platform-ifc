export interface MediaResponse {
  id: string;
  public_id: string | null;
  type: string;
  size: number;
  url: string;
  articleId: number;
  createdAt: Date;
}

export type ArticleResponse = {
  id: number;
  title: string;
  description: string;
  content: string;
  authorId: number;
  medias: MediaResponse[];
  author: {
    id: number;
    username: string;
    email: string;
    role: string;
  };
  createdAt: Date;
  updatedAt: Date;
};
