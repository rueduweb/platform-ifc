import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
} from '@nestjs/common';
import {
  v2 as Cloudinary,
  UploadApiOptions,
  UploadApiResponse,
} from 'cloudinary';
import { Readable } from 'node:stream';

export type CloudinaryResourceType = 'image' | 'video';

export interface CloudinaryUploadResult {
  publicId: string;
  url: string;
  resourceType: CloudinaryResourceType;
  format: string;
  size: number;
  width?: number;
  height?: number;
}
export interface UploadedMediaFile {
  buffer: Buffer;
  size: number;
  mimetype: string;
  originalname: string;
}

@Injectable()
export class CloudinaryService {
  constructor(
    @Inject('CLOUDINARY')
    private readonly cloudinary: typeof Cloudinary,
  ) {}

  async uploadImage(file: UploadedMediaFile): Promise<CloudinaryUploadResult> {
    return this.upload(file, 'image');
  }

  async uploadVideo(file: UploadedMediaFile): Promise<CloudinaryUploadResult> {
    return this.upload(file, 'video');
  }

  async delete(
    publicId: string,
    resourceType: CloudinaryResourceType,
  ): Promise<void> {
    if (!publicId?.trim()) {
      throw new BadRequestException('Identifiant Cloudinary absent.');
    }

    try {
      const result: unknown = await this.cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType,
        invalidate: true,
      });

      if (
        typeof result !== 'object' ||
        result === null ||
        !('result' in result) ||
        typeof result.result !== 'string'
      ) {
        throw new Error('Réponse Cloudinary invalide.');
      }

      if (result.result !== 'ok' && result.result !== 'not found') {
        throw new Error(
          `Cloudinary n'a pas confirmé la suppression : ${result.result}`,
        );
      }
    } catch (error) {
      console.error('Cloudinary deletion error:', error);
      throw new Error('Échec de la suppression du média sur Cloudinary.');
    }
  }

  private async upload(
    file: UploadedMediaFile,
    resourceType: CloudinaryResourceType,
  ): Promise<CloudinaryUploadResult> {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Fichier absent ou vide.');
    }

    const options: UploadApiOptions = {
      resource_type: resourceType,
      folder: 'articles',
    };

    try {
      const result = await new Promise<UploadApiResponse>((resolve, reject) => {
        const uploadStream = this.cloudinary.uploader.upload_stream(
          options,
          (error, result) => {
            if (error) {
              reject(
                new Error(error.message || 'Échec de l’upload Cloudinary.'),
              );
              return;
            }

            if (!result) {
              reject(new Error('Cloudinary n’a retourné aucun résultat.'));
              return;
            }

            resolve(result);
          },
        );

        Readable.from([file.buffer]).pipe(uploadStream);
      });

      return {
        publicId: result.public_id,
        url: result.secure_url,
        resourceType,
        format: result.format,
        size: result.bytes,
        width: result.width,
        height: result.height,
      };
    } catch (error) {
      console.error('Cloudinary upload error:', error);
      throw new BadGatewayException(
        'Une erreur est survenue lors de l’envoi du média.',
      );
    }
  }
}
