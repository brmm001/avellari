CREATE TABLE "attribution_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_key" text NOT NULL,
	"event_name" text NOT NULL,
	"landing_path" text NOT NULL,
	"referrer" text,
	"acquisition_channel" text DEFAULT 'DIRECT' NOT NULL,
	"ai_referrer" text,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"utm_content" text,
	"utm_term" text,
	"first_touch_channel" text,
	"last_touch_channel" text,
	"solicitation_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "competitor_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"domain" text,
	"positioning" text NOT NULL,
	"onboarding_flow" text,
	"public_rates_notes" text,
	"free_tools_notes" text,
	"authority_notes" text,
	"ai_presence_notes" text,
	"last_audited_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "editorial_articles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"category" text NOT NULL,
	"cluster_key" text NOT NULL,
	"content_markdown" text NOT NULL,
	"sources_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"related_paths_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"meta_title" text,
	"meta_description" text,
	"author_name" text DEFAULT 'Equipe Editorial Avellari' NOT NULL,
	"reviewer_name" text,
	"status" text DEFAULT 'DRAFT' NOT NULL,
	"version_number" integer DEFAULT 1 NOT NULL,
	"needs_review_flag" boolean DEFAULT false NOT NULL,
	"published_at" timestamp with time zone,
	"reviewed_at" timestamp with time zone,
	"scheduled_for" timestamp with time zone,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "external_authority_mentions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_name" text NOT NULL,
	"source_category" text NOT NULL,
	"url" text,
	"is_sponsored" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'TRACKED' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "geo_observations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"prompt_id" uuid NOT NULL,
	"platform" text NOT NULL,
	"model_name" text,
	"observed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"language" text DEFAULT 'pt-BR' NOT NULL,
	"region" text DEFAULT 'BR' NOT NULL,
	"web_search_enabled" boolean DEFAULT true NOT NULL,
	"avellari_mentioned" boolean DEFAULT false NOT NULL,
	"avellari_cited_with_url" boolean DEFAULT false NOT NULL,
	"cited_url" text,
	"competitors_mentioned_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"sources_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"collection_mode" text DEFAULT 'MANUAL' NOT NULL,
	"notes" text,
	"recorded_by" uuid
);
--> statement-breakpoint
CREATE TABLE "geo_prompts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"prompt_text" text NOT NULL,
	"category" text NOT NULL,
	"intent_type" text DEFAULT 'COMMERCIAL' NOT NULL,
	"target_url" text DEFAULT '/' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "indexnow_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"url_list_json" jsonb NOT NULL,
	"url_hash" text NOT NULL,
	"endpoint" text DEFAULT 'https://api.indexnow.org/indexnow' NOT NULL,
	"http_status" integer,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"response_body" text,
	"indexation_status" text DEFAULT 'NOT_VERIFIED' NOT NULL,
	"triggered_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"submitted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "research_studies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"period_label" text NOT NULL,
	"sample_size" integer DEFAULT 0 NOT NULL,
	"data_origin" text NOT NULL,
	"methodology" text NOT NULL,
	"limitations" text NOT NULL,
	"anonymization_criteria" text NOT NULL,
	"findings_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'DRAFT' NOT NULL,
	"published_at" timestamp with time zone,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seo_audit_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cadence" text DEFAULT 'MANUAL' NOT NULL,
	"status" text DEFAULT 'OK' NOT NULL,
	"issues_count" integer DEFAULT 0 NOT NULL,
	"summary_json" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "url_redirects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_path" text NOT NULL,
	"destination_path" text NOT NULL,
	"status_code" integer DEFAULT 308 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"notes" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "attribution_events" ADD CONSTRAINT "attribution_events_solicitation_id_solicitations_id_fk" FOREIGN KEY ("solicitation_id") REFERENCES "public"."solicitations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "editorial_articles" ADD CONSTRAINT "editorial_articles_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geo_observations" ADD CONSTRAINT "geo_observations_prompt_id_geo_prompts_id_fk" FOREIGN KEY ("prompt_id") REFERENCES "public"."geo_prompts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "geo_observations" ADD CONSTRAINT "geo_observations_recorded_by_users_id_fk" FOREIGN KEY ("recorded_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indexnow_submissions" ADD CONSTRAINT "indexnow_submissions_triggered_by_users_id_fk" FOREIGN KEY ("triggered_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "url_redirects" ADD CONSTRAINT "url_redirects_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attr_events_name_idx" ON "attribution_events" USING btree ("event_name");--> statement-breakpoint
CREATE INDEX "attr_events_channel_idx" ON "attribution_events" USING btree ("acquisition_channel");--> statement-breakpoint
CREATE INDEX "attr_events_created_idx" ON "attribution_events" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "competitor_profiles_name_uidx" ON "competitor_profiles" USING btree ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "editorial_articles_slug_uidx" ON "editorial_articles" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "editorial_articles_status_idx" ON "editorial_articles" USING btree ("status");--> statement-breakpoint
CREATE INDEX "geo_obs_prompt_idx" ON "geo_observations" USING btree ("prompt_id");--> statement-breakpoint
CREATE INDEX "geo_obs_platform_idx" ON "geo_observations" USING btree ("platform");--> statement-breakpoint
CREATE UNIQUE INDEX "geo_prompts_text_uidx" ON "geo_prompts" USING btree ("prompt_text");--> statement-breakpoint
CREATE INDEX "indexnow_hash_idx" ON "indexnow_submissions" USING btree ("url_hash");--> statement-breakpoint
CREATE INDEX "indexnow_status_idx" ON "indexnow_submissions" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "research_studies_slug_uidx" ON "research_studies" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "seo_audit_runs_created_idx" ON "seo_audit_runs" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "url_redirects_source_uidx" ON "url_redirects" USING btree ("source_path");