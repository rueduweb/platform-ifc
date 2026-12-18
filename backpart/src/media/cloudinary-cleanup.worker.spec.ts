import 'dotenv/config';
import { jest } from '@jest/globals';
import { describe, beforeAll, afterAll, it, expect } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { CloudinaryCleanupWorker } from './cloudinary-cleanup.worker';
import { DatabaseService } from '../database/database.service';
import { DatabaseModule } from '../database/database.module';
import { CloudinaryService } from './cloudinary.service';
import type { CloudinaryResourceType } from './cloudinary-cleanup.service';
import type { CleanupJob } from './cloudinary-cleanup.worker';

const cloudinaryServiceMock = {
  delete: jest.fn<CloudinaryService['delete']>(),
};

process.env.CLOUDINARY_HEARTBEAT_INTERVAL_MS = '100';

describe('CloudinaryCleanupWorker - heartbeat', () => {
  let module: TestingModule;
  let worker: CloudinaryCleanupWorker;
  let database: DatabaseService;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [DatabaseModule],
      providers: [
        CloudinaryCleanupWorker,
        {
          provide: CloudinaryService,
          useValue: cloudinaryServiceMock,
        },
      ],
    }).compile();

    await module.init();

    worker = module.get(CloudinaryCleanupWorker);
    database = module.get(DatabaseService);
  });

  afterAll(async () => {
    await module.close();
  });

  it('renouvelle le verrou pendant le traitement d’une tâche', async () => {
    const createdJob = await database.cloudinaryCleanupJob.create({
      data: {
        publicId: 'test/cleanup-worker-heartbeat',
        resourceType: 'image',
        status: 'PROCESSING',
        attempts: 1,
        maxAttempts: 10,
        nextAttemptAt: new Date(),
        lockedAt: new Date(),
        lockToken: '00000000-0000-4000-8000-000000000001',
      },
    });

    const claimSpy = jest.spyOn(worker, 'claimNextJob').mockResolvedValue({
      ...createdJob,
      status: 'PROCESSING',
    });

    cloudinaryServiceMock.delete.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 350));

      const updatedJob = await database.cloudinaryCleanupJob.findUnique({
        where: { id: createdJob.id },
      });

      expect(updatedJob).not.toBeNull();
      expect(updatedJob!.lockedAt).not.toBeNull();

      expect(updatedJob!.lockedAt!.getTime()).toBeGreaterThan(
        createdJob.lockedAt!.getTime(),
      );
    });

    try {
      const processed = await worker.processNextJob();

      expect(processed).toBe(true);
      expect(cloudinaryServiceMock.delete).toHaveBeenCalledWith(
        createdJob.publicId,
        'image',
      );
    } finally {
      claimSpy.mockRestore();
      cloudinaryServiceMock.delete.mockReset();

      await database.cloudinaryCleanupJob.deleteMany({
        where: { id: createdJob.id },
      });
    }
  });
  it('récupère une tâche dont le verrou a expiré', async () => {
    const expiredAt = new Date(Date.now() - 6 * 60 * 1000);

    const initialLockToken = '00000000-0000-4000-8000-000000000001';

    // Création d'une tâche de test déjà en cours,
    // avec un verrou expiré depuis 6 minutes.
    const jobData = {
      publicId: 'test/cleanup-worker-retry',
      resourceType: 'image',
      status: 'PROCESSING',
      attempts: 1,
      maxAttempts: 10,
      nextAttemptAt: new Date('2000-01-01T00:00:00.000Z'),
      lockedAt: expiredAt,
      lockToken: initialLockToken,
    } satisfies {
      publicId: string;
      resourceType: CloudinaryResourceType;
      status: 'PROCESSING';
      attempts: number;
      maxAttempts: number;
      nextAttemptAt: Date;
      lockedAt: Date;
      lockToken: string;
    };

    const createdJob = await database.cloudinaryCleanupJob.create({
      data: jobData,
    });

    try {
      const recoveredJob = await worker.claimNextJob();

      expect(recoveredJob).not.toBeNull();

      if (!recoveredJob) return;

      // Vérifie que c'est bien notre tâche qui a été récupérée.
      expect(recoveredJob.id).toBe(createdJob.id);

      // Le statut reste PROCESSING.
      expect(recoveredJob.status).toBe('PROCESSING');

      // Les compteurs sont indépendants.
      expect(recoveredJob.attempts).toBe(1);
      expect(recoveredJob.recoveries).toBe(1);

      // Un nouveau verrou a été généré.
      expect(recoveredJob.lockToken).toBeTruthy();
      expect(recoveredJob.lockToken).not.toBe(initialLockToken);

      // La date du verrou a été actualisée.
      expect(recoveredJob.lockedAt).not.toBeNull();

      expect(recoveredJob.lockedAt!.getTime()).toBeGreaterThan(
        expiredAt.getTime(),
      );
    } finally {
      // Suppression de la tâche de test, même si une assertion échoue.
      await database.cloudinaryCleanupJob.deleteMany({
        where: {
          id: createdJob.id,
        },
      });
    }
  });
  it('marque FAILED une tâche expirée ayant atteint le maximum de tentatives', async () => {
    const expiredAt = new Date(Date.now() - 6 * 60 * 1000);

    const initialLockToken = '00000000-0000-4000-8000-000000000002';

    const createdJob = await database.cloudinaryCleanupJob.create({
      data: {
        publicId: 'test/cleanup-worker-max-attempts',
        resourceType: 'image',
        status: 'PROCESSING',
        attempts: 10,
        maxAttempts: 10,
        nextAttemptAt: new Date('2000-01-01T00:00:00.000Z'),
        lockedAt: expiredAt,
        lockToken: initialLockToken,
      },
    });

    try {
      // Déclenche le traitement de récupération.
      // Aucune suppression Cloudinary n'est exécutée.
      const recoveredJob = await worker.claimNextJob();

      // La tâche épuisée ne doit pas être récupérée.
      expect(recoveredJob?.id).not.toBe(createdJob.id);

      // Vérifie son état directement en base.
      const updatedJob = await database.cloudinaryCleanupJob.findUnique({
        where: {
          id: createdJob.id,
        },
      });

      expect(updatedJob).not.toBeNull();

      if (!updatedJob) return;

      expect(updatedJob.status).toBe('FAILED');
      expect(updatedJob.attempts).toBe(10);
      expect(updatedJob.lockedAt).toBeNull();
      expect(updatedJob.lockToken).toBeNull();

      expect(updatedJob.lastError).toBe(
        'Nombre maximal de tentatives atteint après interruption.',
      );
    } finally {
      await database.cloudinaryCleanupJob.deleteMany({
        where: {
          id: createdJob.id,
        },
      });
    }
  });
  it('reprogramme une tâche après un échec Cloudinary', async () => {
    const errorMessage = 'Erreur simulée Cloudinary';

    const lockToken = '00000000-0000-4000-8000-000000000004';

    const createdJob = await database.cloudinaryCleanupJob.create({
      data: {
        publicId: 'test/cleanup-worker-retry',
        resourceType: 'image',
        status: 'PROCESSING',
        attempts: 1,
        maxAttempts: 10,
        nextAttemptAt: new Date(),
        lockedAt: new Date(),
        lockToken,
      },
    });

    const cleanupJob: CleanupJob = {
      id: createdJob.id,
      publicId: createdJob.publicId,
      resourceType: 'image',
      status: createdJob.status,
      attempts: createdJob.attempts,
      maxAttempts: createdJob.maxAttempts,
      recoveries: createdJob.recoveries,
      maxRecoveries: createdJob.maxRecoveries,
      nextAttemptAt: createdJob.nextAttemptAt,
      lockedAt: createdJob.lockedAt,
      lockToken: createdJob.lockToken,
      lastError: createdJob.lastError,
    };

    // Simule une erreur lors de la suppression Cloudinary.
    const simulatedError: Error = new Error(errorMessage);

    cloudinaryServiceMock.delete.mockRejectedValueOnce(simulatedError);

    // Simule la réservation de notre tâche précise.
    const claimSpy = jest
      .spyOn(worker, 'claimNextJob')
      .mockResolvedValue(cleanupJob);

    const beforeProcessing = Date.now();

    try {
      const processed = await worker.processNextJob();

      const afterProcessing = Date.now();

      expect(processed).toBe(true);

      // Vérifie que le service Cloudinary simulé a été appelé.
      expect(cloudinaryServiceMock.delete).toHaveBeenCalledWith(
        createdJob.publicId,
        'image',
      );

      const updatedJob = await database.cloudinaryCleanupJob.findUnique({
        where: {
          id: createdJob.id,
        },
      });

      expect(updatedJob).not.toBeNull();

      if (!updatedJob) return;

      // La tâche doit être reprogrammée.
      expect(updatedJob.status).toBe('PENDING');

      // Le nombre de tentatives reste à 1.
      expect(updatedJob.attempts).toBe(2);

      // L'erreur doit être enregistrée.
      expect(updatedJob.lastError).toBe(errorMessage);

      // Le verrou doit être libéré.
      expect(updatedJob.lockedAt).toBeNull();
      expect(updatedJob.lockToken).toBeNull();

      // Première tentative échouée : prochain essai dans 1 minute.
      const expectedDelay = 2 * 60 * 1000;

      expect(updatedJob.nextAttemptAt.getTime()).toBeGreaterThanOrEqual(
        beforeProcessing + expectedDelay,
      );

      expect(updatedJob.nextAttemptAt.getTime()).toBeLessThanOrEqual(
        afterProcessing + expectedDelay,
      );
    } finally {
      claimSpy.mockRestore();

      cloudinaryServiceMock.delete.mockReset();

      await database.cloudinaryCleanupJob.deleteMany({
        where: {
          id: createdJob.id,
        },
      });
    }
  });

  it('conserve la tâche PROCESSING si PostgreSQL échoue après une suppression Cloudinary réussie', async () => {
    const lockToken = '00000000-0000-4000-8000-000000000005';
    const databaseError = new Error('Erreur simulée PostgreSQL');

    const createdJob = await database.cloudinaryCleanupJob.create({
      data: {
        publicId: 'test/cleanup-worker-db-completion',
        resourceType: 'image',
        status: 'PROCESSING',
        attempts: 1,
        maxAttempts: 10,
        nextAttemptAt: new Date(),
        lockedAt: new Date(),
        lockToken,
      },
    });

    const cleanupJob: CleanupJob = {
      ...createdJob,
      resourceType: 'image',
      status: 'PROCESSING',
    };

    const claimSpy = jest
      .spyOn(worker, 'claimNextJob')
      .mockResolvedValue(cleanupJob);

    cloudinaryServiceMock.delete.mockResolvedValueOnce(undefined);

    const executeRawSpy = jest
      .spyOn(database, '$executeRaw')
      .mockImplementationOnce(() => {
        throw databaseError;
      });

    try {
      const processed = await worker.processNextJob();

      expect(processed).toBe(true);

      expect(cloudinaryServiceMock.delete).toHaveBeenCalledWith(
        createdJob.publicId,
        'image',
      );

      const updatedJob = await database.cloudinaryCleanupJob.findUnique({
        where: { id: createdJob.id },
      });

      expect(updatedJob).not.toBeNull();

      if (!updatedJob) return;

      expect(updatedJob.status).toBe('PROCESSING');
      expect(updatedJob.attempts).toBe(2);
      expect(updatedJob.lockToken).toBe(lockToken);
      expect(updatedJob.lockedAt).not.toBeNull();
      expect(updatedJob.completedAt).toBeNull();
    } finally {
      claimSpy.mockRestore();
      executeRawSpy.mockRestore();
      cloudinaryServiceMock.delete.mockReset();

      await database.cloudinaryCleanupJob.deleteMany({
        where: { id: createdJob.id },
      });
    }
  });

  it('conserve la tâche PROCESSING si PostgreSQL échoue pendant la programmation du retry', async () => {
    const lockToken = '00000000-0000-4000-8000-000000000006';
    const cloudinaryError = new Error('Erreur simulée Cloudinary');
    const databaseError = new Error('Erreur simulée PostgreSQL');

    const createdJob = await database.cloudinaryCleanupJob.create({
      data: {
        publicId: 'test/cleanup-worker-db-retry',
        resourceType: 'image',
        status: 'PROCESSING',
        attempts: 1,
        maxAttempts: 10,
        nextAttemptAt: new Date(),
        lockedAt: new Date(),
        lockToken,
      },
    });

    const cleanupJob: CleanupJob = {
      ...createdJob,
      resourceType: 'image',
      status: 'PROCESSING',
    };

    const claimSpy = jest
      .spyOn(worker, 'claimNextJob')
      .mockResolvedValue(cleanupJob);

    cloudinaryServiceMock.delete.mockRejectedValueOnce(cloudinaryError);

    const executeRawSpy = jest
      .spyOn(database, '$executeRaw')
      .mockImplementationOnce(() => {
        throw databaseError;
      });

    try {
      const processed = await worker.processNextJob();

      expect(processed).toBe(true);

      expect(cloudinaryServiceMock.delete).toHaveBeenCalledWith(
        createdJob.publicId,
        'image',
      );

      const updatedJob = await database.cloudinaryCleanupJob.findUnique({
        where: { id: createdJob.id },
      });

      expect(updatedJob).not.toBeNull();

      if (!updatedJob) return;

      expect(updatedJob.status).toBe('PROCESSING');
      expect(updatedJob.attempts).toBe(2);
      expect(updatedJob.lockToken).toBe(lockToken);
      expect(updatedJob.lockedAt).not.toBeNull();
      expect(updatedJob.lastError).toBeNull();
    } finally {
      claimSpy.mockRestore();
      executeRawSpy.mockRestore();
      cloudinaryServiceMock.delete.mockReset();

      await database.cloudinaryCleanupJob.deleteMany({
        where: { id: createdJob.id },
      });
    }
  });
});
