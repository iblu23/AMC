CREATE TABLE "local_seo_manual_selection_queue" (
	"id" serial PRIMARY KEY NOT NULL,
	"selection_type" varchar(50) NOT NULL,
	"staff_id" integer,
	"procedure_id" integer,
	"entity_type" varchar(50),
	"entity_id" integer,
	"location_id" integer NOT NULL,
	"status" varchar(50) DEFAULT 'pending' NOT NULL,
	"doctor_confirmed" integer DEFAULT 0 NOT NULL,
	"procedure_confirmed" integer DEFAULT 0 NOT NULL,
	"location_confirmed" integer DEFAULT 0 NOT NULL,
	"generation_attempts" integer DEFAULT 0 NOT NULL,
	"generated_content_location_id" integer,
	"generated_dplp_id" integer,
	"last_error" text,
	"selected_by" integer,
	"confirmed_at" timestamp,
	"generated_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "local_seo_manual_selection_queue" ADD CONSTRAINT "local_seo_manual_selection_queue_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "local_seo_manual_selection_queue" ADD CONSTRAINT "local_seo_manual_selection_queue_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "local_seo_manual_selection_queue" ADD CONSTRAINT "local_seo_manual_selection_queue_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "local_seo_manual_selection_queue" ADD CONSTRAINT "local_seo_manual_selection_queue_generated_content_location_id_content_locations_id_fk" FOREIGN KEY ("generated_content_location_id") REFERENCES "public"."content_locations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "local_seo_manual_selection_queue" ADD CONSTRAINT "local_seo_manual_selection_queue_generated_dplp_id_doctor_procedure_landing_pages_id_fk" FOREIGN KEY ("generated_dplp_id") REFERENCES "public"."doctor_procedure_landing_pages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "local_seo_manual_selection_queue" ADD CONSTRAINT "local_seo_manual_selection_queue_selected_by_admin_users_id_fk" FOREIGN KEY ("selected_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "local_seo_queue_status_idx" ON "local_seo_manual_selection_queue" USING btree ("status");--> statement-breakpoint
CREATE INDEX "local_seo_queue_type_idx" ON "local_seo_manual_selection_queue" USING btree ("selection_type");--> statement-breakpoint
CREATE INDEX "local_seo_queue_staff_idx" ON "local_seo_manual_selection_queue" USING btree ("staff_id");--> statement-breakpoint
CREATE INDEX "local_seo_queue_procedure_idx" ON "local_seo_manual_selection_queue" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX "local_seo_queue_location_idx" ON "local_seo_manual_selection_queue" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "local_seo_queue_entity_idx" ON "local_seo_manual_selection_queue" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "local_seo_queue_pending_confirmed_idx" ON "local_seo_manual_selection_queue" USING btree ("status","doctor_confirmed","procedure_confirmed","location_confirmed");--> statement-breakpoint
CREATE UNIQUE INDEX "local_seo_queue_unique_dpl_idx" ON "local_seo_manual_selection_queue" USING btree ("staff_id","procedure_id","location_id") WHERE "local_seo_manual_selection_queue"."selection_type" = 'doctor_procedure_location' AND "local_seo_manual_selection_queue"."status" IN ('pending', 'confirmed');--> statement-breakpoint
CREATE UNIQUE INDEX "local_seo_queue_unique_cl_idx" ON "local_seo_manual_selection_queue" USING btree ("entity_type","entity_id","location_id") WHERE "local_seo_manual_selection_queue"."selection_type" = 'content_location' AND "local_seo_manual_selection_queue"."entity_id" IS NOT NULL AND "local_seo_manual_selection_queue"."status" IN ('pending', 'confirmed');