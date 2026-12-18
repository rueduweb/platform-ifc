-- AddCheckConstraints
ALTER TABLE "cloudinary_cleanup_jobs"
ADD CONSTRAINT "cloudinary_cleanup_jobs_attempts_check"
CHECK ("attempts" >= 0);

ALTER TABLE "cloudinary_cleanup_jobs"
ADD CONSTRAINT "cloudinary_cleanup_jobs_max_attempts_check"
CHECK ("maxAttempts" > 0);

ALTER TABLE "cloudinary_cleanup_jobs"
ADD CONSTRAINT "cloudinary_cleanup_jobs_attempts_limit_check"
CHECK ("attempts" <= "maxAttempts");