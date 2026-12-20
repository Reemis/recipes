ALTER TABLE "users" ADD COLUMN "pending_email" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "email_change_requested_at" timestamp with time zone;--> statement-breakpoint
-- Účty vznikají jen z pozvánky (odkaz poslaný na e-mail) nebo skriptem správce, adresa je ověřená.
-- Změna e-mailu potvrzení ze současné adresy vyžaduje.
UPDATE "users" SET "email_verified" = true;