/**
 * Types de médias acceptés par le backend.
 */
export type MediaType = 'image' | 'video';

/**
 * Média enregistré en base de données.
 * Correspond à la réponse NestJS / Prisma.
 */
export type Media = {
  id: string;
  public_id: string | null;
  type: MediaType;
  size: number;
  url: string;
  articleId: number;
  createdAt: string;
};

/**
 * Fichier sélectionné localement dans un formulaire.
 */
export type SelectedMediaFile = {
  file: File;
  type: MediaType;
  previewUrl: string;
};

/**
 * La réponse d'un upload est un média enregistré.
 */
export type UploadedMedia = Media;
