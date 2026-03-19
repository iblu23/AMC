CREATE TYPE "public"."ai_content_status" AS ENUM('pending', 'generating', 'review_required', 'approved', 'published', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."audit_operation" AS ENUM('create', 'read', 'update', 'delete');--> statement-breakpoint
CREATE TYPE "public"."booking_status" AS ENUM('pending', 'confirmed', 'completed', 'cancelled', 'no-show');--> statement-breakpoint
CREATE TYPE "public"."consultation_status" AS ENUM('available', 'unavailable', 'by_appointment');--> statement-breakpoint
CREATE TYPE "public"."contact_message_status" AS ENUM('new', 'read', 'archived');--> statement-breakpoint
CREATE TYPE "public"."content_entity_type" AS ENUM('procedure', 'staff', 'news', 'patient_content', 'service');--> statement-breakpoint
CREATE TYPE "public"."gdpr_data_request_status" AS ENUM('received', 'in_review', 'identity_verification_required', 'in_progress', 'completed', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."gdpr_data_request_type" AS ENUM('access', 'rectification', 'erasure', 'restriction', 'portability', 'objection', 'withdraw_consent');--> statement-breakpoint
CREATE TYPE "public"."gdpr_lawful_basis" AS ENUM('consent', 'contract', 'legal_obligation', 'vital_interests', 'public_task', 'legitimate_interests');--> statement-breakpoint
CREATE TYPE "public"."gdpr_special_category_basis" AS ENUM('explicit_consent', 'healthcare_treatment', 'public_health', 'legal_claims', 'not_applicable');--> statement-breakpoint
CREATE TYPE "public"."location_type" AS ENUM('city', 'region', 'country', 'metro_area', 'district');--> statement-breakpoint
CREATE TYPE "public"."medical_entity_type" AS ENUM('patient_profiles', 'clinic_directories', 'travel_itineraries', 'recovery_plans', 'insurance_details', 'mobility_mappings');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('unpaid', 'paid', 'refunded', 'failed');--> statement-breakpoint
CREATE TYPE "public"."price_change_type" AS ENUM('create', 'update', 'bulk_update', 'archive', 'restore', 'duplicate', 'doctor_override_create', 'doctor_override_update', 'doctor_override_delete');--> statement-breakpoint
CREATE TABLE "admin_email_verification_tokens" (
	"id" serial PRIMARY KEY NOT NULL,
	"admin_user_id" integer NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"consumed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_users" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text DEFAULT 'admin' NOT NULL,
	"is_active" integer DEFAULT 1 NOT NULL,
	"failed_login_attempts" integer DEFAULT 0 NOT NULL,
	"last_failed_login_at" timestamp,
	"locked_until" timestamp,
	"totp_enabled" integer DEFAULT 0 NOT NULL,
	"totp_secret_encrypted" text,
	"backup_codes_encrypted" text,
	"is_email_verified" integer DEFAULT 0 NOT NULL,
	"email_verified_at" timestamp,
	"last_login_ip" text,
	"last_login_fingerprint" text,
	"last_login" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_webauthn_challenges" (
	"id" serial PRIMARY KEY NOT NULL,
	"admin_user_id" integer NOT NULL,
	"challenge_type" text NOT NULL,
	"operation" text,
	"challenge" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"consumed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_webauthn_credentials" (
	"id" serial PRIMARY KEY NOT NULL,
	"admin_user_id" integer NOT NULL,
	"credential_id" text NOT NULL,
	"credential_public_key_encrypted" text NOT NULL,
	"counter" integer DEFAULT 0 NOT NULL,
	"transports" text,
	"aaguid" text,
	"attestation_format" text NOT NULL,
	"device_type" text NOT NULL,
	"backed_up" integer DEFAULT 0 NOT NULL,
	"nickname" text,
	"last_used_at" timestamp,
	"revoked_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_content_queue" (
	"id" serial PRIMARY KEY NOT NULL,
	"entity_type" "content_entity_type" NOT NULL,
	"entity_id" integer NOT NULL,
	"location_id" integer,
	"task_type" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"priority" integer DEFAULT 5 NOT NULL,
	"prompt_template" text,
	"custom_instructions" text,
	"generated_content" text,
	"generated_metadata" json,
	"error_message" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_attempt_at" timestamp,
	"processed_at" timestamp,
	"processed_by" text,
	"review_status" text,
	"reviewed_by" integer,
	"reviewed_at" timestamp,
	"review_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth_audit_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"admin_user_id" integer,
	"event_type" text NOT NULL,
	"status" text NOT NULL,
	"request_id" text,
	"ip_address" text,
	"user_agent" text,
	"detail_json" json DEFAULT '{}'::json NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"admin_user_id" integer NOT NULL,
	"refresh_token_hash" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"device_fingerprint" text,
	"expires_at" timestamp NOT NULL,
	"revoked_at" timestamp,
	"last_rotated_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" serial PRIMARY KEY NOT NULL,
	"booking_reference" text NOT NULL,
	"service_id" integer,
	"staff_id" integer,
	"customer_name" text NOT NULL,
	"customer_email" text NOT NULL,
	"customer_phone" text NOT NULL,
	"booking_date" text NOT NULL,
	"booking_time" text NOT NULL,
	"duration_minutes" integer,
	"status" text DEFAULT 'pending' NOT NULL,
	"payment_status" text DEFAULT 'unpaid' NOT NULL,
	"amount" numeric(10, 2) DEFAULT '0' NOT NULL,
	"notes" text,
	"stripe_payment_intent_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chatbot_conversations" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_message" text NOT NULL,
	"assistant_reply" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contact_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"subject" text NOT NULL,
	"message" text NOT NULL,
	"status" "contact_message_status" DEFAULT 'new' NOT NULL,
	"submission_hash" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"read_at" timestamp,
	"archived_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_location_revisions" (
	"id" serial PRIMARY KEY NOT NULL,
	"content_location_id" integer NOT NULL,
	"revision_number" integer DEFAULT 1 NOT NULL,
	"title_variant" text,
	"description_variant" text,
	"content_variant" text,
	"ai_generated_content" text,
	"canonical_url" text,
	"schema_markup" json,
	"hreflang_overrides" json,
	"is_canonical" integer DEFAULT 0,
	"is_published" integer DEFAULT 1,
	"changed_by" integer,
	"changed_by_email" text,
	"change_summary" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_locations" (
	"id" serial PRIMARY KEY NOT NULL,
	"entity_type" "content_entity_type" NOT NULL,
	"entity_id" integer NOT NULL,
	"location_id" integer NOT NULL,
	"title_variant" text,
	"description_variant" text,
	"content_variant" text,
	"ai_generated_content" text,
	"ai_content_status" "ai_content_status" DEFAULT 'pending',
	"ai_generated_at" timestamp,
	"ai_reviewed_at" timestamp,
	"ai_reviewed_by" integer,
	"local_testimonial_ids" json,
	"canonical_url" text,
	"is_canonical" integer DEFAULT 0 NOT NULL,
	"hreflang_overrides" json,
	"og_title" text,
	"og_description" text,
	"og_image_url" text,
	"og_image_alt" text,
	"twitter_title" text,
	"twitter_description" text,
	"twitter_image_url" text,
	"focus_keywords" text,
	"robots_directives" text DEFAULT 'index, follow',
	"h1_override" text,
	"image_alt" text,
	"page_views" integer DEFAULT 0,
	"last_viewed_at" timestamp,
	"schema_markup" json,
	"is_published" integer DEFAULT 1 NOT NULL,
	"published_at" timestamp,
	"published_by" integer,
	"is_deleted" integer DEFAULT 0 NOT NULL,
	"deleted_at" timestamp,
	"deleted_by" integer,
	"last_edited_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_translations" (
	"id" serial PRIMARY KEY NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" integer NOT NULL,
	"lang" text NOT NULL,
	"locale" text DEFAULT 'und' NOT NULL,
	"field_name" text NOT NULL,
	"value" text,
	"auto_translated" integer DEFAULT 0 NOT NULL,
	"human_verified" integer DEFAULT 0 NOT NULL,
	"source_lang" text,
	"source_locale" text,
	"source_value" text,
	"translation_provider" text,
	"translation_engine" text,
	"translation_confidence" integer,
	"linguistic_score" integer,
	"cultural_score" integer,
	"validation_status" text DEFAULT 'pending' NOT NULL,
	"validation_issues" text,
	"verification_notes" text,
	"verified_at" timestamp,
	"verified_by" integer,
	"slug" text,
	"slug_encoded" text,
	"is_rtl" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "currency_display_preferences" (
	"id" serial PRIMARY KEY NOT NULL,
	"admin_user_id" integer,
	"visitor_token" text,
	"preferred_currency" varchar(3) DEFAULT 'PLN' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "currency_exchanges" (
	"id" serial PRIMARY KEY NOT NULL,
	"waypoint_id" integer NOT NULL,
	"base_currency" varchar(3) NOT NULL,
	"quote_currency" varchar(3) NOT NULL,
	"rate_value" numeric(14, 6) NOT NULL,
	"spread_bps" integer DEFAULT 0 NOT NULL,
	"valid_from" timestamp DEFAULT now() NOT NULL,
	"valid_to" timestamp,
	"source_ledger" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "doctor_procedure_prices" (
	"id" serial PRIMARY KEY NOT NULL,
	"procedure_id" integer NOT NULL,
	"staff_id" integer NOT NULL,
	"price" numeric(10, 2) NOT NULL,
	"price_text" text,
	"pricing_config" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "duplicate_content_groups" (
	"id" serial PRIMARY KEY NOT NULL,
	"group_hash" text NOT NULL,
	"similarity_score" numeric(5, 2) NOT NULL,
	"canonical_url" text NOT NULL,
	"canonical_entity_type" "content_entity_type" NOT NULL,
	"canonical_entity_id" integer NOT NULL,
	"canonical_location_id" integer,
	"duplicate_urls" json NOT NULL,
	"analysis_method" text NOT NULL,
	"common_content" text,
	"detected_at" timestamp DEFAULT now() NOT NULL,
	"resolved_at" timestamp,
	"resolution" text,
	"reviewed_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exchange_rate_audit_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"base_currency" varchar(3) DEFAULT 'PLN' NOT NULL,
	"target_currency" varchar(3) NOT NULL,
	"previous_rate" numeric(14, 6),
	"next_rate" numeric(14, 6),
	"previous_margin_bps" integer,
	"next_margin_bps" integer,
	"source" text DEFAULT 'manual' NOT NULL,
	"reason" text,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exchange_rate_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"base_currency" varchar(3) DEFAULT 'PLN' NOT NULL,
	"target_currency" varchar(3) NOT NULL,
	"margin_bps" integer DEFAULT 0 NOT NULL,
	"rounding_mode" text DEFAULT 'HALF_UP' NOT NULL,
	"rounding_increment" numeric(10, 4) DEFAULT '0.01' NOT NULL,
	"is_active" integer DEFAULT 1 NOT NULL,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exchange_rates" (
	"id" serial PRIMARY KEY NOT NULL,
	"base_currency" varchar(3) DEFAULT 'PLN' NOT NULL,
	"target_currency" varchar(3) NOT NULL,
	"rate_value" numeric(14, 6) NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL,
	"updated_by" integer,
	"fetched_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feudal_waypoints" (
	"id" serial PRIMARY KEY NOT NULL,
	"waypoint_code" text NOT NULL,
	"name" text NOT NULL,
	"territory" text NOT NULL,
	"waypoint_type" text NOT NULL,
	"latitude" numeric(10, 6),
	"longitude" numeric(10, 6),
	"toll_currency" text,
	"toll_amount" numeric(12, 2),
	"permit_authority_id" integer,
	"risk_level" text DEFAULT 'low' NOT NULL,
	"metadata" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gallery_section_photos" (
	"id" serial PRIMARY KEY NOT NULL,
	"section_key" text NOT NULL,
	"url" text NOT NULL,
	"thumbnail_url" text,
	"original_name" text,
	"original_url" text,
	"webp_url" text,
	"avif_url" text,
	"storage_folder" text,
	"alt_text" text,
	"caption" text,
	"order_index" integer DEFAULT 0 NOT NULL,
	"size" integer,
	"mime_type" text,
	"width" integer,
	"height" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gallery_sections" (
	"id" serial PRIMARY KEY NOT NULL,
	"section_key" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"order_index" integer DEFAULT 0 NOT NULL,
	"is_active" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gdpr_data_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"request_reference" text NOT NULL,
	"request_type" "gdpr_data_request_type" NOT NULL,
	"request_status" "gdpr_data_request_status" DEFAULT 'received' NOT NULL,
	"requester_full_name" text NOT NULL,
	"requester_email" text NOT NULL,
	"requester_phone" text,
	"requester_country" text,
	"preferred_locale" varchar(8),
	"request_details" text,
	"legal_notes" text,
	"verification_token" text,
	"verification_completed_at" timestamp,
	"resolved_at" timestamp,
	"due_at" timestamp,
	"assigned_to_admin_user_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gdpr_processing_activities" (
	"id" serial PRIMARY KEY NOT NULL,
	"activity_name" text NOT NULL,
	"purpose" text NOT NULL,
	"data_categories" json NOT NULL,
	"lawful_basis" "gdpr_lawful_basis" NOT NULL,
	"special_category_basis" "gdpr_special_category_basis" DEFAULT 'not_applicable' NOT NULL,
	"retention_period" text NOT NULL,
	"processor_name" text,
	"transfer_safeguards" text,
	"security_measures" json NOT NULL,
	"dpia_required" integer DEFAULT 0 NOT NULL,
	"dpia_completed_at" timestamp,
	"dpo_reviewed_at" timestamp,
	"last_reviewed_at" timestamp,
	"is_active" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "images" (
	"id" serial PRIMARY KEY NOT NULL,
	"filename" text NOT NULL,
	"url" text NOT NULL,
	"original_name" text,
	"original_url" text,
	"webp_url" text,
	"avif_url" text,
	"storage_folder" text,
	"alt_text" text,
	"category" text,
	"size" integer,
	"mime_type" text,
	"width" integer,
	"height" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "indexation_status" (
	"id" serial PRIMARY KEY NOT NULL,
	"url" text NOT NULL,
	"url_pattern" text,
	"entity_type" "content_entity_type",
	"entity_id" integer,
	"location_id" integer,
	"is_indexed" integer,
	"last_checked_at" timestamp,
	"check_method" text,
	"gsc_impressions" integer,
	"gsc_clicks" integer,
	"gsc_position" numeric(5, 2),
	"gsc_last_updated" timestamp,
	"last_crawled_at" timestamp,
	"crawl_status" text,
	"http_status" integer,
	"has_issues" integer DEFAULT 0,
	"issues" json,
	"canonical_url" text,
	"is_canonical_correct" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "location_faqs" (
	"id" serial PRIMARY KEY NOT NULL,
	"location_id" integer NOT NULL,
	"entity_type" "content_entity_type" NOT NULL,
	"entity_id" integer NOT NULL,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"question_en" text,
	"answer_en" text,
	"question_de" text,
	"answer_de" text,
	"category" text,
	"order_index" integer DEFAULT 0 NOT NULL,
	"is_ai_generated" integer DEFAULT 0 NOT NULL,
	"ai_prompt" text,
	"speakable_text" text,
	"keywords" json,
	"is_published" integer DEFAULT 1 NOT NULL,
	"reviewed_by" integer,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "location_testimonials" (
	"id" serial PRIMARY KEY NOT NULL,
	"location_id" integer NOT NULL,
	"procedure_id" integer,
	"patient_name" text NOT NULL,
	"patient_location" text,
	"patient_photo_url" text,
	"procedure_name" text,
	"content" text NOT NULL,
	"content_en" text,
	"content_de" text,
	"rating" integer,
	"travel_distance_km" integer,
	"accommodation_used" text,
	"is_verified" integer DEFAULT 0 NOT NULL,
	"verified_by" integer,
	"verified_at" timestamp,
	"consent_obtained" integer DEFAULT 0 NOT NULL,
	"before_image_url" text,
	"after_image_url" text,
	"video_url" text,
	"is_published" integer DEFAULT 0 NOT NULL,
	"published_at" timestamp,
	"schema_markup" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "locations" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"type" "location_type" DEFAULT 'city' NOT NULL,
	"country" text NOT NULL,
	"country_code" text NOT NULL,
	"region" text,
	"region_code" text,
	"postal_code" text,
	"latitude" numeric(10, 8),
	"longitude" numeric(11, 8),
	"population" integer,
	"distance_from_clinic_km" integer,
	"is_active" integer DEFAULT 1 NOT NULL,
	"is_primary" integer DEFAULT 0 NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"meta_title" text,
	"meta_description" text,
	"seo_keywords" text,
	"parking_info" text,
	"public_transport_info" text,
	"accommodation_info" text,
	"local_insurance_partners" json,
	"nearby_landmarks" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "medieval_travel_audit_archive" (
	"id" serial PRIMARY KEY NOT NULL,
	"source_audit_id" integer NOT NULL,
	"entity_type" "medical_entity_type" NOT NULL,
	"entity_id" integer NOT NULL,
	"operation" "audit_operation" NOT NULL,
	"actor_admin_user_id" integer,
	"actor_email" text,
	"actor_role" text,
	"ip_address" text,
	"before_state" json,
	"after_state" json,
	"state_diff" json,
	"session_metadata" json,
	"occurred_at" timestamp NOT NULL,
	"archived_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "medieval_travel_audit_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"entity_type" "medical_entity_type" NOT NULL,
	"entity_id" integer NOT NULL,
	"operation" "audit_operation" NOT NULL,
	"actor_admin_user_id" integer,
	"actor_email" text,
	"actor_role" text,
	"ip_address" text,
	"before_state" json,
	"after_state" json,
	"state_diff" json,
	"session_metadata" json,
	"occurred_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "merchant_caravans" (
	"id" serial PRIMARY KEY NOT NULL,
	"caravan_code" text NOT NULL,
	"merchant_guild" text NOT NULL,
	"primary_commodity" text NOT NULL,
	"caravan_master" text NOT NULL,
	"route_id" integer,
	"current_waypoint_id" integer,
	"total_wagons" integer DEFAULT 1 NOT NULL,
	"guard_count" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'assembled' NOT NULL,
	"departed_at" timestamp,
	"expected_arrival_at" timestamp,
	"metadata" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "news" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"excerpt" text,
	"content" text NOT NULL,
	"image_url" text,
	"image_alt" text,
	"author_id" integer,
	"is_published" integer DEFAULT 0 NOT NULL,
	"published_at" timestamp,
	"seo_metadata" json,
	"headings" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "password_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"admin_user_id" integer NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patient_bookings" (
	"id" serial PRIMARY KEY NOT NULL,
	"patient_id" integer NOT NULL,
	"staff_id" integer,
	"procedure_id" integer,
	"booking_date" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patient_communications" (
	"id" serial PRIMARY KEY NOT NULL,
	"patient_id" integer NOT NULL,
	"type" text NOT NULL,
	"subject" text,
	"content" text NOT NULL,
	"sent_by" integer,
	"sent_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patient_content" (
	"id" serial PRIMARY KEY NOT NULL,
	"content_type" text NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"summary" text,
	"content" text,
	"icon_key" text,
	"category" text,
	"file_url" text,
	"file_name" text,
	"image_url" text,
	"seo_metadata" json,
	"order_index" integer DEFAULT 0 NOT NULL,
	"is_published" integer DEFAULT 0 NOT NULL,
	"published_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patients" (
	"id" serial PRIMARY KEY NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"email" text,
	"phone" text,
	"date_of_birth" text,
	"pesel" text,
	"address" text,
	"medical_history" text,
	"notes" text,
	"is_active" integer DEFAULT 1 NOT NULL,
	"is_deleted" integer DEFAULT 0 NOT NULL,
	"deleted_at" timestamp,
	"retention_until" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "permit_authorities" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"jurisdiction" text NOT NULL,
	"authority_code" text NOT NULL,
	"permit_type" text NOT NULL,
	"contact_email" text,
	"contact_phone" text,
	"office_location" text,
	"is_active" integer DEFAULT 1 NOT NULL,
	"metadata" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pilgrimage_itineraries" (
	"id" serial PRIMARY KEY NOT NULL,
	"itinerary_code" text NOT NULL,
	"caravan_id" integer NOT NULL,
	"patron_saint" text,
	"destination_shrine" text NOT NULL,
	"departure_date" timestamp NOT NULL,
	"return_date" timestamp,
	"route_notes" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"metadata" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_audit_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"procedure_id" integer,
	"staff_id" integer,
	"change_type" "price_change_type" NOT NULL,
	"old_price" numeric(10, 2),
	"new_price" numeric(10, 2),
	"old_price_text" text,
	"new_price_text" text,
	"old_pricing_config" json,
	"new_pricing_config" json,
	"metadata" json,
	"changed_by" integer,
	"changed_by_name" text,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_catalog_additional_costs" (
	"id" serial PRIMARY KEY NOT NULL,
	"price_catalog_entry_id" integer NOT NULL,
	"label" text NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_catalog_additional_fields" (
	"id" serial PRIMARY KEY NOT NULL,
	"price_catalog_entry_id" integer NOT NULL,
	"field_key" text NOT NULL,
	"field_value" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_catalog_doctor_overrides" (
	"id" serial PRIMARY KEY NOT NULL,
	"price_catalog_entry_id" integer NOT NULL,
	"procedure_id" integer,
	"name" text,
	"staff_id" integer NOT NULL,
	"price" numeric(10, 2) NOT NULL,
	"price_text" text,
	"pricing_config" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_catalog_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"procedure_id" integer,
	"procedure_name" text,
	"name" text NOT NULL,
	"slug" text,
	"category" text,
	"subcategory" text,
	"short_description" text,
	"description" text,
	"additional_fields" json,
	"additional_costs" json,
	"duration" text,
	"duration_minutes" integer,
	"image_url" text,
	"exact_price" numeric(10, 2),
	"price_range_min" numeric(10, 2),
	"price_range_max" numeric(10, 2),
	"price" numeric(10, 2),
	"price_text" text,
	"pricing_config" json,
	"is_active" integer DEFAULT 1 NOT NULL,
	"is_archived" integer DEFAULT 0 NOT NULL,
	"is_price_list_only" integer DEFAULT 0 NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"procedure_id" integer NOT NULL,
	"old_price" numeric(10, 2),
	"new_price" numeric(10, 2),
	"changed_by" integer,
	"changed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_manager_category_options" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_manager_procedure_name_options" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"procedure_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "procedure_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"background_image_url" text,
	"icon_url" text,
	"order_index" integer DEFAULT 0 NOT NULL,
	"is_active" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "procedure_seo_metadata" (
	"id" serial PRIMARY KEY NOT NULL,
	"procedure_id" integer NOT NULL,
	"meta_title" text,
	"meta_description" text,
	"seo_keywords" text,
	"canonical_url" text,
	"og_title" text,
	"og_description" text,
	"og_image_url" text,
	"og_image_alt" text,
	"image_alt" text,
	"seo_score" integer DEFAULT 0,
	"seo_data" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "procedure_slug_redirects" (
	"id" serial PRIMARY KEY NOT NULL,
	"procedure_id" integer NOT NULL,
	"old_slug" text NOT NULL,
	"new_slug" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "procedure_steps" (
	"id" serial PRIMARY KEY NOT NULL,
	"procedure_id" integer NOT NULL,
	"title" text,
	"instructions" text,
	"image_id" integer,
	"order_index" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "procedures" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"detailed_description" text,
	"category" text,
	"subcategory" text,
	"requirements" text,
	"preparations" text,
	"contraindications" text,
	"adverse_events" text,
	"service_id" integer,
	"duration" text,
	"duration_minutes" integer,
	"recovery_time" text,
	"results" text,
	"price" numeric(10, 2),
	"price_range" text,
	"price_text" text,
	"pricing_config" json,
	"image_url" text,
	"before_after_images" json,
	"is_active" integer DEFAULT 1 NOT NULL,
	"is_featured" integer DEFAULT 0 NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"staff_ids" json,
	"seo_title" text,
	"seo_description" text,
	"seo_keywords" text,
	"canonical_url" text,
	"og_title" text,
	"og_description" text,
	"og_image_url" text,
	"og_image_alt" text,
	"image_alt" text,
	"seo_score" integer DEFAULT 0,
	"seo_data" json,
	"is_archived" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles_media" (
	"id" serial PRIMARY KEY NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" integer NOT NULL,
	"media_type" text NOT NULL,
	"url" text NOT NULL,
	"alt_text" text,
	"order_index" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seasonal_hazards" (
	"id" serial PRIMARY KEY NOT NULL,
	"route_id" integer NOT NULL,
	"hazard_type" text NOT NULL,
	"severity" integer DEFAULT 1 NOT NULL,
	"starts_on" timestamp NOT NULL,
	"ends_on" timestamp NOT NULL,
	"mitigation_protocol" text,
	"is_active" integer DEFAULT 1 NOT NULL,
	"metadata" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "section_backgrounds" (
	"id" serial PRIMARY KEY NOT NULL,
	"page_key" text NOT NULL,
	"filename" text NOT NULL,
	"original_name" text,
	"url" text NOT NULL,
	"size" integer,
	"mime_type" text,
	"width" integer,
	"height" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "services" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"duration_minutes" integer NOT NULL,
	"price" numeric(10, 2) NOT NULL,
	"category" text,
	"image_url" text,
	"is_active" integer DEFAULT 1 NOT NULL,
	"requires_consultation" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" varchar(255) NOT NULL,
	"value" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_visit_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_date" text NOT NULL,
	"event_at" timestamp DEFAULT now() NOT NULL,
	"path" text NOT NULL,
	"full_path" text,
	"query_string" text,
	"page_title" text,
	"event_type" text DEFAULT 'page_view' NOT NULL,
	"visitor_id" text NOT NULL,
	"session_id" text NOT NULL,
	"landing_path" text,
	"referrer" text,
	"referrer_domain" text,
	"traffic_source" text DEFAULT 'direct' NOT NULL,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"utm_term" text,
	"utm_content" text,
	"browser" text,
	"operating_system" text,
	"language" text,
	"timezone" text,
	"user_agent" text,
	"platform" text,
	"device_type" text,
	"screen_resolution" text,
	"viewport_width" integer,
	"viewport_height" integer,
	"screen_width" integer,
	"screen_height" integer,
	"color_depth" integer,
	"pixel_ratio_x100" integer,
	"hardware_concurrency" integer,
	"device_memory_gb" integer,
	"connection_effective_type" text,
	"network_rtt_ms" integer,
	"network_downlink_kbps" integer,
	"country" text,
	"city" text,
	"is_conversion" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_visits" (
	"id" serial PRIMARY KEY NOT NULL,
	"visit_date" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "specialties" (
	"id" serial PRIMARY KEY NOT NULL,
	"label_key" text NOT NULL,
	"image_url" text,
	"panel_image_url" text,
	"order_index" integer DEFAULT 0 NOT NULL,
	"is_active" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"title" text NOT NULL,
	"specialization" text,
	"specialties" text,
	"top_skills" text,
	"achievements" text,
	"patient_style" text,
	"groups_clubs" text,
	"best_procedures" text,
	"total_surgeries" integer,
	"happy_patients_percent" integer,
	"bio" text,
	"image_url" text,
	"email" text,
	"phone" text,
	"is_active" integer DEFAULT 1 NOT NULL,
	"is_doctor" integer DEFAULT 0 NOT NULL,
	"consultation_status" text DEFAULT 'available',
	"consultation_duration_minutes" integer DEFAULT 30,
	"order_index" integer DEFAULT 0 NOT NULL,
	"slug" text,
	"seo_title" text,
	"seo_description" text,
	"seo_keywords" text,
	"canonical_url" text,
	"og_title" text,
	"og_description" text,
	"og_image_url" text,
	"og_image_alt" text,
	"image_alt" text,
	"seo_score" integer DEFAULT 0,
	"seo_data" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_blocked_times" (
	"id" serial PRIMARY KEY NOT NULL,
	"staff_id" integer NOT NULL,
	"start_datetime" timestamp NOT NULL,
	"end_datetime" timestamp NOT NULL,
	"reason" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_calendar" (
	"id" serial PRIMARY KEY NOT NULL,
	"staff_id" integer NOT NULL,
	"day_of_week" integer NOT NULL,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"is_recurring" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_locations" (
	"id" serial PRIMARY KEY NOT NULL,
	"staff_id" integer NOT NULL,
	"location_id" integer NOT NULL,
	"availability_note" text,
	"is_primary" integer DEFAULT 0 NOT NULL,
	"is_active" integer DEFAULT 1 NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_procedures" (
	"id" serial PRIMARY KEY NOT NULL,
	"staff_id" integer NOT NULL,
	"procedure_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supply_chains" (
	"id" serial PRIMARY KEY NOT NULL,
	"chain_code" text NOT NULL,
	"caravan_id" integer NOT NULL,
	"route_id" integer,
	"supplier_name" text NOT NULL,
	"supply_category" text NOT NULL,
	"quantity_units" integer DEFAULT 0 NOT NULL,
	"unit_cost_amount" numeric(12, 2),
	"currency_code" varchar(3) DEFAULT 'DEN' NOT NULL,
	"last_replenished_at" timestamp,
	"metadata" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "testimonials" (
	"id" serial PRIMARY KEY NOT NULL,
	"author" text NOT NULL,
	"content" text NOT NULL,
	"rating" integer DEFAULT 5 NOT NULL,
	"procedure_name" text,
	"review_date" text,
	"source" text DEFAULT 'manual',
	"external_id" text,
	"is_visible" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trade_routes" (
	"id" serial PRIMARY KEY NOT NULL,
	"route_code" text NOT NULL,
	"name" text NOT NULL,
	"origin_waypoint_id" integer NOT NULL,
	"destination_waypoint_id" integer NOT NULL,
	"expected_duration_days" integer NOT NULL,
	"seasonal_window" text,
	"checkpoint_count" integer DEFAULT 0 NOT NULL,
	"active_flag" integer DEFAULT 1 NOT NULL,
	"metadata" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "traveler_manifests" (
	"id" serial PRIMARY KEY NOT NULL,
	"manifest_code" text NOT NULL,
	"caravan_id" integer NOT NULL,
	"itinerary_id" integer,
	"traveler_name" text NOT NULL,
	"traveler_role" text NOT NULL,
	"home_fief" text,
	"permit_authority_id" integer,
	"permit_number" text,
	"permit_issued_at" timestamp,
	"permit_expires_at" timestamp,
	"medical_notes" text,
	"status" text DEFAULT 'active' NOT NULL,
	"metadata" json,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admin_email_verification_tokens" ADD CONSTRAINT "admin_email_verification_tokens_admin_user_id_admin_users_id_fk" FOREIGN KEY ("admin_user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_webauthn_challenges" ADD CONSTRAINT "admin_webauthn_challenges_admin_user_id_admin_users_id_fk" FOREIGN KEY ("admin_user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_webauthn_credentials" ADD CONSTRAINT "admin_webauthn_credentials_admin_user_id_admin_users_id_fk" FOREIGN KEY ("admin_user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_content_queue" ADD CONSTRAINT "ai_content_queue_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_content_queue" ADD CONSTRAINT "ai_content_queue_reviewed_by_admin_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_audit_log" ADD CONSTRAINT "auth_audit_log_admin_user_id_admin_users_id_fk" FOREIGN KEY ("admin_user_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_sessions" ADD CONSTRAINT "auth_sessions_admin_user_id_admin_users_id_fk" FOREIGN KEY ("admin_user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_location_revisions" ADD CONSTRAINT "content_location_revisions_content_location_id_content_locations_id_fk" FOREIGN KEY ("content_location_id") REFERENCES "public"."content_locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_location_revisions" ADD CONSTRAINT "content_location_revisions_changed_by_admin_users_id_fk" FOREIGN KEY ("changed_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_locations" ADD CONSTRAINT "content_locations_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_locations" ADD CONSTRAINT "content_locations_ai_reviewed_by_admin_users_id_fk" FOREIGN KEY ("ai_reviewed_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_locations" ADD CONSTRAINT "content_locations_published_by_admin_users_id_fk" FOREIGN KEY ("published_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_locations" ADD CONSTRAINT "content_locations_deleted_by_admin_users_id_fk" FOREIGN KEY ("deleted_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_locations" ADD CONSTRAINT "content_locations_last_edited_by_admin_users_id_fk" FOREIGN KEY ("last_edited_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_translations" ADD CONSTRAINT "content_translations_verified_by_admin_users_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "currency_display_preferences" ADD CONSTRAINT "currency_display_preferences_admin_user_id_admin_users_id_fk" FOREIGN KEY ("admin_user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "currency_exchanges" ADD CONSTRAINT "currency_exchanges_waypoint_id_feudal_waypoints_id_fk" FOREIGN KEY ("waypoint_id") REFERENCES "public"."feudal_waypoints"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor_procedure_prices" ADD CONSTRAINT "doctor_procedure_prices_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor_procedure_prices" ADD CONSTRAINT "doctor_procedure_prices_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duplicate_content_groups" ADD CONSTRAINT "duplicate_content_groups_canonical_location_id_locations_id_fk" FOREIGN KEY ("canonical_location_id") REFERENCES "public"."locations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duplicate_content_groups" ADD CONSTRAINT "duplicate_content_groups_reviewed_by_admin_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exchange_rate_audit_log" ADD CONSTRAINT "exchange_rate_audit_log_updated_by_admin_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exchange_rate_settings" ADD CONSTRAINT "exchange_rate_settings_updated_by_admin_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exchange_rates" ADD CONSTRAINT "exchange_rates_updated_by_admin_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feudal_waypoints" ADD CONSTRAINT "feudal_waypoints_permit_authority_id_permit_authorities_id_fk" FOREIGN KEY ("permit_authority_id") REFERENCES "public"."permit_authorities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_section_photos" ADD CONSTRAINT "gallery_section_photos_section_key_gallery_sections_section_key_fk" FOREIGN KEY ("section_key") REFERENCES "public"."gallery_sections"("section_key") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gdpr_data_requests" ADD CONSTRAINT "gdpr_data_requests_assigned_to_admin_user_id_admin_users_id_fk" FOREIGN KEY ("assigned_to_admin_user_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indexation_status" ADD CONSTRAINT "indexation_status_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "location_faqs" ADD CONSTRAINT "location_faqs_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "location_faqs" ADD CONSTRAINT "location_faqs_reviewed_by_admin_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "location_testimonials" ADD CONSTRAINT "location_testimonials_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "location_testimonials" ADD CONSTRAINT "location_testimonials_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "location_testimonials" ADD CONSTRAINT "location_testimonials_verified_by_admin_users_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medieval_travel_audit_archive" ADD CONSTRAINT "medieval_travel_audit_archive_actor_admin_user_id_admin_users_id_fk" FOREIGN KEY ("actor_admin_user_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medieval_travel_audit_log" ADD CONSTRAINT "medieval_travel_audit_log_actor_admin_user_id_admin_users_id_fk" FOREIGN KEY ("actor_admin_user_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "merchant_caravans" ADD CONSTRAINT "merchant_caravans_route_id_trade_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."trade_routes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "merchant_caravans" ADD CONSTRAINT "merchant_caravans_current_waypoint_id_feudal_waypoints_id_fk" FOREIGN KEY ("current_waypoint_id") REFERENCES "public"."feudal_waypoints"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news" ADD CONSTRAINT "news_author_id_staff_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "password_history" ADD CONSTRAINT "password_history_admin_user_id_admin_users_id_fk" FOREIGN KEY ("admin_user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_bookings" ADD CONSTRAINT "patient_bookings_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_bookings" ADD CONSTRAINT "patient_bookings_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_bookings" ADD CONSTRAINT "patient_bookings_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_communications" ADD CONSTRAINT "patient_communications_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_communications" ADD CONSTRAINT "patient_communications_sent_by_admin_users_id_fk" FOREIGN KEY ("sent_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pilgrimage_itineraries" ADD CONSTRAINT "pilgrimage_itineraries_caravan_id_merchant_caravans_id_fk" FOREIGN KEY ("caravan_id") REFERENCES "public"."merchant_caravans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_audit_log" ADD CONSTRAINT "price_audit_log_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_audit_log" ADD CONSTRAINT "price_audit_log_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_audit_log" ADD CONSTRAINT "price_audit_log_changed_by_admin_users_id_fk" FOREIGN KEY ("changed_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_catalog_additional_costs" ADD CONSTRAINT "price_catalog_additional_costs_price_catalog_entry_id_price_catalog_entries_id_fk" FOREIGN KEY ("price_catalog_entry_id") REFERENCES "public"."price_catalog_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_catalog_additional_fields" ADD CONSTRAINT "price_catalog_additional_fields_price_catalog_entry_id_price_catalog_entries_id_fk" FOREIGN KEY ("price_catalog_entry_id") REFERENCES "public"."price_catalog_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_catalog_doctor_overrides" ADD CONSTRAINT "price_catalog_doctor_overrides_price_catalog_entry_id_price_catalog_entries_id_fk" FOREIGN KEY ("price_catalog_entry_id") REFERENCES "public"."price_catalog_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_catalog_doctor_overrides" ADD CONSTRAINT "price_catalog_doctor_overrides_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_catalog_doctor_overrides" ADD CONSTRAINT "price_catalog_doctor_overrides_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_catalog_entries" ADD CONSTRAINT "price_catalog_entries_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_history" ADD CONSTRAINT "price_history_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_history" ADD CONSTRAINT "price_history_changed_by_admin_users_id_fk" FOREIGN KEY ("changed_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_manager_procedure_name_options" ADD CONSTRAINT "price_manager_procedure_name_options_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_seo_metadata" ADD CONSTRAINT "procedure_seo_metadata_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_slug_redirects" ADD CONSTRAINT "procedure_slug_redirects_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_steps" ADD CONSTRAINT "procedure_steps_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_steps" ADD CONSTRAINT "procedure_steps_image_id_images_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."images"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedures" ADD CONSTRAINT "procedures_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seasonal_hazards" ADD CONSTRAINT "seasonal_hazards_route_id_trade_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."trade_routes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_blocked_times" ADD CONSTRAINT "staff_blocked_times_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_calendar" ADD CONSTRAINT "staff_calendar_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_locations" ADD CONSTRAINT "staff_locations_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_locations" ADD CONSTRAINT "staff_locations_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_procedures" ADD CONSTRAINT "staff_procedures_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_procedures" ADD CONSTRAINT "staff_procedures_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supply_chains" ADD CONSTRAINT "supply_chains_caravan_id_merchant_caravans_id_fk" FOREIGN KEY ("caravan_id") REFERENCES "public"."merchant_caravans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supply_chains" ADD CONSTRAINT "supply_chains_route_id_trade_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."trade_routes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_routes" ADD CONSTRAINT "trade_routes_origin_waypoint_id_feudal_waypoints_id_fk" FOREIGN KEY ("origin_waypoint_id") REFERENCES "public"."feudal_waypoints"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_routes" ADD CONSTRAINT "trade_routes_destination_waypoint_id_feudal_waypoints_id_fk" FOREIGN KEY ("destination_waypoint_id") REFERENCES "public"."feudal_waypoints"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traveler_manifests" ADD CONSTRAINT "traveler_manifests_caravan_id_merchant_caravans_id_fk" FOREIGN KEY ("caravan_id") REFERENCES "public"."merchant_caravans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traveler_manifests" ADD CONSTRAINT "traveler_manifests_itinerary_id_pilgrimage_itineraries_id_fk" FOREIGN KEY ("itinerary_id") REFERENCES "public"."pilgrimage_itineraries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traveler_manifests" ADD CONSTRAINT "traveler_manifests_permit_authority_id_permit_authorities_id_fk" FOREIGN KEY ("permit_authority_id") REFERENCES "public"."permit_authorities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "admin_email_verification_tokens_hash_idx" ON "admin_email_verification_tokens" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "admin_email_verification_tokens_user_idx" ON "admin_email_verification_tokens" USING btree ("admin_user_id");--> statement-breakpoint
CREATE INDEX "admin_email_verification_tokens_expires_idx" ON "admin_email_verification_tokens" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_users_email_idx" ON "admin_users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "admin_users_lockout_idx" ON "admin_users" USING btree ("locked_until");--> statement-breakpoint
CREATE INDEX "admin_webauthn_challenges_user_type_idx" ON "admin_webauthn_challenges" USING btree ("admin_user_id","challenge_type");--> statement-breakpoint
CREATE INDEX "admin_webauthn_challenges_expires_idx" ON "admin_webauthn_challenges" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_webauthn_credentials_credential_id_idx" ON "admin_webauthn_credentials" USING btree ("credential_id");--> statement-breakpoint
CREATE INDEX "admin_webauthn_credentials_user_idx" ON "admin_webauthn_credentials" USING btree ("admin_user_id");--> statement-breakpoint
CREATE INDEX "admin_webauthn_credentials_revoked_idx" ON "admin_webauthn_credentials" USING btree ("revoked_at");--> statement-breakpoint
CREATE INDEX "ai_content_queue_entity_idx" ON "ai_content_queue" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "ai_content_queue_location_idx" ON "ai_content_queue" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "ai_content_queue_status_idx" ON "ai_content_queue" USING btree ("status");--> statement-breakpoint
CREATE INDEX "ai_content_queue_priority_idx" ON "ai_content_queue" USING btree ("priority");--> statement-breakpoint
CREATE INDEX "ai_content_queue_review_idx" ON "ai_content_queue" USING btree ("review_status");--> statement-breakpoint
CREATE INDEX "auth_audit_event_type_idx" ON "auth_audit_log" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX "auth_audit_status_idx" ON "auth_audit_log" USING btree ("status");--> statement-breakpoint
CREATE INDEX "auth_audit_actor_idx" ON "auth_audit_log" USING btree ("admin_user_id");--> statement-breakpoint
CREATE INDEX "auth_audit_created_idx" ON "auth_audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "auth_sessions_refresh_hash_idx" ON "auth_sessions" USING btree ("refresh_token_hash");--> statement-breakpoint
CREATE INDEX "auth_sessions_user_idx" ON "auth_sessions" USING btree ("admin_user_id");--> statement-breakpoint
CREATE INDEX "auth_sessions_expiry_idx" ON "auth_sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_reference_idx" ON "bookings" USING btree ("booking_reference");--> statement-breakpoint
CREATE INDEX "bookings_date_idx" ON "bookings" USING btree ("booking_date");--> statement-breakpoint
CREATE INDEX "bookings_status_idx" ON "bookings" USING btree ("status");--> statement-breakpoint
CREATE INDEX "bookings_payment_status_idx" ON "bookings" USING btree ("payment_status");--> statement-breakpoint
CREATE INDEX "bookings_staff_date_time_idx" ON "bookings" USING btree ("staff_id","booking_date","booking_time");--> statement-breakpoint
CREATE INDEX "bookings_date_status_idx" ON "bookings" USING btree ("booking_date","status");--> statement-breakpoint
CREATE INDEX "contact_messages_status_idx" ON "contact_messages" USING btree ("status");--> statement-breakpoint
CREATE INDEX "contact_messages_email_idx" ON "contact_messages" USING btree ("email");--> statement-breakpoint
CREATE INDEX "contact_messages_created_at_idx" ON "contact_messages" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "contact_messages_submission_hash_idx" ON "contact_messages" USING btree ("submission_hash","created_at");--> statement-breakpoint
CREATE INDEX "content_location_revisions_cl_idx" ON "content_location_revisions" USING btree ("content_location_id");--> statement-breakpoint
CREATE INDEX "content_location_revisions_changed_by_idx" ON "content_location_revisions" USING btree ("changed_by");--> statement-breakpoint
CREATE UNIQUE INDEX "content_location_revisions_unique_idx" ON "content_location_revisions" USING btree ("content_location_id","revision_number");--> statement-breakpoint
CREATE INDEX "content_locations_entity_idx" ON "content_locations" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "content_locations_location_idx" ON "content_locations" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "content_locations_unique_idx" ON "content_locations" USING btree ("entity_type","entity_id","location_id");--> statement-breakpoint
CREATE INDEX "content_locations_canonical_idx" ON "content_locations" USING btree ("canonical_url");--> statement-breakpoint
CREATE INDEX "content_locations_status_idx" ON "content_locations" USING btree ("ai_content_status");--> statement-breakpoint
CREATE INDEX "content_locations_is_deleted_idx" ON "content_locations" USING btree ("is_deleted");--> statement-breakpoint
CREATE INDEX "content_locations_is_published_idx" ON "content_locations" USING btree ("is_published");--> statement-breakpoint
CREATE INDEX "content_translations_entity_idx" ON "content_translations" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "content_translations_lang_idx" ON "content_translations" USING btree ("lang");--> statement-breakpoint
CREATE INDEX "content_translations_locale_idx" ON "content_translations" USING btree ("locale");--> statement-breakpoint
CREATE INDEX "content_translations_lang_locale_idx" ON "content_translations" USING btree ("lang","locale");--> statement-breakpoint
CREATE INDEX "content_translations_verification_idx" ON "content_translations" USING btree ("auto_translated","human_verified","validation_status");--> statement-breakpoint
CREATE INDEX "content_translations_source_locale_idx" ON "content_translations" USING btree ("source_lang","source_locale");--> statement-breakpoint
CREATE UNIQUE INDEX "content_translations_unique_idx" ON "content_translations" USING btree ("entity_type","entity_id","lang","field_name");--> statement-breakpoint
CREATE UNIQUE INDEX "currency_display_preferences_admin_user_idx" ON "currency_display_preferences" USING btree ("admin_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "currency_display_preferences_visitor_token_idx" ON "currency_display_preferences" USING btree ("visitor_token");--> statement-breakpoint
CREATE INDEX "currency_display_preferences_currency_idx" ON "currency_display_preferences" USING btree ("preferred_currency");--> statement-breakpoint
CREATE INDEX "currency_exchanges_waypoint_idx" ON "currency_exchanges" USING btree ("waypoint_id");--> statement-breakpoint
CREATE INDEX "currency_exchanges_pair_idx" ON "currency_exchanges" USING btree ("base_currency","quote_currency");--> statement-breakpoint
CREATE INDEX "currency_exchanges_valid_from_idx" ON "currency_exchanges" USING btree ("valid_from");--> statement-breakpoint
CREATE UNIQUE INDEX "doctor_procedure_prices_unique_idx" ON "doctor_procedure_prices" USING btree ("staff_id","procedure_id");--> statement-breakpoint
CREATE INDEX "doctor_procedure_prices_procedure_idx" ON "doctor_procedure_prices" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX "doctor_procedure_prices_staff_idx" ON "doctor_procedure_prices" USING btree ("staff_id");--> statement-breakpoint
CREATE INDEX "duplicate_content_hash_idx" ON "duplicate_content_groups" USING btree ("group_hash");--> statement-breakpoint
CREATE INDEX "duplicate_content_canonical_idx" ON "duplicate_content_groups" USING btree ("canonical_entity_type","canonical_entity_id");--> statement-breakpoint
CREATE INDEX "duplicate_content_resolved_idx" ON "duplicate_content_groups" USING btree ("resolved_at");--> statement-breakpoint
CREATE INDEX "exchange_rate_audit_log_pair_idx" ON "exchange_rate_audit_log" USING btree ("base_currency","target_currency");--> statement-breakpoint
CREATE INDEX "exchange_rate_audit_log_created_idx" ON "exchange_rate_audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "exchange_rate_settings_pair_idx" ON "exchange_rate_settings" USING btree ("base_currency","target_currency");--> statement-breakpoint
CREATE INDEX "exchange_rate_settings_active_idx" ON "exchange_rate_settings" USING btree ("is_active");--> statement-breakpoint
CREATE UNIQUE INDEX "exchange_rates_pair_idx" ON "exchange_rates" USING btree ("base_currency","target_currency");--> statement-breakpoint
CREATE INDEX "exchange_rates_fetched_idx" ON "exchange_rates" USING btree ("fetched_at");--> statement-breakpoint
CREATE UNIQUE INDEX "feudal_waypoints_code_idx" ON "feudal_waypoints" USING btree ("waypoint_code");--> statement-breakpoint
CREATE INDEX "feudal_waypoints_territory_idx" ON "feudal_waypoints" USING btree ("territory");--> statement-breakpoint
CREATE INDEX "feudal_waypoints_authority_idx" ON "feudal_waypoints" USING btree ("permit_authority_id");--> statement-breakpoint
CREATE INDEX "gallery_photos_section_idx" ON "gallery_section_photos" USING btree ("section_key");--> statement-breakpoint
CREATE INDEX "gallery_photos_order_idx" ON "gallery_section_photos" USING btree ("order_index");--> statement-breakpoint
CREATE UNIQUE INDEX "gallery_sections_key_idx" ON "gallery_sections" USING btree ("section_key");--> statement-breakpoint
CREATE INDEX "gallery_sections_order_idx" ON "gallery_sections" USING btree ("order_index");--> statement-breakpoint
CREATE UNIQUE INDEX "gdpr_data_requests_reference_idx" ON "gdpr_data_requests" USING btree ("request_reference");--> statement-breakpoint
CREATE INDEX "gdpr_data_requests_requester_email_idx" ON "gdpr_data_requests" USING btree ("requester_email");--> statement-breakpoint
CREATE INDEX "gdpr_data_requests_request_type_idx" ON "gdpr_data_requests" USING btree ("request_type");--> statement-breakpoint
CREATE INDEX "gdpr_data_requests_request_status_idx" ON "gdpr_data_requests" USING btree ("request_status");--> statement-breakpoint
CREATE INDEX "gdpr_data_requests_due_at_idx" ON "gdpr_data_requests" USING btree ("due_at");--> statement-breakpoint
CREATE UNIQUE INDEX "gdpr_processing_activities_name_idx" ON "gdpr_processing_activities" USING btree ("activity_name");--> statement-breakpoint
CREATE INDEX "gdpr_processing_activities_lawful_basis_idx" ON "gdpr_processing_activities" USING btree ("lawful_basis");--> statement-breakpoint
CREATE INDEX "gdpr_processing_activities_special_basis_idx" ON "gdpr_processing_activities" USING btree ("special_category_basis");--> statement-breakpoint
CREATE INDEX "gdpr_processing_activities_active_idx" ON "gdpr_processing_activities" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "images_category_idx" ON "images" USING btree ("category");--> statement-breakpoint
CREATE UNIQUE INDEX "indexation_status_url_idx" ON "indexation_status" USING btree ("url");--> statement-breakpoint
CREATE INDEX "indexation_status_entity_idx" ON "indexation_status" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "indexation_status_location_idx" ON "indexation_status" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "indexation_status_indexed_idx" ON "indexation_status" USING btree ("is_indexed");--> statement-breakpoint
CREATE INDEX "indexation_status_checked_idx" ON "indexation_status" USING btree ("last_checked_at");--> statement-breakpoint
CREATE INDEX "location_faqs_location_idx" ON "location_faqs" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "location_faqs_entity_idx" ON "location_faqs" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "location_faqs_category_idx" ON "location_faqs" USING btree ("category");--> statement-breakpoint
CREATE INDEX "location_faqs_published_idx" ON "location_faqs" USING btree ("is_published");--> statement-breakpoint
CREATE INDEX "location_testimonials_location_idx" ON "location_testimonials" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "location_testimonials_procedure_idx" ON "location_testimonials" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX "location_testimonials_published_idx" ON "location_testimonials" USING btree ("is_published");--> statement-breakpoint
CREATE INDEX "location_testimonials_verified_idx" ON "location_testimonials" USING btree ("is_verified");--> statement-breakpoint
CREATE UNIQUE INDEX "locations_slug_idx" ON "locations" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "locations_country_idx" ON "locations" USING btree ("country");--> statement-breakpoint
CREATE INDEX "locations_type_idx" ON "locations" USING btree ("type");--> statement-breakpoint
CREATE INDEX "locations_active_idx" ON "locations" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "locations_primary_idx" ON "locations" USING btree ("is_primary");--> statement-breakpoint
CREATE INDEX "locations_distance_idx" ON "locations" USING btree ("distance_from_clinic_km");--> statement-breakpoint
CREATE INDEX "locations_geo_idx" ON "locations" USING btree ("latitude","longitude");--> statement-breakpoint
CREATE UNIQUE INDEX "medieval_travel_audit_archive_source_idx" ON "medieval_travel_audit_archive" USING btree ("source_audit_id");--> statement-breakpoint
CREATE INDEX "medieval_travel_audit_archive_entity_idx" ON "medieval_travel_audit_archive" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "medieval_travel_audit_archive_occurred_idx" ON "medieval_travel_audit_archive" USING btree ("occurred_at");--> statement-breakpoint
CREATE INDEX "medieval_travel_audit_archive_archived_idx" ON "medieval_travel_audit_archive" USING btree ("archived_at");--> statement-breakpoint
CREATE INDEX "medieval_travel_audit_entity_idx" ON "medieval_travel_audit_log" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "medieval_travel_audit_operation_idx" ON "medieval_travel_audit_log" USING btree ("operation");--> statement-breakpoint
CREATE INDEX "medieval_travel_audit_actor_idx" ON "medieval_travel_audit_log" USING btree ("actor_admin_user_id");--> statement-breakpoint
CREATE INDEX "medieval_travel_audit_occurred_idx" ON "medieval_travel_audit_log" USING btree ("occurred_at");--> statement-breakpoint
CREATE UNIQUE INDEX "merchant_caravans_code_idx" ON "merchant_caravans" USING btree ("caravan_code");--> statement-breakpoint
CREATE INDEX "merchant_caravans_route_idx" ON "merchant_caravans" USING btree ("route_id");--> statement-breakpoint
CREATE INDEX "merchant_caravans_waypoint_idx" ON "merchant_caravans" USING btree ("current_waypoint_id");--> statement-breakpoint
CREATE INDEX "merchant_caravans_status_idx" ON "merchant_caravans" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "news_slug_idx" ON "news" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "news_published_idx" ON "news" USING btree ("is_published");--> statement-breakpoint
CREATE INDEX "password_history_user_idx" ON "password_history" USING btree ("admin_user_id","created_at");--> statement-breakpoint
CREATE INDEX "patient_bookings_patient_idx" ON "patient_bookings" USING btree ("patient_id");--> statement-breakpoint
CREATE INDEX "patient_bookings_date_idx" ON "patient_bookings" USING btree ("booking_date");--> statement-breakpoint
CREATE INDEX "patient_bookings_patient_date_idx" ON "patient_bookings" USING btree ("patient_id","booking_date");--> statement-breakpoint
CREATE INDEX "patient_bookings_patient_status_idx" ON "patient_bookings" USING btree ("patient_id","status");--> statement-breakpoint
CREATE INDEX "patient_communications_patient_idx" ON "patient_communications" USING btree ("patient_id");--> statement-breakpoint
CREATE INDEX "patient_communications_type_idx" ON "patient_communications" USING btree ("type");--> statement-breakpoint
CREATE UNIQUE INDEX "patient_content_slug_idx" ON "patient_content" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "patient_content_type_idx" ON "patient_content" USING btree ("content_type");--> statement-breakpoint
CREATE INDEX "patient_content_category_idx" ON "patient_content" USING btree ("category");--> statement-breakpoint
CREATE INDEX "patient_content_published_idx" ON "patient_content" USING btree ("is_published");--> statement-breakpoint
CREATE INDEX "patient_content_order_idx" ON "patient_content" USING btree ("order_index");--> statement-breakpoint
CREATE INDEX "patients_email_idx" ON "patients" USING btree ("email");--> statement-breakpoint
CREATE INDEX "patients_pesel_idx" ON "patients" USING btree ("pesel");--> statement-breakpoint
CREATE INDEX "patients_is_deleted_idx" ON "patients" USING btree ("is_deleted");--> statement-breakpoint
CREATE INDEX "patients_retention_until_idx" ON "patients" USING btree ("retention_until");--> statement-breakpoint
CREATE UNIQUE INDEX "permit_authorities_code_idx" ON "permit_authorities" USING btree ("authority_code");--> statement-breakpoint
CREATE INDEX "permit_authorities_jurisdiction_idx" ON "permit_authorities" USING btree ("jurisdiction");--> statement-breakpoint
CREATE INDEX "permit_authorities_type_idx" ON "permit_authorities" USING btree ("permit_type");--> statement-breakpoint
CREATE UNIQUE INDEX "pilgrimage_itineraries_code_idx" ON "pilgrimage_itineraries" USING btree ("itinerary_code");--> statement-breakpoint
CREATE INDEX "pilgrimage_itineraries_caravan_idx" ON "pilgrimage_itineraries" USING btree ("caravan_id");--> statement-breakpoint
CREATE INDEX "pilgrimage_itineraries_departure_idx" ON "pilgrimage_itineraries" USING btree ("departure_date");--> statement-breakpoint
CREATE INDEX "price_audit_log_procedure_idx" ON "price_audit_log" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX "price_audit_log_staff_idx" ON "price_audit_log" USING btree ("staff_id");--> statement-breakpoint
CREATE INDEX "price_audit_log_changed_by_idx" ON "price_audit_log" USING btree ("changed_by");--> statement-breakpoint
CREATE INDEX "price_audit_log_change_type_idx" ON "price_audit_log" USING btree ("change_type");--> statement-breakpoint
CREATE INDEX "price_audit_log_created_at_idx" ON "price_audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "price_catalog_additional_costs_entry_idx" ON "price_catalog_additional_costs" USING btree ("price_catalog_entry_id");--> statement-breakpoint
CREATE INDEX "price_catalog_additional_fields_entry_idx" ON "price_catalog_additional_fields" USING btree ("price_catalog_entry_id");--> statement-breakpoint
CREATE UNIQUE INDEX "price_catalog_additional_fields_entry_key_unique_idx" ON "price_catalog_additional_fields" USING btree ("price_catalog_entry_id","field_key");--> statement-breakpoint
CREATE UNIQUE INDEX "price_catalog_doctor_overrides_staff_entry_unique_idx" ON "price_catalog_doctor_overrides" USING btree ("staff_id","price_catalog_entry_id");--> statement-breakpoint
CREATE INDEX "price_catalog_doctor_overrides_entry_idx" ON "price_catalog_doctor_overrides" USING btree ("price_catalog_entry_id");--> statement-breakpoint
CREATE INDEX "price_catalog_doctor_overrides_procedure_idx" ON "price_catalog_doctor_overrides" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX "price_catalog_doctor_overrides_staff_idx" ON "price_catalog_doctor_overrides" USING btree ("staff_id");--> statement-breakpoint
CREATE INDEX "price_catalog_entries_procedure_idx" ON "price_catalog_entries" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX "price_catalog_entries_name_idx" ON "price_catalog_entries" USING btree ("name");--> statement-breakpoint
CREATE INDEX "price_catalog_entries_slug_idx" ON "price_catalog_entries" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "price_catalog_entries_category_idx" ON "price_catalog_entries" USING btree ("category");--> statement-breakpoint
CREATE INDEX "price_catalog_entries_active_idx" ON "price_catalog_entries" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "price_catalog_entries_archived_idx" ON "price_catalog_entries" USING btree ("is_archived");--> statement-breakpoint
CREATE INDEX "price_catalog_entries_price_list_only_idx" ON "price_catalog_entries" USING btree ("is_price_list_only");--> statement-breakpoint
CREATE INDEX "price_catalog_entries_display_order_idx" ON "price_catalog_entries" USING btree ("display_order");--> statement-breakpoint
CREATE INDEX "price_history_procedure_idx" ON "price_history" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX "price_manager_category_options_name_idx" ON "price_manager_category_options" USING btree ("name");--> statement-breakpoint
CREATE INDEX "price_manager_category_options_order_idx" ON "price_manager_category_options" USING btree ("order_index");--> statement-breakpoint
CREATE INDEX "price_manager_procedure_name_options_procedure_idx" ON "price_manager_procedure_name_options" USING btree ("procedure_id");--> statement-breakpoint
CREATE UNIQUE INDEX "procedure_categories_slug_idx" ON "procedure_categories" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "procedure_seo_metadata_procedure_unique_idx" ON "procedure_seo_metadata" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX "procedure_seo_metadata_canonical_idx" ON "procedure_seo_metadata" USING btree ("canonical_url");--> statement-breakpoint
CREATE UNIQUE INDEX "procedure_slug_redirects_old_slug_unique_idx" ON "procedure_slug_redirects" USING btree ("old_slug");--> statement-breakpoint
CREATE INDEX "procedure_slug_redirects_procedure_idx" ON "procedure_slug_redirects" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX "procedure_slug_redirects_new_slug_idx" ON "procedure_slug_redirects" USING btree ("new_slug");--> statement-breakpoint
CREATE INDEX "procedure_steps_procedure_idx" ON "procedure_steps" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX "procedure_steps_order_idx" ON "procedure_steps" USING btree ("order_index");--> statement-breakpoint
CREATE UNIQUE INDEX "procedures_slug_idx" ON "procedures" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "procedures_category_idx" ON "procedures" USING btree ("category");--> statement-breakpoint
CREATE INDEX "procedures_featured_idx" ON "procedures" USING btree ("is_featured");--> statement-breakpoint
CREATE INDEX "procedures_active_idx" ON "procedures" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "procedures_archived_idx" ON "procedures" USING btree ("is_archived");--> statement-breakpoint
CREATE INDEX "profiles_media_entity_idx" ON "profiles_media" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "seasonal_hazards_route_idx" ON "seasonal_hazards" USING btree ("route_id");--> statement-breakpoint
CREATE INDEX "seasonal_hazards_period_idx" ON "seasonal_hazards" USING btree ("starts_on","ends_on");--> statement-breakpoint
CREATE INDEX "seasonal_hazards_active_idx" ON "seasonal_hazards" USING btree ("is_active");--> statement-breakpoint
CREATE UNIQUE INDEX "section_backgrounds_page_key_idx" ON "section_backgrounds" USING btree ("page_key");--> statement-breakpoint
CREATE UNIQUE INDEX "services_slug_idx" ON "services" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "services_category_idx" ON "services" USING btree ("category");--> statement-breakpoint
CREATE INDEX "services_active_idx" ON "services" USING btree ("is_active");--> statement-breakpoint
CREATE UNIQUE INDEX "site_settings_key_idx" ON "site_settings" USING btree ("key");--> statement-breakpoint
CREATE INDEX "site_visit_events_event_date_idx" ON "site_visit_events" USING btree ("event_date");--> statement-breakpoint
CREATE INDEX "site_visit_events_visitor_idx" ON "site_visit_events" USING btree ("visitor_id");--> statement-breakpoint
CREATE INDEX "site_visit_events_session_idx" ON "site_visit_events" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "site_visit_events_source_idx" ON "site_visit_events" USING btree ("traffic_source");--> statement-breakpoint
CREATE INDEX "site_visit_events_event_type_idx" ON "site_visit_events" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX "site_visit_events_utm_source_idx" ON "site_visit_events" USING btree ("utm_source");--> statement-breakpoint
CREATE UNIQUE INDEX "site_visits_visit_date_idx" ON "site_visits" USING btree ("visit_date");--> statement-breakpoint
CREATE UNIQUE INDEX "specialties_label_key_idx" ON "specialties" USING btree ("label_key");--> statement-breakpoint
CREATE INDEX "specialties_order_idx" ON "specialties" USING btree ("order_index");--> statement-breakpoint
CREATE INDEX "staff_order_idx" ON "staff" USING btree ("order_index");--> statement-breakpoint
CREATE INDEX "staff_active_idx" ON "staff" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "staff_is_doctor_idx" ON "staff" USING btree ("is_doctor");--> statement-breakpoint
CREATE UNIQUE INDEX "staff_slug_idx" ON "staff" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "staff_blocked_times_staff_idx" ON "staff_blocked_times" USING btree ("staff_id");--> statement-breakpoint
CREATE INDEX "staff_blocked_times_datetime_idx" ON "staff_blocked_times" USING btree ("start_datetime","end_datetime");--> statement-breakpoint
CREATE INDEX "staff_calendar_staff_idx" ON "staff_calendar" USING btree ("staff_id");--> statement-breakpoint
CREATE INDEX "staff_calendar_day_idx" ON "staff_calendar" USING btree ("day_of_week");--> statement-breakpoint
CREATE INDEX "staff_locations_staff_idx" ON "staff_locations" USING btree ("staff_id");--> statement-breakpoint
CREATE INDEX "staff_locations_location_idx" ON "staff_locations" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "staff_locations_active_idx" ON "staff_locations" USING btree ("is_active");--> statement-breakpoint
CREATE UNIQUE INDEX "staff_locations_unique_idx" ON "staff_locations" USING btree ("staff_id","location_id");--> statement-breakpoint
CREATE INDEX "staff_procedures_staff_idx" ON "staff_procedures" USING btree ("staff_id");--> statement-breakpoint
CREATE INDEX "staff_procedures_procedure_idx" ON "staff_procedures" USING btree ("procedure_id");--> statement-breakpoint
CREATE UNIQUE INDEX "staff_procedures_unique_idx" ON "staff_procedures" USING btree ("staff_id","procedure_id");--> statement-breakpoint
CREATE UNIQUE INDEX "supply_chains_code_idx" ON "supply_chains" USING btree ("chain_code");--> statement-breakpoint
CREATE INDEX "supply_chains_caravan_idx" ON "supply_chains" USING btree ("caravan_id");--> statement-breakpoint
CREATE INDEX "supply_chains_route_idx" ON "supply_chains" USING btree ("route_id");--> statement-breakpoint
CREATE INDEX "testimonials_visible_idx" ON "testimonials" USING btree ("is_visible");--> statement-breakpoint
CREATE UNIQUE INDEX "testimonials_source_external_idx" ON "testimonials" USING btree ("source","external_id");--> statement-breakpoint
CREATE UNIQUE INDEX "trade_routes_code_idx" ON "trade_routes" USING btree ("route_code");--> statement-breakpoint
CREATE INDEX "trade_routes_origin_idx" ON "trade_routes" USING btree ("origin_waypoint_id");--> statement-breakpoint
CREATE INDEX "trade_routes_destination_idx" ON "trade_routes" USING btree ("destination_waypoint_id");--> statement-breakpoint
CREATE INDEX "trade_routes_active_idx" ON "trade_routes" USING btree ("active_flag");--> statement-breakpoint
CREATE UNIQUE INDEX "traveler_manifests_code_idx" ON "traveler_manifests" USING btree ("manifest_code");--> statement-breakpoint
CREATE INDEX "traveler_manifests_caravan_idx" ON "traveler_manifests" USING btree ("caravan_id");--> statement-breakpoint
CREATE INDEX "traveler_manifests_itinerary_idx" ON "traveler_manifests" USING btree ("itinerary_id");--> statement-breakpoint
CREATE INDEX "traveler_manifests_authority_idx" ON "traveler_manifests" USING btree ("permit_authority_id");--> statement-breakpoint
CREATE INDEX "traveler_manifests_permit_number_idx" ON "traveler_manifests" USING btree ("permit_number");