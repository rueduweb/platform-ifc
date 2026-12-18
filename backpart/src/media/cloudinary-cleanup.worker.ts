import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CloudinaryService } from './cloudinary.service';

export type CleanupJob = {
  id: number;
  publicId: string;
  resourceType: 'image' | 'video';
  status: string;
  attempts: number;
  maxAttempts: number;
  recoveries: number;
  maxRecoveries: number;
  nextAttemptAt: Date;
  lockedAt: Date | null;
  lockToken: string | null;
  lastError: string | null;
};

@Injectable()
export class CloudinaryCleanupWorker {
  private readonly logger = new Logger(CloudinaryCleanupWorker.name);
  private readonly LOCK_DURATION_MS = 5 * 60 * 1000;
  private readonly HEARTBEAT_INTERVAL_MS: number;

  constructor(
    private readonly databaseService: DatabaseService,
    private readonly cloudinaryService: CloudinaryService,
  ) {
    this.HEARTBEAT_INTERVAL_MS =
      Number(process.env.CLOUDINARY_HEARTBEAT_INTERVAL_MS) || 2 * 60 * 1000;
  }

  // TODO: Déclencher le traitement de tâches de la file Cloudinary toutes les 5s.
  // avec cloudinary-cleanup.scheduler.ts

  async claimNextJob(): Promise<CleanupJob | null> {
    return this.databaseService.$transaction(
      async (tx) => {
        // 1. Marquer FAILED les traitements interrompus
        // ayant épuisé leur quota de tentatives ou de récupérations.
        await tx.$executeRaw`
          UPDATE "cloudinary_cleanup_jobs"
          SET
            "status" = 'FAILED',
            "lockedAt" = NULL,
            "lockToken" = NULL,
            "lastError" = COALESCE(
              "lastError",
              CASE
                WHEN "recoveries" >= "maxRecoveries"
                  THEN 'Nombre maximal de récupérations atteint après interruption.'
                ELSE 'Nombre maximal de tentatives atteint après interruption.'
              END
            ),
            "updatedAt" = NOW()
          WHERE
            "status" = 'PROCESSING'
            AND (
              "lockedAt" IS NULL
              OR "lockedAt" <= NOW() - INTERVAL '5 minutes'
            )
            AND (
              "attempts" >= "maxAttempts"
              OR "recoveries" >= "maxRecoveries"
            )
        `;

        // 2. Réserver atomiquement la prochaine tâche disponible.
        const jobs = await tx.$queryRaw<CleanupJob[]>`
          WITH candidate AS (
            SELECT "id"
            FROM "cloudinary_cleanup_jobs"
            WHERE
              (
                "status" = 'PENDING'
                AND "nextAttemptAt" <= NOW()
                AND "attempts" < "maxAttempts"
              )
              OR
              (
                "status" = 'PROCESSING'
                AND (
                  "lockedAt" IS NULL
                  OR "lockedAt" <= NOW() - INTERVAL '5 minutes'
                )
                AND "attempts" < "maxAttempts"
                AND "recoveries" < "maxRecoveries"
              )
            ORDER BY
              "nextAttemptAt" ASC,
              "createdAt" ASC
            FOR UPDATE SKIP LOCKED
            LIMIT 1
          )
          UPDATE "cloudinary_cleanup_jobs" AS job
          SET
            "status" = 'PROCESSING',
            "lockedAt" = NOW(),
            "lockToken" = gen_random_uuid(),
            "recoveries" = CASE
              WHEN job."status" = 'PROCESSING'
                THEN job."recoveries" + 1
              ELSE job."recoveries"
            END,
            "updatedAt" = NOW()
          FROM candidate
          WHERE job."id" = candidate."id"
          RETURNING job.*;
        `;

        return jobs[0] ?? null;
      },
      {
        maxWait: 10_000,
        timeout: 15_000,
      },
    );
  }

