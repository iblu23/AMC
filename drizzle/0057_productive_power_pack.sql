CREATE TYPE "public"."admin_user_role" AS ENUM('superadmin', 'admin', 'user');--> statement-breakpoint
CREATE TYPE "public"."procedure_treatment_block_type" AS ENUM('rich_text', 'image', 'diagram', 'link', 'document', 'embed', 'faq');--> statement-breakpoint
CREATE TYPE "public"."procedure_treatment_status" AS ENUM('draft', 'in_review', 'approved', 'scheduled', 'published', 'archived');--> statement-breakpoint
CREATE TYPE "public"."redirect_type" AS ENUM('permanent', 'temporary', 'permanent_repost');--> statement-breakpoint
CREATE TYPE "public"."superadmin_audit_status" AS ENUM('success', 'failure', 'warning');--> statement-breakpoint
ALTER TYPE "public"."price_change_type" ADD VALUE 'delete' BEFORE 'duplicate';--> statement-breakpoint
CREATE TABLE "ai_approvals" (
	"id" serial PRIMARY KEY NOT NULL,
	"generation_id" integer NOT NULL,
	"stage" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"approver_id" integer,
	"approver_role" text,
	"decision" text,
	"comments" text,
	"requested_at" timestamp,
	"responded_at" timestamp,
	"medical_reviewer_id" integer,
	"medical_credentials" text,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_content_diffs" (
	"id" serial PRIMARY KEY NOT NULL,
	"from_generation_id" integer NOT NULL,
	"to_generation_id" integer NOT NULL,
	"field_diffs" json NOT NULL,
	"overall_change_type" text,
	"change_summary" text,
	"similarity_score" numeric(5, 2),
	"fields_changed" integer DEFAULT 0 NOT NULL,
	"diff_trigger" text,
	"triggered_by" integer,
	"trigger_reason" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_generation_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"entity_type" "content_entity_type" NOT NULL,
	"entity_id" integer NOT NULL,
	"generation_version" integer NOT NULL,
	"prompt_version" text NOT NULL,
	"model_version" text NOT NULL,
	"input_prompt" text NOT NULL,
	"input_context" json,
	"generated_content" text NOT NULL,
	"generated_fields" json NOT NULL,
	"trust_score" integer,
	"hallucination_risk_level" text,
	"hallucination_flags" json,
	"processing_time_ms" integer,
	"tokens_used" integer,
	"temperature" numeric(3, 2),
	"approval_status" text DEFAULT 'pending',
	"medical_review_status" text,
	"medical_reviewer_id" integer,
	"medical_reviewed_at" timestamp,
	"approved_by" integer,
	"approved_at" timestamp,
	"approval_notes" text,
	"is_active" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_hallucination_flags" (
	"id" serial PRIMARY KEY NOT NULL,
	"generation_id" integer NOT NULL,
	"risk_level" text NOT NULL,
	"risk_score" integer NOT NULL,
	"flagged_fields" json NOT NULL,
	"risk_factors" json,
	"validation_status" text DEFAULT 'pending',
	"validated_by" integer,
	"validated_at" timestamp,
	"validation_notes" text,
	"resolution" text,
	"resolution_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_prompt_templates" (
	"id" serial PRIMARY KEY NOT NULL,
	"template_name" text NOT NULL,
	"template_version" text NOT NULL,
	"entity_type" "content_entity_type" NOT NULL,
	"system_prompt" text NOT NULL,
	"user_prompt_template" text NOT NULL,
	"model_name" text NOT NULL,
	"temperature" numeric(3, 2) DEFAULT '0.1',
	"max_tokens" integer DEFAULT 2048,
	"validation_rules" json,
	"is_active" integer DEFAULT 1 NOT NULL,
	"is_default" integer DEFAULT 0 NOT NULL,
	"description" text,
	"created_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_modules" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"label" text NOT NULL,
	"description" text,
	"icon" text,
	"route" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auto_link_recommendations" (
	"id" serial PRIMARY KEY NOT NULL,
	"source_node_id" integer NOT NULL,
	"target_node_id" integer NOT NULL,
	"recommendation_type" text NOT NULL,
	"suggested_anchor_texts" json DEFAULT '[]'::json,
	"suggested_context" text,
	"relevance_score" numeric(5, 2) DEFAULT '0',
	"expected_traffic_value" numeric(10, 2) DEFAULT '0',
	"authority_impact" numeric(5, 2) DEFAULT '0',
	"status" text DEFAULT 'pending',
	"reviewed_by" integer,
	"reviewed_at" timestamp,
	"implementation_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "bulk_action_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"action" text NOT NULL,
	"entity" text,
	"params" json,
	"affected_count" integer DEFAULT 0 NOT NULL,
	"dry_run" integer DEFAULT 0 NOT NULL,
	"changeset" json,
	"triggered_by" integer,
	"approved_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bulk_pending_approvals" (
	"id" serial PRIMARY KEY NOT NULL,
	"action" text NOT NULL,
	"entity" text,
	"params" json NOT NULL,
	"affected_count" integer DEFAULT 0 NOT NULL,
	"preview" json,
	"status" text DEFAULT 'pending' NOT NULL,
	"requested_by" integer,
	"reviewed_by" integer,
	"review_note" text,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "citation_sources" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"url" text NOT NULL,
	"category" text DEFAULT 'general' NOT NULL,
	"nap_status" text DEFAULT 'unchecked' NOT NULL,
	"last_checked_at" timestamp,
	"listed_name" text,
	"listed_phone" text,
	"listed_address" text,
	"notes" text,
	"is_monitored" integer DEFAULT 1 NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clinic_nap_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"clinic_name" text DEFAULT 'ART MEDICAL CENTER AMC' NOT NULL,
	"legal_name" text,
	"email" text,
	"phone_primary" text,
	"phone_primary_formatted" text,
	"phone_secondary" text,
	"phone_secondary_formatted" text,
	"street_address" text,
	"address_locality" text,
	"address_region" text,
	"postal_code" text,
	"address_country" text DEFAULT 'PL',
	"latitude" numeric(11, 8),
	"longitude" numeric(11, 8),
	"opening_hours" json,
	"price_range" text,
	"founding_date" text,
	"map_url" text,
	"logo_url" text,
	"social_links" json,
	"gbp_account_id" text,
	"gbp_location_id" text,
	"gbp_refresh_token_enc" text,
	"gbp_last_synced_at" timestamp,
	"gbp_sync_status" text,
	"gbp_nap_diff" json,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"updated_by" integer
);
--> statement-breakpoint
CREATE TABLE "cluster_memberships" (
	"id" serial PRIMARY KEY NOT NULL,
	"cluster_id" integer NOT NULL,
	"node_id" integer NOT NULL,
	"membership_type" text DEFAULT 'spoke',
	"relevance_score" numeric(5, 2) DEFAULT '0',
	"semantic_distance" numeric(8, 6) DEFAULT '0',
	"intra_cluster_links" integer DEFAULT 0,
	"cluster_authority_contribution" numeric(5, 2) DEFAULT '0',
	"joined_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_clusters" (
	"id" serial PRIMARY KEY NOT NULL,
	"cluster_type" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"locale" text DEFAULT 'pl' NOT NULL,
	"topic_keywords" json DEFAULT '[]'::json,
	"primary_keyword" text,
	"centroid_vector" json,
	"member_count" integer DEFAULT 0,
	"total_authority" numeric(10, 2) DEFAULT '0',
	"avg_authority" numeric(5, 2) DEFAULT '0',
	"internal_link_density" numeric(5, 2) DEFAULT '0',
	"parent_cluster_id" integer,
	"hierarchy_level" integer DEFAULT 0,
	"is_active" integer DEFAULT 1,
	"is_auto_generated" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "content_clusters_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "doctor_procedure_landing_pages" (
	"id" serial PRIMARY KEY NOT NULL,
	"staff_id" integer NOT NULL,
	"procedure_id" integer NOT NULL,
	"location_id" integer NOT NULL,
	"page_slug" text NOT NULL,
	"title_variant" text,
	"description_variant" text,
	"h1_override" text,
	"focus_keywords" text,
	"canonical_url" text,
	"schema_markup" json,
	"ai_generated_content" text,
	"ai_content_status" "ai_content_status" DEFAULT 'pending',
	"ai_generated_at" timestamp,
	"ai_reviewed_at" timestamp,
	"ai_reviewed_by" integer,
	"linked_news_ids" json,
	"is_published" integer DEFAULT 1 NOT NULL,
	"is_deleted" integer DEFAULT 0 NOT NULL,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "founder_photos" (
	"id" serial PRIMARY KEY NOT NULL,
	"staff_id" integer,
	"display_name" text,
	"display_title" text,
	"filename" text,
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
	"is_featured" integer DEFAULT 0 NOT NULL,
	"is_active" integer DEFAULT 1 NOT NULL,
	"size" integer,
	"mime_type" text,
	"width" integer,
	"height" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fx_daily_snapshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"business_date" text NOT NULL,
	"rates_json" json NOT NULL,
	"effective_rates_json" json NOT NULL,
	"settings_json" json NOT NULL,
	"source" text DEFAULT 'NBP' NOT NULL,
	"revision" text NOT NULL,
	"rate_count" integer DEFAULT 0 NOT NULL,
	"is_fallback" integer DEFAULT 0 NOT NULL,
	"fetched_at" text,
	"captured_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "fx_daily_snapshots_business_date_unique" UNIQUE("business_date")
);
--> statement-breakpoint
CREATE TABLE "fx_rate_revisions" (
	"id" serial PRIMARY KEY NOT NULL,
	"revision" text NOT NULL,
	"effective_date" text NOT NULL,
	"fetched_at" text NOT NULL,
	"source" text DEFAULT 'NBP' NOT NULL,
	"rate_count" integer DEFAULT 0 NOT NULL,
	"rates_hash" text DEFAULT '' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "fx_rate_revisions_revision_unique" UNIQUE("revision")
);
--> statement-breakpoint
CREATE TABLE "keyword_clusters" (
	"id" serial PRIMARY KEY NOT NULL,
	"cluster_name" text NOT NULL,
	"primary_keyword" text NOT NULL,
	"variants" json DEFAULT '[]'::json NOT NULL,
	"entity_type" text,
	"location_id" integer,
	"assigned_content_location_id" integer,
	"search_volume_estimate" integer,
	"competition_level" text,
	"is_active" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "link_graph_computation_queue" (
	"id" serial PRIMARY KEY NOT NULL,
	"computation_type" text NOT NULL,
	"priority" integer DEFAULT 5,
	"status" text DEFAULT 'pending',
	"entity_type_filter" text,
	"cluster_id_filter" integer,
	"locale_filter" text,
	"job_params" json DEFAULT '{}'::json,
	"result_data" json DEFAULT '{}'::json,
	"error_message" text,
	"started_at" timestamp,
	"completed_at" timestamp,
	"processed_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "link_graph_edges" (
	"id" serial PRIMARY KEY NOT NULL,
	"source_node_id" integer NOT NULL,
	"target_node_id" integer NOT NULL,
	"link_type" text DEFAULT 'contextual' NOT NULL,
	"anchor_text" text,
	"anchor_text_hash" text,
	"is_optimized" integer DEFAULT 0,
	"relevance_score" numeric(5, 2) DEFAULT '0',
	"click_probability" numeric(5, 2) DEFAULT '0',
	"traffic_value" numeric(10, 2) DEFAULT '0',
	"authority_flow" numeric(8, 6) DEFAULT '0',
	"is_active" integer DEFAULT 1,
	"is_auto_generated" integer DEFAULT 0,
	"is_broken" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"last_validated_at" timestamp,
	"last_clicked_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "link_graph_nodes" (
	"id" serial PRIMARY KEY NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" integer NOT NULL,
	"locale" text DEFAULT 'pl' NOT NULL,
	"url_path" text NOT NULL,
	"title" text,
	"meta_description" text,
	"content_hash" text,
	"authority_score" numeric(5, 2) DEFAULT '0',
	"pagerank_score" numeric(8, 6) DEFAULT '0',
	"click_depth" integer DEFAULT 0,
	"word_count" integer DEFAULT 0,
	"topic_keywords" json DEFAULT '[]'::json,
	"semantic_vector" json,
	"is_orphan" integer DEFAULT 0,
	"is_hub" integer DEFAULT 0,
	"is_cornerstone" integer DEFAULT 0,
	"pageviews_30d" integer DEFAULT 0,
	"avg_time_on_page" integer DEFAULT 0,
	"bounce_rate" numeric(5, 2) DEFAULT '0',
	"first_seen_at" timestamp DEFAULT now() NOT NULL,
	"last_crawled_at" timestamp,
	"last_updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media_quota_policies" (
	"id" serial PRIMARY KEY NOT NULL,
	"scope_type" text NOT NULL,
	"scope_id" text NOT NULL,
	"max_assets" integer,
	"max_bytes" integer,
	"max_file_size_bytes" integer,
	"allowed_mime_types" json,
	"uploads_per_minute" integer DEFAULT 30 NOT NULL,
	"is_active" integer DEFAULT 1 NOT NULL,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "orphan_detection_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"node_id" integer NOT NULL,
	"detection_reason" text NOT NULL,
	"incoming_link_count" integer DEFAULT 0,
	"outgoing_link_count" integer DEFAULT 0,
	"click_depth_at_detection" integer DEFAULT 0,
	"authority_score_at_detection" numeric(5, 2) DEFAULT '0',
	"resolved_at" timestamp,
	"resolution_action" text,
	"resolved_by" integer,
	"detected_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "page_index_status" (
	"id" serial PRIMARY KEY NOT NULL,
	"page_key" text NOT NULL,
	"locale" text DEFAULT 'pl' NOT NULL,
	"url" text NOT NULL,
	"index_status" text DEFAULT 'unknown' NOT NULL,
	"coverage_state" text,
	"last_crawl" timestamp,
	"sitemap_submitted" integer DEFAULT 0 NOT NULL,
	"robots_txt_state" text,
	"googlebot_blocked" integer DEFAULT 0 NOT NULL,
	"page_fetch_state" text,
	"crawled_as" text,
	"user_declared_canonical" text,
	"google_selected_canonical" text,
	"mobile_usability" text,
	"rich_results" json,
	"enhancements" json,
	"gsc_last_updated" timestamp,
	"synced_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "page_seo_overrides" (
	"id" serial PRIMARY KEY NOT NULL,
	"page_key" text NOT NULL,
	"locale" text NOT NULL,
	"title_tag" text,
	"meta_description" text,
	"canonical_url" text,
	"h1_override" text,
	"focus_keywords" text,
	"meta_robots" text,
	"noindex" integer DEFAULT 0 NOT NULL,
	"og_title" text,
	"og_description" text,
	"og_image_url" text,
	"og_image_alt" text,
	"twitter_card" text,
	"twitter_title" text,
	"twitter_description" text,
	"hreflang_overrides" json,
	"schema_markup" json,
	"breadcrumbs_enabled" integer DEFAULT 1 NOT NULL,
	"seo_score" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "partners" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"logo_url" text NOT NULL,
	"logo_alt" text,
	"website_url" text,
	"is_active" integer DEFAULT 1 NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_catalog_entry_staff" (
	"id" serial PRIMARY KEY NOT NULL,
	"price_catalog_entry_id" integer NOT NULL,
	"staff_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_manager_subcategory_options" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"localized_labels" json,
	"order_index" integer DEFAULT 0 NOT NULL,
	"is_visible" integer DEFAULT 1 NOT NULL,
	"is_deleted" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "procedure_media_assets" (
	"id" serial PRIMARY KEY NOT NULL,
	"procedure_id" integer NOT NULL,
	"media_type" text NOT NULL,
	"storage_provider" text DEFAULT 'r2' NOT NULL,
	"scope_type" text DEFAULT 'organization' NOT NULL,
	"scope_id" text DEFAULT 'default' NOT NULL,
	"original_name" text,
	"filename" text NOT NULL,
	"url" text NOT NULL,
	"cdn_url" text,
	"storage_key" text,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"width" integer,
	"height" integer,
	"duration_seconds" integer,
	"poster_url" text,
	"captions" json,
	"tags" json,
	"status" text DEFAULT 'active' NOT NULL,
	"created_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "procedure_media_upload_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"procedure_id" integer NOT NULL,
	"scope_type" text DEFAULT 'organization' NOT NULL,
	"scope_id" text DEFAULT 'default' NOT NULL,
	"upload_type" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"mime_type" text NOT NULL,
	"original_name" text NOT NULL,
	"filename" text NOT NULL,
	"total_bytes" integer NOT NULL,
	"chunk_size_bytes" integer NOT NULL,
	"total_chunks" integer NOT NULL,
	"received_chunks" json,
	"assembled_path" text,
	"storage_upload_id" text,
	"storage_object_key" text,
	"storage_parts" json,
	"created_by" integer,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "procedure_treatment_audit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"treatment_id" integer,
	"procedure_id" integer NOT NULL,
	"locale" varchar(10) DEFAULT 'pl' NOT NULL,
	"action" varchar(64) NOT NULL,
	"actor_id" integer,
	"diff" json,
	"metadata" json,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "procedure_treatment_comments" (
	"id" serial PRIMARY KEY NOT NULL,
	"treatment_id" integer NOT NULL,
	"procedure_id" integer NOT NULL,
	"locale" varchar(10) DEFAULT 'pl' NOT NULL,
	"comment" text NOT NULL,
	"is_resolved" integer DEFAULT 0 NOT NULL,
	"created_by" integer,
	"resolved_by" integer,
	"resolved_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "procedure_treatment_versions" (
	"id" serial PRIMARY KEY NOT NULL,
	"treatment_id" integer NOT NULL,
	"procedure_id" integer NOT NULL,
	"locale" varchar(10) DEFAULT 'pl' NOT NULL,
	"version_number" integer NOT NULL,
	"snapshot" json NOT NULL,
	"change_summary" text,
	"created_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "procedure_treatments" (
	"id" serial PRIMARY KEY NOT NULL,
	"procedure_id" integer NOT NULL,
	"locale" varchar(10) DEFAULT 'pl' NOT NULL,
	"duration" text,
	"objective" text,
	"scope" text,
	"about_procedure" text,
	"indications" text,
	"effects" text,
	"procedure_course" text,
	"consultation_and_qualification" text,
	"preparation_for_procedure" text,
	"convalescence" text,
	"contraindications" text,
	"possible_complications" text,
	"prerequisites" json,
	"workflow_inputs" json,
	"workflow_outputs" json,
	"workflow_steps" json,
	"workflow_roles" json,
	"workflow_responsibilities" json,
	"workflow_approvals" json,
	"workflow_dependencies" json,
	"workflow_attachments" json,
	"custom_field_definitions" json,
	"runtime_field_schema" json,
	"runtime_field_values" json,
	"workflow_version" integer DEFAULT 1 NOT NULL,
	"rich_content_blocks" json,
	"editorial_status" "procedure_treatment_status" DEFAULT 'draft' NOT NULL,
	"editorial_notes" text,
	"content_tags" json,
	"content_categories" json,
	"related_treatments" json,
	"scheduled_publish_at" timestamp,
	"published_at" timestamp,
	"unpublished_at" timestamp,
	"approved_by" integer,
	"approved_at" timestamp,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "redirects" (
	"id" serial PRIMARY KEY NOT NULL,
	"source_path" text NOT NULL,
	"destination_path" text NOT NULL,
	"type" "redirect_type" DEFAULT 'permanent' NOT NULL,
	"is_active" integer DEFAULT 1 NOT NULL,
	"hit_count" integer DEFAULT 0 NOT NULL,
	"last_hit_at" timestamp,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "review_automation_config" (
	"id" serial PRIMARY KEY NOT NULL,
	"is_enabled" integer DEFAULT 0 NOT NULL,
	"delay_days" integer DEFAULT 7 NOT NULL,
	"gbp_review_link" text,
	"email_subject" text DEFAULT 'Jak oceniasz wizytę w AMC?' NOT NULL,
	"email_template_html" text,
	"email_template_text" text,
	"require_gdpr_marketing" integer DEFAULT 1 NOT NULL,
	"max_requests_per_patient" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"updated_by" integer
);
--> statement-breakpoint
CREATE TABLE "review_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"booking_id" integer,
	"patient_email_hash" text NOT NULL,
	"channel" text DEFAULT 'email' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"gdpr_consent_confirmed" integer DEFAULT 0 NOT NULL,
	"sent_at" timestamp,
	"opened_at" timestamp,
	"completed_at" timestamp,
	"unsubscribe_token" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "role_module_access" (
	"id" serial PRIMARY KEY NOT NULL,
	"role" text NOT NULL,
	"module_slug" text NOT NULL,
	"allowed_actions" json DEFAULT '[]'::json NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seo_digest_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"digest_period_start" timestamp NOT NULL,
	"digest_period_end" timestamp NOT NULL,
	"total_issues" integer DEFAULT 0 NOT NULL,
	"new_issues" integer DEFAULT 0 NOT NULL,
	"resolved_issues" integer DEFAULT 0 NOT NULL,
	"broken_links" integer DEFAULT 0 NOT NULL,
	"soft_404s" integer DEFAULT 0 NOT NULL,
	"orphan_pages" integer DEFAULT 0 NOT NULL,
	"top_affected_entities" json,
	"triggered_by" text DEFAULT 'manual' NOT NULL,
	"triggered_by_admin_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seo_link_issues" (
	"id" serial PRIMARY KEY NOT NULL,
	"source_entity" text NOT NULL,
	"source_id" integer NOT NULL,
	"source_slug" text,
	"source_title" text,
	"issue_type" text NOT NULL,
	"href" text,
	"http_status" integer,
	"is_resolved" integer DEFAULT 0 NOT NULL,
	"resolved_at" timestamp,
	"resolved_by" integer,
	"first_seen_at" timestamp DEFAULT now() NOT NULL,
	"last_seen_at" timestamp DEFAULT now() NOT NULL,
	"last_scan_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "superadmin_activity_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer,
	"action" text NOT NULL,
	"resource_type" text NOT NULL,
	"resource_id" text NOT NULL,
	"status" "superadmin_audit_status" DEFAULT 'success' NOT NULL,
	"request_id" text,
	"ip_address" text,
	"user_agent" text,
	"before_state" json,
	"after_state" json,
	"metadata" json,
	"occurred_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admin_users" ADD COLUMN "permissions" json DEFAULT '[]'::json NOT NULL;--> statement-breakpoint
ALTER TABLE "content_locations" ADD COLUMN "scheduled_publish_at" timestamp;--> statement-breakpoint
ALTER TABLE "content_locations" ADD COLUMN "auto_expire_at" timestamp;--> statement-breakpoint
ALTER TABLE "news" ADD COLUMN "is_featured" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "news" ADD COLUMN "display_published_at" timestamp;--> statement-breakpoint
ALTER TABLE "patient_content" ADD COLUMN "medically_reviewed_by" integer;--> statement-breakpoint
ALTER TABLE "patient_content" ADD COLUMN "medically_reviewed_at" timestamp;--> statement-breakpoint
ALTER TABLE "patient_content" ADD COLUMN "last_updated_at" timestamp;--> statement-breakpoint
ALTER TABLE "patient_content" ADD COLUMN "citations" json;--> statement-breakpoint
ALTER TABLE "price_catalog_entries" ADD COLUMN "subcategory_id" integer;--> statement-breakpoint
ALTER TABLE "price_catalog_entries" ADD COLUMN "category_id" integer;--> statement-breakpoint
ALTER TABLE "procedures" ADD COLUMN "category_id" integer;--> statement-breakpoint
ALTER TABLE "procedures" ADD COLUMN "schema_markup" json;--> statement-breakpoint
ALTER TABLE "procedures" ADD COLUMN "medically_reviewed_by" integer;--> statement-breakpoint
ALTER TABLE "procedures" ADD COLUMN "medically_reviewed_at" timestamp;--> statement-breakpoint
ALTER TABLE "procedures" ADD COLUMN "last_updated_at" timestamp;--> statement-breakpoint
ALTER TABLE "procedures" ADD COLUMN "citations" json;--> statement-breakpoint
ALTER TABLE "ai_approvals" ADD CONSTRAINT "ai_approvals_generation_id_ai_generation_history_id_fk" FOREIGN KEY ("generation_id") REFERENCES "public"."ai_generation_history"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_approvals" ADD CONSTRAINT "ai_approvals_approver_id_admin_users_id_fk" FOREIGN KEY ("approver_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_approvals" ADD CONSTRAINT "ai_approvals_medical_reviewer_id_staff_id_fk" FOREIGN KEY ("medical_reviewer_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_content_diffs" ADD CONSTRAINT "ai_content_diffs_from_generation_id_ai_generation_history_id_fk" FOREIGN KEY ("from_generation_id") REFERENCES "public"."ai_generation_history"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_content_diffs" ADD CONSTRAINT "ai_content_diffs_to_generation_id_ai_generation_history_id_fk" FOREIGN KEY ("to_generation_id") REFERENCES "public"."ai_generation_history"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_content_diffs" ADD CONSTRAINT "ai_content_diffs_triggered_by_admin_users_id_fk" FOREIGN KEY ("triggered_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_generation_history" ADD CONSTRAINT "ai_generation_history_medical_reviewer_id_staff_id_fk" FOREIGN KEY ("medical_reviewer_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_generation_history" ADD CONSTRAINT "ai_generation_history_approved_by_admin_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_hallucination_flags" ADD CONSTRAINT "ai_hallucination_flags_generation_id_ai_generation_history_id_fk" FOREIGN KEY ("generation_id") REFERENCES "public"."ai_generation_history"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_hallucination_flags" ADD CONSTRAINT "ai_hallucination_flags_validated_by_admin_users_id_fk" FOREIGN KEY ("validated_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_prompt_templates" ADD CONSTRAINT "ai_prompt_templates_created_by_admin_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auto_link_recommendations" ADD CONSTRAINT "auto_link_recommendations_source_node_id_link_graph_nodes_id_fk" FOREIGN KEY ("source_node_id") REFERENCES "public"."link_graph_nodes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auto_link_recommendations" ADD CONSTRAINT "auto_link_recommendations_target_node_id_link_graph_nodes_id_fk" FOREIGN KEY ("target_node_id") REFERENCES "public"."link_graph_nodes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auto_link_recommendations" ADD CONSTRAINT "auto_link_recommendations_reviewed_by_admin_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bulk_action_log" ADD CONSTRAINT "bulk_action_log_triggered_by_admin_users_id_fk" FOREIGN KEY ("triggered_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bulk_action_log" ADD CONSTRAINT "bulk_action_log_approved_by_admin_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bulk_pending_approvals" ADD CONSTRAINT "bulk_pending_approvals_requested_by_admin_users_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bulk_pending_approvals" ADD CONSTRAINT "bulk_pending_approvals_reviewed_by_admin_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cluster_memberships" ADD CONSTRAINT "cluster_memberships_cluster_id_content_clusters_id_fk" FOREIGN KEY ("cluster_id") REFERENCES "public"."content_clusters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cluster_memberships" ADD CONSTRAINT "cluster_memberships_node_id_link_graph_nodes_id_fk" FOREIGN KEY ("node_id") REFERENCES "public"."link_graph_nodes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor_procedure_landing_pages" ADD CONSTRAINT "doctor_procedure_landing_pages_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor_procedure_landing_pages" ADD CONSTRAINT "doctor_procedure_landing_pages_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor_procedure_landing_pages" ADD CONSTRAINT "doctor_procedure_landing_pages_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor_procedure_landing_pages" ADD CONSTRAINT "doctor_procedure_landing_pages_ai_reviewed_by_admin_users_id_fk" FOREIGN KEY ("ai_reviewed_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "founder_photos" ADD CONSTRAINT "founder_photos_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "keyword_clusters" ADD CONSTRAINT "keyword_clusters_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "keyword_clusters" ADD CONSTRAINT "keyword_clusters_assigned_content_location_id_content_locations_id_fk" FOREIGN KEY ("assigned_content_location_id") REFERENCES "public"."content_locations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "link_graph_edges" ADD CONSTRAINT "link_graph_edges_source_node_id_link_graph_nodes_id_fk" FOREIGN KEY ("source_node_id") REFERENCES "public"."link_graph_nodes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "link_graph_edges" ADD CONSTRAINT "link_graph_edges_target_node_id_link_graph_nodes_id_fk" FOREIGN KEY ("target_node_id") REFERENCES "public"."link_graph_nodes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_quota_policies" ADD CONSTRAINT "media_quota_policies_updated_by_admin_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orphan_detection_log" ADD CONSTRAINT "orphan_detection_log_node_id_link_graph_nodes_id_fk" FOREIGN KEY ("node_id") REFERENCES "public"."link_graph_nodes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orphan_detection_log" ADD CONSTRAINT "orphan_detection_log_resolved_by_admin_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_catalog_entry_staff" ADD CONSTRAINT "price_catalog_entry_staff_price_catalog_entry_id_price_catalog_entries_id_fk" FOREIGN KEY ("price_catalog_entry_id") REFERENCES "public"."price_catalog_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_catalog_entry_staff" ADD CONSTRAINT "price_catalog_entry_staff_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_media_assets" ADD CONSTRAINT "procedure_media_assets_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_media_assets" ADD CONSTRAINT "procedure_media_assets_created_by_admin_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_media_upload_sessions" ADD CONSTRAINT "procedure_media_upload_sessions_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_media_upload_sessions" ADD CONSTRAINT "procedure_media_upload_sessions_created_by_admin_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_treatment_audit_logs" ADD CONSTRAINT "procedure_treatment_audit_logs_treatment_id_procedure_treatments_id_fk" FOREIGN KEY ("treatment_id") REFERENCES "public"."procedure_treatments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_treatment_audit_logs" ADD CONSTRAINT "procedure_treatment_audit_logs_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_treatment_audit_logs" ADD CONSTRAINT "procedure_treatment_audit_logs_actor_id_admin_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_treatment_comments" ADD CONSTRAINT "procedure_treatment_comments_treatment_id_procedure_treatments_id_fk" FOREIGN KEY ("treatment_id") REFERENCES "public"."procedure_treatments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_treatment_comments" ADD CONSTRAINT "procedure_treatment_comments_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_treatment_comments" ADD CONSTRAINT "procedure_treatment_comments_created_by_admin_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_treatment_comments" ADD CONSTRAINT "procedure_treatment_comments_resolved_by_admin_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_treatment_versions" ADD CONSTRAINT "procedure_treatment_versions_treatment_id_procedure_treatments_id_fk" FOREIGN KEY ("treatment_id") REFERENCES "public"."procedure_treatments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_treatment_versions" ADD CONSTRAINT "procedure_treatment_versions_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_treatment_versions" ADD CONSTRAINT "procedure_treatment_versions_created_by_admin_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_treatments" ADD CONSTRAINT "procedure_treatments_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_treatments" ADD CONSTRAINT "procedure_treatments_approved_by_admin_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_treatments" ADD CONSTRAINT "procedure_treatments_created_by_admin_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedure_treatments" ADD CONSTRAINT "procedure_treatments_updated_by_admin_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seo_digest_log" ADD CONSTRAINT "seo_digest_log_triggered_by_admin_id_admin_users_id_fk" FOREIGN KEY ("triggered_by_admin_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seo_link_issues" ADD CONSTRAINT "seo_link_issues_resolved_by_admin_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "superadmin_activity_log" ADD CONSTRAINT "superadmin_activity_log_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_approvals_gen_idx" ON "ai_approvals" USING btree ("generation_id");--> statement-breakpoint
CREATE INDEX "ai_approvals_stage_idx" ON "ai_approvals" USING btree ("stage");--> statement-breakpoint
CREATE INDEX "ai_approvals_status_idx" ON "ai_approvals" USING btree ("status");--> statement-breakpoint
CREATE INDEX "ai_approvals_approver_idx" ON "ai_approvals" USING btree ("approver_id");--> statement-breakpoint
CREATE INDEX "ai_content_diffs_from_idx" ON "ai_content_diffs" USING btree ("from_generation_id");--> statement-breakpoint
CREATE INDEX "ai_content_diffs_to_idx" ON "ai_content_diffs" USING btree ("to_generation_id");--> statement-breakpoint
CREATE INDEX "ai_content_diffs_trigger_idx" ON "ai_content_diffs" USING btree ("diff_trigger");--> statement-breakpoint
CREATE INDEX "ai_gen_history_entity_idx" ON "ai_generation_history" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "ai_gen_history_version_idx" ON "ai_generation_history" USING btree ("entity_type","entity_id","generation_version");--> statement-breakpoint
CREATE INDEX "ai_gen_history_approval_idx" ON "ai_generation_history" USING btree ("approval_status");--> statement-breakpoint
CREATE INDEX "ai_gen_history_medical_idx" ON "ai_generation_history" USING btree ("medical_review_status");--> statement-breakpoint
CREATE INDEX "ai_gen_history_active_idx" ON "ai_generation_history" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "ai_gen_history_created_idx" ON "ai_generation_history" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "ai_hallucination_flags_gen_idx" ON "ai_hallucination_flags" USING btree ("generation_id");--> statement-breakpoint
CREATE INDEX "ai_hallucination_flags_risk_idx" ON "ai_hallucination_flags" USING btree ("risk_level");--> statement-breakpoint
CREATE INDEX "ai_hallucination_flags_status_idx" ON "ai_hallucination_flags" USING btree ("validation_status");--> statement-breakpoint
CREATE UNIQUE INDEX "ai_prompt_templates_name_version_idx" ON "ai_prompt_templates" USING btree ("template_name","template_version");--> statement-breakpoint
CREATE INDEX "ai_prompt_templates_entity_idx" ON "ai_prompt_templates" USING btree ("entity_type");--> statement-breakpoint
CREATE INDEX "ai_prompt_templates_active_idx" ON "ai_prompt_templates" USING btree ("is_active");--> statement-breakpoint
CREATE UNIQUE INDEX "app_modules_slug_idx" ON "app_modules" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "app_modules_sort_idx" ON "app_modules" USING btree ("sort_order");--> statement-breakpoint
CREATE INDEX "app_modules_active_idx" ON "app_modules" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "link_rec_source_idx" ON "auto_link_recommendations" USING btree ("source_node_id");--> statement-breakpoint
CREATE INDEX "link_rec_target_idx" ON "auto_link_recommendations" USING btree ("target_node_id");--> statement-breakpoint
CREATE INDEX "link_rec_type_idx" ON "auto_link_recommendations" USING btree ("recommendation_type");--> statement-breakpoint
CREATE INDEX "link_rec_status_idx" ON "auto_link_recommendations" USING btree ("status");--> statement-breakpoint
CREATE INDEX "link_rec_score_idx" ON "auto_link_recommendations" USING btree ("relevance_score");--> statement-breakpoint
CREATE UNIQUE INDEX "link_rec_unique_idx" ON "auto_link_recommendations" USING btree ("source_node_id","target_node_id","recommendation_type");--> statement-breakpoint
CREATE INDEX "bulk_action_log_action_idx" ON "bulk_action_log" USING btree ("action");--> statement-breakpoint
CREATE INDEX "bulk_action_log_triggered_idx" ON "bulk_action_log" USING btree ("triggered_by");--> statement-breakpoint
CREATE INDEX "bulk_action_log_created_idx" ON "bulk_action_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "bulk_pending_approvals_status_idx" ON "bulk_pending_approvals" USING btree ("status");--> statement-breakpoint
CREATE INDEX "bulk_pending_approvals_req_idx" ON "bulk_pending_approvals" USING btree ("requested_by");--> statement-breakpoint
CREATE INDEX "bulk_pending_approvals_exp_idx" ON "bulk_pending_approvals" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "citation_sources_url_idx" ON "citation_sources" USING btree ("url");--> statement-breakpoint
CREATE INDEX "citation_sources_status_idx" ON "citation_sources" USING btree ("nap_status");--> statement-breakpoint
CREATE INDEX "citation_sources_category_idx" ON "citation_sources" USING btree ("category");--> statement-breakpoint
CREATE INDEX "cluster_members_cluster_idx" ON "cluster_memberships" USING btree ("cluster_id");--> statement-breakpoint
CREATE INDEX "cluster_members_node_idx" ON "cluster_memberships" USING btree ("node_id");--> statement-breakpoint
CREATE INDEX "cluster_members_type_idx" ON "cluster_memberships" USING btree ("membership_type");--> statement-breakpoint
CREATE UNIQUE INDEX "cluster_members_unique_idx" ON "cluster_memberships" USING btree ("cluster_id","node_id");--> statement-breakpoint
CREATE INDEX "clusters_type_idx" ON "content_clusters" USING btree ("cluster_type");--> statement-breakpoint
CREATE INDEX "clusters_locale_idx" ON "content_clusters" USING btree ("locale");--> statement-breakpoint
CREATE INDEX "clusters_slug_idx" ON "content_clusters" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "clusters_parent_idx" ON "content_clusters" USING btree ("parent_cluster_id");--> statement-breakpoint
CREATE INDEX "clusters_active_idx" ON "content_clusters" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "dplp_staff_idx" ON "doctor_procedure_landing_pages" USING btree ("staff_id");--> statement-breakpoint
CREATE INDEX "dplp_procedure_idx" ON "doctor_procedure_landing_pages" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX "dplp_location_idx" ON "doctor_procedure_landing_pages" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "dplp_published_idx" ON "doctor_procedure_landing_pages" USING btree ("is_published");--> statement-breakpoint
CREATE INDEX "dplp_deleted_idx" ON "doctor_procedure_landing_pages" USING btree ("is_deleted");--> statement-breakpoint
CREATE INDEX "dplp_slug_idx" ON "doctor_procedure_landing_pages" USING btree ("page_slug");--> statement-breakpoint
CREATE UNIQUE INDEX "dplp_unique_triple_idx" ON "doctor_procedure_landing_pages" USING btree ("staff_id","procedure_id","location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "dplp_location_slug_unique_idx" ON "doctor_procedure_landing_pages" USING btree ("location_id","page_slug");--> statement-breakpoint
CREATE INDEX "founder_photos_staff_idx" ON "founder_photos" USING btree ("staff_id");--> statement-breakpoint
CREATE INDEX "founder_photos_order_idx" ON "founder_photos" USING btree ("order_index");--> statement-breakpoint
CREATE INDEX "founder_photos_active_idx" ON "founder_photos" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "founder_photos_featured_idx" ON "founder_photos" USING btree ("is_featured");--> statement-breakpoint
CREATE INDEX "fx_daily_snapshots_business_date_idx" ON "fx_daily_snapshots" USING btree ("business_date");--> statement-breakpoint
CREATE INDEX "fx_daily_snapshots_captured_at_idx" ON "fx_daily_snapshots" USING btree ("captured_at");--> statement-breakpoint
CREATE INDEX "fx_rate_revisions_effective_date_idx" ON "fx_rate_revisions" USING btree ("effective_date");--> statement-breakpoint
CREATE INDEX "fx_rate_revisions_created_at_idx" ON "fx_rate_revisions" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "keyword_clusters_entity_idx" ON "keyword_clusters" USING btree ("entity_type");--> statement-breakpoint
CREATE INDEX "keyword_clusters_location_idx" ON "keyword_clusters" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "keyword_clusters_cl_idx" ON "keyword_clusters" USING btree ("assigned_content_location_id");--> statement-breakpoint
CREATE INDEX "link_queue_status_idx" ON "link_graph_computation_queue" USING btree ("status");--> statement-breakpoint
CREATE INDEX "link_queue_priority_idx" ON "link_graph_computation_queue" USING btree ("priority");--> statement-breakpoint
CREATE INDEX "link_queue_pending_idx" ON "link_graph_computation_queue" USING btree ("status","priority");--> statement-breakpoint
CREATE INDEX "link_edges_source_idx" ON "link_graph_edges" USING btree ("source_node_id");--> statement-breakpoint
CREATE INDEX "link_edges_target_idx" ON "link_graph_edges" USING btree ("target_node_id");--> statement-breakpoint
CREATE INDEX "link_edges_type_idx" ON "link_graph_edges" USING btree ("link_type");--> statement-breakpoint
CREATE INDEX "link_edges_relevance_idx" ON "link_graph_edges" USING btree ("relevance_score");--> statement-breakpoint
CREATE INDEX "link_edges_active_idx" ON "link_graph_edges" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "link_edges_broken_idx" ON "link_graph_edges" USING btree ("is_broken");--> statement-breakpoint
CREATE UNIQUE INDEX "link_edges_unique_idx" ON "link_graph_edges" USING btree ("source_node_id","target_node_id","link_type");--> statement-breakpoint
CREATE UNIQUE INDEX "link_nodes_entity_idx" ON "link_graph_nodes" USING btree ("entity_type","entity_id","locale");--> statement-breakpoint
CREATE INDEX "link_nodes_type_idx" ON "link_graph_nodes" USING btree ("entity_type");--> statement-breakpoint
CREATE INDEX "link_nodes_orphan_idx" ON "link_graph_nodes" USING btree ("is_orphan");--> statement-breakpoint
CREATE INDEX "link_nodes_authority_idx" ON "link_graph_nodes" USING btree ("authority_score");--> statement-breakpoint
CREATE INDEX "link_nodes_hub_idx" ON "link_graph_nodes" USING btree ("is_hub");--> statement-breakpoint
CREATE INDEX "link_nodes_cornerstone_idx" ON "link_graph_nodes" USING btree ("is_cornerstone");--> statement-breakpoint
CREATE UNIQUE INDEX "media_quota_policies_unique_scope_idx" ON "media_quota_policies" USING btree ("scope_type","scope_id");--> statement-breakpoint
CREATE INDEX "media_quota_policies_active_idx" ON "media_quota_policies" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "orphan_log_node_idx" ON "orphan_detection_log" USING btree ("node_id");--> statement-breakpoint
CREATE INDEX "orphan_log_reason_idx" ON "orphan_detection_log" USING btree ("detection_reason");--> statement-breakpoint
CREATE INDEX "orphan_log_unresolved_idx" ON "orphan_detection_log" USING btree ("resolved_at");--> statement-breakpoint
CREATE UNIQUE INDEX "page_index_status_page_locale_idx" ON "page_index_status" USING btree ("page_key","locale");--> statement-breakpoint
CREATE INDEX "page_index_status_status_idx" ON "page_index_status" USING btree ("index_status");--> statement-breakpoint
CREATE INDEX "page_index_status_synced_idx" ON "page_index_status" USING btree ("synced_at");--> statement-breakpoint
CREATE UNIQUE INDEX "page_seo_overrides_page_locale_idx" ON "page_seo_overrides" USING btree ("page_key","locale");--> statement-breakpoint
CREATE INDEX "page_seo_overrides_page_idx" ON "page_seo_overrides" USING btree ("page_key");--> statement-breakpoint
CREATE INDEX "partners_active_order_idx" ON "partners" USING btree ("is_active","order_index");--> statement-breakpoint
CREATE INDEX "pce_staff_entry_idx" ON "price_catalog_entry_staff" USING btree ("price_catalog_entry_id");--> statement-breakpoint
CREATE INDEX "pce_staff_staff_idx" ON "price_catalog_entry_staff" USING btree ("staff_id");--> statement-breakpoint
CREATE UNIQUE INDEX "pce_staff_unique_idx" ON "price_catalog_entry_staff" USING btree ("price_catalog_entry_id","staff_id");--> statement-breakpoint
CREATE INDEX "price_manager_subcategory_options_name_idx" ON "price_manager_subcategory_options" USING btree ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "price_manager_subcategory_options_slug_unique_idx" ON "price_manager_subcategory_options" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "price_manager_subcategory_options_order_idx" ON "price_manager_subcategory_options" USING btree ("order_index");--> statement-breakpoint
CREATE INDEX "price_manager_subcategory_options_visible_idx" ON "price_manager_subcategory_options" USING btree ("is_visible");--> statement-breakpoint
CREATE INDEX "procedure_media_assets_procedure_idx" ON "procedure_media_assets" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX "procedure_media_assets_media_type_idx" ON "procedure_media_assets" USING btree ("media_type");--> statement-breakpoint
CREATE INDEX "procedure_media_assets_scope_idx" ON "procedure_media_assets" USING btree ("scope_type","scope_id");--> statement-breakpoint
CREATE INDEX "procedure_media_assets_status_idx" ON "procedure_media_assets" USING btree ("status");--> statement-breakpoint
CREATE INDEX "procedure_media_assets_created_at_idx" ON "procedure_media_assets" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "procedure_media_upload_sessions_procedure_idx" ON "procedure_media_upload_sessions" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX "procedure_media_upload_sessions_status_idx" ON "procedure_media_upload_sessions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "procedure_media_upload_sessions_scope_idx" ON "procedure_media_upload_sessions" USING btree ("scope_type","scope_id");--> statement-breakpoint
CREATE INDEX "procedure_media_upload_sessions_expires_at_idx" ON "procedure_media_upload_sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "procedure_treatment_audit_logs_procedure_idx" ON "procedure_treatment_audit_logs" USING btree ("procedure_id");--> statement-breakpoint
CREATE INDEX "procedure_treatment_audit_logs_action_idx" ON "procedure_treatment_audit_logs" USING btree ("action");--> statement-breakpoint
CREATE INDEX "procedure_treatment_audit_logs_created_at_idx" ON "procedure_treatment_audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "procedure_treatment_comments_treatment_idx" ON "procedure_treatment_comments" USING btree ("treatment_id");--> statement-breakpoint
CREATE INDEX "procedure_treatment_comments_resolved_idx" ON "procedure_treatment_comments" USING btree ("is_resolved");--> statement-breakpoint
CREATE UNIQUE INDEX "procedure_treatment_versions_unique_idx" ON "procedure_treatment_versions" USING btree ("treatment_id","version_number");--> statement-breakpoint
CREATE INDEX "procedure_treatment_versions_procedure_idx" ON "procedure_treatment_versions" USING btree ("procedure_id");--> statement-breakpoint
CREATE UNIQUE INDEX "procedure_treatments_procedure_locale_unique_idx" ON "procedure_treatments" USING btree ("procedure_id","locale");--> statement-breakpoint
CREATE INDEX "procedure_treatments_status_idx" ON "procedure_treatments" USING btree ("editorial_status");--> statement-breakpoint
CREATE INDEX "procedure_treatments_published_at_idx" ON "procedure_treatments" USING btree ("published_at");--> statement-breakpoint
CREATE INDEX "procedure_treatments_scheduled_at_idx" ON "procedure_treatments" USING btree ("scheduled_publish_at");--> statement-breakpoint
CREATE UNIQUE INDEX "redirects_source_path_unique_idx" ON "redirects" USING btree ("source_path");--> statement-breakpoint
CREATE INDEX "redirects_source_path_idx" ON "redirects" USING btree ("source_path");--> statement-breakpoint
CREATE INDEX "redirects_destination_idx" ON "redirects" USING btree ("destination_path");--> statement-breakpoint
CREATE INDEX "redirects_active_idx" ON "redirects" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "redirects_last_hit_idx" ON "redirects" USING btree ("last_hit_at");--> statement-breakpoint
CREATE INDEX "review_requests_booking_idx" ON "review_requests" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "review_requests_status_idx" ON "review_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "review_requests_hash_idx" ON "review_requests" USING btree ("patient_email_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "review_requests_token_idx" ON "review_requests" USING btree ("unsubscribe_token");--> statement-breakpoint
CREATE UNIQUE INDEX "role_module_access_role_slug_idx" ON "role_module_access" USING btree ("role","module_slug");--> statement-breakpoint
CREATE INDEX "role_module_access_role_idx" ON "role_module_access" USING btree ("role");--> statement-breakpoint
CREATE INDEX "role_module_access_slug_idx" ON "role_module_access" USING btree ("module_slug");--> statement-breakpoint
CREATE INDEX "seo_digest_log_period_idx" ON "seo_digest_log" USING btree ("digest_period_start");--> statement-breakpoint
CREATE INDEX "seo_link_issues_entity_idx" ON "seo_link_issues" USING btree ("source_entity");--> statement-breakpoint
CREATE INDEX "seo_link_issues_issue_type_idx" ON "seo_link_issues" USING btree ("issue_type");--> statement-breakpoint
CREATE INDEX "seo_link_issues_resolved_idx" ON "seo_link_issues" USING btree ("is_resolved");--> statement-breakpoint
CREATE INDEX "seo_link_issues_last_scan_idx" ON "seo_link_issues" USING btree ("last_scan_at");--> statement-breakpoint
CREATE INDEX "superadmin_activity_action_idx" ON "superadmin_activity_log" USING btree ("action");--> statement-breakpoint
CREATE INDEX "superadmin_activity_user_idx" ON "superadmin_activity_log" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "superadmin_activity_resource_idx" ON "superadmin_activity_log" USING btree ("resource_type","resource_id");--> statement-breakpoint
CREATE INDEX "superadmin_activity_status_idx" ON "superadmin_activity_log" USING btree ("status");--> statement-breakpoint
CREATE INDEX "superadmin_activity_occurred_idx" ON "superadmin_activity_log" USING btree ("occurred_at");--> statement-breakpoint
ALTER TABLE "patient_content" ADD CONSTRAINT "patient_content_medically_reviewed_by_staff_id_fk" FOREIGN KEY ("medically_reviewed_by") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_catalog_entries" ADD CONSTRAINT "price_catalog_entries_category_id_procedure_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."procedure_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedures" ADD CONSTRAINT "procedures_category_id_procedure_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."procedure_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "procedures" ADD CONSTRAINT "procedures_medically_reviewed_by_staff_id_fk" FOREIGN KEY ("medically_reviewed_by") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "content_locations_sched_idx" ON "content_locations" USING btree ("scheduled_publish_at");--> statement-breakpoint
CREATE INDEX "content_locations_expire_idx" ON "content_locations" USING btree ("auto_expire_at");--> statement-breakpoint
CREATE INDEX "news_featured_idx" ON "news" USING btree ("is_featured","is_published","published_at");--> statement-breakpoint
CREATE INDEX "patient_content_medically_reviewed_by_idx" ON "patient_content" USING btree ("medically_reviewed_by");--> statement-breakpoint
CREATE INDEX "price_catalog_entries_subcategory_idx" ON "price_catalog_entries" USING btree ("subcategory");--> statement-breakpoint
CREATE INDEX "price_catalog_entries_subcategory_id_idx" ON "price_catalog_entries" USING btree ("subcategory_id");--> statement-breakpoint
CREATE INDEX "price_catalog_entries_category_id_idx" ON "price_catalog_entries" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "procedures_medically_reviewed_by_idx" ON "procedures" USING btree ("medically_reviewed_by");--> statement-breakpoint
CREATE INDEX "procedures_category_id_idx" ON "procedures" USING btree ("category_id");