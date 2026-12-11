import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export type CloudinaryResourceType = 'image' | 'video';

@Injectable()
export class CloudinaryCleanupService {
  async enqueue(
    tx: Prisma.TransactionClient,
    publicId: string,
    resourceType: CloudinaryResourceType,
  ): Promise<void> {
    await tx.cloudinaryCleanupJob.create({
      data: {
        publicId,
        resourceType,
      },
    });
  }
}
