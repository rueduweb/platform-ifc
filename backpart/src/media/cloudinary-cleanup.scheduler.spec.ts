import { jest } from '@jest/globals';
import { describe, beforeEach, it, expect } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';

jest.mock('@nestjs/schedule', () => ({
  Interval: () => () => undefined,
}));

import { CloudinaryCleanupScheduler } from './cloudinary-cleanup.scheduler';
import { CloudinaryCleanupWorker } from './cloudinary-cleanup.worker';

describe('CloudinaryCleanupScheduler', () => {
  let module: TestingModule;
  let scheduler: CloudinaryCleanupScheduler;

  const cleanupWorkerMock = {
    processNextJob: jest.fn<CloudinaryCleanupWorker['processNextJob']>(),
  };

  beforeEach(async () => {
    cleanupWorkerMock.processNextJob.mockReset();

    module = await Test.createTestingModule({
      providers: [
        CloudinaryCleanupScheduler,
        {
          provide: CloudinaryCleanupWorker,
          useValue: cleanupWorkerMock,
        },
      ],
    }).compile();

    scheduler = module.get(CloudinaryCleanupScheduler);
  });

  it('déclenche le traitement de la file Cloudinary', async () => {
    cleanupWorkerMock.processNextJob.mockResolvedValue(false);

    await scheduler.handleCleanupQueue();

    expect(cleanupWorkerMock.processNextJob).toHaveBeenCalledTimes(1);
  });

  it('ignore un deuxième déclenchement pendant un traitement en cours', async () => {
    let resolveProcessing!: (value: boolean) => void;

    cleanupWorkerMock.processNextJob.mockImplementation(
      () =>
        new Promise<boolean>((resolve) => {
          resolveProcessing = resolve;
        }),
    );

    const firstExecution = scheduler.handleCleanupQueue();

    // Attend que le premier traitement démarre.
    await Promise.resolve();

    // Déclenche une deuxième exécution pendant le traitement.
    await scheduler.handleCleanupQueue();

    expect(cleanupWorkerMock.processNextJob).toHaveBeenCalledTimes(1);

    // Termine le premier traitement.
    resolveProcessing(false);
    await firstExecution;
  });

  it('permet de nouveaux déclenchements après une erreur du worker', async () => {
    cleanupWorkerMock.processNextJob
      .mockRejectedValueOnce(new Error('Erreur simulée'))
      .mockResolvedValueOnce(false);

    // Premier déclenchement : le worker échoue.
    await scheduler.handleCleanupQueue();

    expect(cleanupWorkerMock.processNextJob).toHaveBeenCalledTimes(1);

    // Deuxième déclenchement : le traitement doit pouvoir reprendre.
    await scheduler.handleCleanupQueue();

    expect(cleanupWorkerMock.processNextJob).toHaveBeenCalledTimes(2);
  });
});