  async processNextJob(): Promise<boolean> {
    const job = await this.claimNextJob();

    if (!job) {
      return false;
    }

    if (!job.lockToken) {
      this.logger.error(`Tâche ${job.id} réservée sans lockToken.`);
      return true;
    }

    type LockState = 'owned' | 'lost' | 'unknown';

    const lockState: { value: LockState } = {
      value: 'owned',
    };

    let heartbeatInFlight: Promise<void> | null = null;

    const heartbeat = setInterval(() => {
      if (heartbeatInFlight || lockState.value !== 'owned') {
        return;
      }

      heartbeatInFlight = this.renewLock(job)
        .then((renewed) => {
          if (!renewed) {
            lockState.value = 'lost';
            this.logger.warn(`Verrou perdu pour la tâche ${job.id}.`);
            clearInterval(heartbeat);
          }
        })
        .catch((error: unknown) => {
          lockState.value = 'unknown';

          this.logger.error(
            `Impossible de renouveler le verrou de la tâche ${job.id}.`,
            error instanceof Error ? error.stack : String(error),
          );

          clearInterval(heartbeat);
        })
        .finally(() => {
          heartbeatInFlight = null;
        });
    }, this.HEARTBEAT_INTERVAL_MS);

    const stopHeartbeat = async (): Promise<void> => {
      clearInterval(heartbeat);
      await heartbeatInFlight;
    };

    try {
      // 1. Incrémenter le compteur avant la tentative Cloudinary.
      let attempts: number | null;

      try {
        attempts = await this.incrementAttemptIfOwned(job);
      } catch (error: unknown) {
        await stopHeartbeat();

        this.logger.error(
          `Impossible d'incrémenter les tentatives de la tâche ${job.id}.`,
          error instanceof Error ? error.stack : String(error),
        );

        // La tâche reste PROCESSING et pourra être récupérée
        // après expiration du verrou.
        return true;
      }

      if (attempts === null) {
        await stopHeartbeat();

        this.logger.warn(
          `Impossible de démarrer la tentative pour la tâche ${job.id} : verrou perdu ou limite atteinte.`,
        );

        return true;
      }

      // Vérifier que le worker possède toujours le verrou.
      if (lockState.value !== 'owned') {
        await stopHeartbeat();

        this.logger.warn(
          `Tentative annulée pour la tâche ${job.id} : verrou ${lockState.value}.`,
        );

        return true;
      }

      try {
        await this.cloudinaryService.delete(job.publicId, job.resourceType);
      } catch (error: unknown) {
        await stopHeartbeat();

        if (lockState.value !== 'owned') {
          this.logger.warn(
            `Échec de suppression après perte ou incertitude du verrou pour la tâche ${job.id}.`,
          );
          return true;
        }

        // 2. Uniquement une erreur Cloudinary déclenche le retry.
        const errorMessage =
          error instanceof Error
            ? error.message
            : 'Erreur inconnue lors du nettoyage Cloudinary.';

        const maxAttemptsReached = attempts >= job.maxAttempts;

        const delayMinutes = Math.min(2 ** (attempts - 1), 1440);

        const nextAttemptAt = new Date(Date.now() + delayMinutes * 60 * 1000);

        let updated: boolean;

        try {
          updated = await this.updateJobIfOwned(job, {
            status: maxAttemptsReached ? 'FAILED' : 'PENDING',
            nextAttemptAt,
            lastError: errorMessage,
          });
        } catch (databaseError: unknown) {
          this.logger.error(
            `Impossible de reprogrammer la tâche ${job.id} après l'échec Cloudinary.`,
            databaseError instanceof Error
              ? databaseError.stack
              : String(databaseError),
          );

          // La tâche reste PROCESSING.
          // Elle pourra être récupérée après expiration du verrou.
          return true;
        }

        if (!updated) {
          this.logger.warn(
            `Impossible de mettre à jour la tâche ${job.id} : verrou perdu.`,
          );
          return true;
        }

        this.logger.error(
          `Échec de suppression ${job.publicId} : ${errorMessage}`,
        );

        return true;
      }

      // 3. Cloudinary a supprimé le média.
      await stopHeartbeat();

      if (lockState.value !== 'owned') {
        this.logger.warn(
          `Suppression terminée, mais verrou ${lockState.value} pour la tâche ${job.id}.`,
        );
        return true;
      }

      // 4. Finalisation PostgreSQL indépendante de Cloudinary.
      let updated: boolean;

      try {
        updated = await this.updateJobIfOwned(job, {
          status: 'COMPLETED',
          completedAt: new Date(),
          lastError: null,
        });
      } catch (databaseError: unknown) {
        this.logger.error(
          `Le média ${job.publicId} a été supprimé sur Cloudinary, mais la finalisation PostgreSQL de la tâche ${job.id} a échoué.`,
          databaseError instanceof Error
            ? databaseError.stack
            : String(databaseError),
        );

        // Ne pas programmer un retry ici.
        // Le verrou expirera et la tâche sera récupérée.
        // La suppression Cloudinary est idempotente.
        return true;
      }

      if (!updated) {
        this.logger.warn(`La tâche ${job.id} n'appartient plus à ce worker.`);
        return true;
      }

      this.logger.log(`Média supprimé : ${job.publicId} (tâche ${job.id}).`);

      return true;
    } finally {
      await stopHeartbeat();
    }
  }

