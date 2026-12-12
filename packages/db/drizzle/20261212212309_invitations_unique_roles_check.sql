DROP INDEX "invitations_email_idx";--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_email_unique" UNIQUE("email");--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_role_check" CHECK (role in ('SUPERADMIN', 'ADMIN'));--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_role_check" CHECK (role in ('SUPERADMIN', 'ADMIN'));