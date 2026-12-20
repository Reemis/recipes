CREATE TABLE "foods" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"name" text NOT NULL,
	"food_group" text DEFAULT 'other' NOT NULL,
	"is_staple" boolean DEFAULT false NOT NULL,
	"grams_per_100_ml" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "foods_group_check" CHECK (food_group in ('vegetable', 'fruit', 'meat', 'seafood', 'dairy', 'grain', 'legume', 'nut', 'spice', 'oil', 'sweetener', 'beverage', 'other')),
	CONSTRAINT "foods_grams_check" CHECK ("foods"."grams_per_100_ml" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "foods_name_unique" ON "foods" USING btree (lower("name"));--> statement-breakpoint
-- Základní suroviny s vahou 100 ml, medián z českých převodních tabulek pro hrnek 250 ml.
INSERT INTO "foods" ("name", "food_group", "grams_per_100_ml") VALUES
	('Hladká mouka', 'grain', 54),
	('Polohrubá mouka', 'grain', 58),
	('Hrubá mouka', 'grain', 64),
	('Krupice', 'grain', 68),
	('Škrob', 'grain', 54),
	('Strouhanka', 'grain', 46),
	('Ovesné vločky', 'grain', 38),
	('Rýže', 'grain', 80),
	('Kakao', 'other', 36),
	('Cukr', 'sweetener', 84),
	('Moučkový cukr', 'sweetener', 50),
	('Třtinový cukr', 'sweetener', 80),
	('Med', 'sweetener', 140),
	('Máslo', 'dairy', 94),
	('Olej', 'oil', 92),
	('Olivový olej', 'oil', 92);