  private async renewLock(job: CleanupJob): Promise<boolean> {
    if (!job.lockToken) {
      return false;
    }

    const result = await this.databaseService.$executeRaw`
      UPDATE "cloudinary_cleanup_jobs"
      SET
        "lockedAt" = NOW(),
        "updatedAt" = NOW()
      WHERE
        "id" = ${job.id}
        AND "status" = 'PROCESSING'
        AND "lockToken" = ${job.lockToken}
        AND "lockedAt" > NOW() - INTERVAL '5 minutes'
    `;

    return result === 1;
  }

  private async updateJobIfOwned(
    job: CleanupJob,
    data: {
      status: 'COMPLETED' | 'PENDING' | 'FAILED';
      nextAttemptAt?: Date;
      completedAt?: Date;
      lastError?: string | null;
    },
  ): Promise<boolean> {
    if (!job.lockToken) {
      return false;
    }
    const result = await this.databaseService.$executeRaw`
      UPDATE "cloudinary_cleanup_jobs"
      SET
        "status" = ${data.status}::"CloudinaryCleanupStatus",
        "nextAttemptAt" = COALESCE(
          ${data.nextAttemptAt ?? null},
          "nextAttemptAt"
        ),
        "completedAt" = ${data.completedAt ?? null},
        "lastError" = ${data.lastError ?? null},
        "lockedAt" = NULL,
        "lockToken" = NULL,
        "updatedAt" = NOW()
      WHERE
        "id" = ${job.id}
        AND "status" = 'PROCESSING'
        AND "lockToken" = ${job.lockToken}
        AND "lockedAt" > NOW() - INTERVAL '5 minutes'
    `;

    return result === 1;
  }

  private async incrementAttemptIfOwned(
    job: CleanupJob,
  ): Promise<number | null> {
    if (!job.lockToken) {
      return null;
    }

    const result = await this.databaseService.$queryRaw<{ attempts: number }[]>`
      UPDATE "cloudinary_cleanup_jobs"
      SET
        "attempts" = "attempts" + 1,
        "updatedAt" = NOW()
      WHERE
        "id" = ${job.id}
        AND "status" = 'PROCESSING'
        AND "lockToken" = ${job.lockToken}
        AND "lockedAt" > NOW() - INTERVAL '5 minutes'
        AND "attempts" < "maxAttempts"
      RETURNING "attempts";
    `;

    return result[0]?.attempts ?? null;
  }
}
