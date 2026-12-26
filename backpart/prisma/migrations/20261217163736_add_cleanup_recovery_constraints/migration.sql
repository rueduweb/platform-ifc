-- AddCheckConstraints
ALTER TABLE "cloudinary_cleanup_jobs"
ADD CONSTRAINT "cloudinary_cleanup_jobs_recoveries_check"
CHECK ("recoveries" >= 0);

ALTER TABLE "cloudinary_cleanup_jobs"
ADD CONSTRAINT "cloudinary_cleanup_jobs_max_recoveries_check"
CHECK ("maxRecoveries" > 0);

ALTER TABLE "cloudinary_cleanup_jobs"
ADD CONSTRAINT "cloudinary_cleanup_jobs_recoveries_limit_check"
CHECK ("recoveries" <= "maxRecoveries");