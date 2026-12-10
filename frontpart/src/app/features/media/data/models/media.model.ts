export type MediaType = 'IMAGE' | 'VIDEO';

export interface UploadedMedia {
  publicId: string;
  url: string;
  resourceType: 'image' | 'video';
  format: string;
  size: number;
  width?: number;
  height?: number;
}
