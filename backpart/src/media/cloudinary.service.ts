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

@Injectable()
export class CloudinaryService {
  constructor(
    @Inject('CLOUDINARY')
    private readonly cloudinary: typeof Cloudinary,
  ) {}

  async uploadImage(
    file: Express.Multer.File,
  ): Promise<CloudinaryUploadResult> {
    return this.upload(file, 'image');
  }

  async uploadVideo(
    file: Express.Multer.File,
  ): Promise<CloudinaryUploadResult> {
    return this.upload(file, 'video');
  }

  private async upload(
    file: Express.Multer.File,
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
