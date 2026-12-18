import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';

import { CloudinaryCleanupWorker } from './cloudinary-cleanup.worker';

@Injectable()
export class CloudinaryCleanupScheduler {
  private readonly logger = new Logger(CloudinaryCleanupScheduler.name);

  private isProcessing = false;

  constructor(private readonly cleanupWorker: CloudinaryCleanupWorker) {}

  @Interval(5000)
  async handleCleanupQueue(): Promise<void> {
    if (this.isProcessing) {
      return;
    }

    this.isProcessing = true;

    try {
      await this.cleanupWorker.processNextJob();
    } catch (error: unknown) {
      this.logger.error(
        'Erreur lors du traitement de la file Cloudinary.',
        error instanceof Error ? error.stack : String(error),
      );
    } finally {
      this.isProcessing = false;
    }
  }
}
