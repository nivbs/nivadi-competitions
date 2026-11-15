ALTER TYPE "win_type" ADD VALUE IF NOT EXISTS 'time_loss';--> statement-breakpoint
UPDATE "games" SET "win_type" = 'time_loss' WHERE "timed_out" = true;--> statement-breakpoint
UPDATE "games" SET "timed_out" = true WHERE "win_type" = 'time_loss';--> statement-breakpoint
UPDATE "games" SET "timed_out" = false WHERE "win_type" <> 'time_loss';