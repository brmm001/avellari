CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_user_id" uuid,
	"actor_role" text,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"action" text NOT NULL,
	"before_json" jsonb,
	"after_json" jsonb,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "companies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"economic_group_id" uuid,
	"legal_name" text NOT NULL,
	"trade_name" text NOT NULL,
	"cnpj" text NOT NULL,
	"company_type" text DEFAULT 'HOSPITAL' NOT NULL,
	"is_partner_company" boolean DEFAULT false NOT NULL,
	"is_registered_payer" boolean DEFAULT true NOT NULL,
	"risk_rating" text DEFAULT 'B' NOT NULL,
	"exposure_limit_cents" bigint DEFAULT 200000000 NOT NULL,
	"default_payment_days" integer DEFAULT 45 NOT NULL,
	"settlement_instructions" jsonb,
	"onboarding_status" text DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_doctors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"doctor_id" uuid NOT NULL,
	"status" text DEFAULT 'ACTIVE' NOT NULL,
	"specialty" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "consent_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"solicitation_id" uuid,
	"consent_type" text NOT NULL,
	"version" text DEFAULT '1.0' NOT NULL,
	"granted" boolean NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contracts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"contract_number" text NOT NULL,
	"solicitation_id" uuid NOT NULL,
	"offer_id" uuid NOT NULL,
	"doctor_id" uuid NOT NULL,
	"financial_partner_id" uuid NOT NULL,
	"template_version" text NOT NULL,
	"document_body" text NOT NULL,
	"document_sha256" text NOT NULL,
	"status" text DEFAULT 'AWAITING_SIGNATURE' NOT NULL,
	"bank_snapshot_encrypted" text NOT NULL,
	"bank_snapshot_masked" text NOT NULL,
	"signed_at" timestamp with time zone,
	"signer_ip" text,
	"signer_user_agent" text,
	"signature_hash" text,
	"payer_notified_at" timestamp with time zone,
	"payer_notification_channel" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coupons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"description" text NOT NULL,
	"discount_rate_bps_off" integer DEFAULT 20 NOT NULL,
	"max_uses" integer,
	"used_count" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crm_leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" text NOT NULL,
	"email" text,
	"whatsapp" text,
	"crm_uf" text,
	"source_channel" text DEFAULT 'DIRECT' NOT NULL,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"referral_code" text,
	"stage" text DEFAULT 'DRAFT_ABANDONED' NOT NULL,
	"solicitation_id" uuid,
	"assigned_to" uuid,
	"next_followup_at" timestamp with time zone,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "disbursements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"contract_id" uuid NOT NULL,
	"solicitation_id" uuid NOT NULL,
	"financial_partner_id" uuid NOT NULL,
	"amount_cents" bigint NOT NULL,
	"status" text DEFAULT 'PENDING_APPROVAL' NOT NULL,
	"source_type" text DEFAULT 'MANUAL_BANK_RECEIPT' NOT NULL,
	"external_reference" text,
	"receipt_document_id" uuid,
	"confirmed_by_user_id" uuid,
	"confirmed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "doctors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"cpf_encrypted" text NOT NULL,
	"cpf_hash" text NOT NULL,
	"cpf_masked" text NOT NULL,
	"crm_number" text NOT NULL,
	"crm_uf" text NOT NULL,
	"person_type" text DEFAULT 'PF' NOT NULL,
	"pj_cnpj" text,
	"pj_legal_name" text,
	"whatsapp" text NOT NULL,
	"kyc_status" text DEFAULT 'PENDING' NOT NULL,
	"crm_verification_status" text DEFAULT 'UNVERIFIED' NOT NULL,
	"risk_rating" text DEFAULT 'UNRATED' NOT NULL,
	"exposure_limit_cents" bigint DEFAULT 15000000 NOT NULL,
	"bank_details_encrypted" text,
	"bank_summary_masked" text,
	"bank_ownership_status" text DEFAULT 'UNVERIFIED' NOT NULL,
	"marketing_opt_in" boolean DEFAULT false NOT NULL,
	"recovery_contact_count" integer DEFAULT 0 NOT NULL,
	"last_recovery_contact_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"solicitation_id" uuid,
	"receivable_id" uuid,
	"doctor_id" uuid,
	"company_id" uuid,
	"uploaded_by_user_id" uuid,
	"doc_type" text NOT NULL,
	"original_filename" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"sha256_hash" text NOT NULL,
	"storage_bucket" text NOT NULL,
	"storage_key" text NOT NULL,
	"extracted_suggestions_json" jsonb,
	"validation_status" text DEFAULT 'PENDING' NOT NULL,
	"validation_notes" text,
	"validated_by" uuid,
	"validated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "economic_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"exposure_limit_cents" bigint DEFAULT 500000000 NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "financial_partners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"legal_name" text NOT NULL,
	"cnpj" text NOT NULL,
	"partner_type" text DEFAULT 'SECURITIZADORA' NOT NULL,
	"integration_mode" text DEFAULT 'MANUAL' NOT NULL,
	"funding_limit_cents" bigint DEFAULT 1000000000 NOT NULL,
	"allocated_cents" bigint DEFAULT 0 NOT NULL,
	"base_funding_cost_bps" integer DEFAULT 145 NOT NULL,
	"default_monthly_rate_bps" integer DEFAULT 249 NOT NULL,
	"webhook_url" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "integration_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"adapter_name" text NOT NULL,
	"operation" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"payload_json" jsonb NOT NULL,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"max_attempts" integer DEFAULT 5 NOT NULL,
	"last_error" text,
	"result_json" jsonb,
	"next_run_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ledger_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"account_type" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ledger_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transaction_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"direction" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ledger_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_type" text NOT NULL,
	"reference_id" text NOT NULL,
	"description" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"reverses_transaction_id" uuid,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lgpd_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"request_type" text NOT NULL,
	"status" text DEFAULT 'OPEN' NOT NULL,
	"notes" text,
	"resolved_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "marketing_campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"channel" text NOT NULL,
	"utm_campaign" text NOT NULL,
	"budget_cents" bigint DEFAULT 0 NOT NULL,
	"spent_cents" bigint DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"solicitation_id" uuid,
	"lead_id" uuid,
	"channel" text NOT NULL,
	"recipient_masked" text NOT NULL,
	"template_key" text NOT NULL,
	"body_preview" text NOT NULL,
	"delivery_status" text NOT NULL,
	"provider_response" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "offers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"solicitation_id" uuid NOT NULL,
	"financial_partner_id" uuid NOT NULL,
	"pricing_rule_version_id" uuid NOT NULL,
	"version_number" integer DEFAULT 1 NOT NULL,
	"nominal_cents" bigint NOT NULL,
	"discount_cents" bigint NOT NULL,
	"iof_cents" bigint NOT NULL,
	"other_fees_cents" bigint DEFAULT 0 NOT NULL,
	"avellari_commission_cents" bigint NOT NULL,
	"funding_cost_cents" bigint NOT NULL,
	"net_cents" bigint NOT NULL,
	"monthly_rate_bps" integer NOT NULL,
	"expected_disbursement_date" date NOT NULL,
	"contract_terms_version" text DEFAULT 'v1.0-draft' NOT NULL,
	"contract_text_snapshot" text NOT NULL,
	"responsibilities_summary" text NOT NULL,
	"status" text DEFAULT 'ACTIVE' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pricing_overrides" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pricing_rule_version_id" uuid NOT NULL,
	"payer_company_id" uuid,
	"financial_partner_id" uuid,
	"custom_monthly_rate_bps" integer NOT NULL,
	"custom_commission_bps" integer,
	"custom_funding_cost_bps" integer,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pricing_rule_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version_number" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"name" text NOT NULL,
	"min_amount_cents" bigint DEFAULT 50000 NOT NULL,
	"max_amount_cents" bigint DEFAULT 50000000 NOT NULL,
	"min_term_days" integer DEFAULT 5 NOT NULL,
	"max_term_days" integer DEFAULT 120 NOT NULL,
	"min_monthly_rate_bps" integer DEFAULT 150 NOT NULL,
	"max_monthly_rate_bps" integer DEFAULT 490 NOT NULL,
	"term_rates_json" jsonb NOT NULL,
	"avellari_commission_bps" integer DEFAULT 65 NOT NULL,
	"funding_cost_bps" integer DEFAULT 145 NOT NULL,
	"iof_fixed_bps" integer DEFAULT 38 NOT NULL,
	"iof_daily_micros" integer DEFAULT 82 NOT NULL,
	"operational_fee_cents" bigint DEFAULT 0 NOT NULL,
	"default_doctor_limit_cents" bigint DEFAULT 15000000 NOT NULL,
	"default_payer_limit_cents" bigint DEFAULT 200000000 NOT NULL,
	"promotional_rules_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limit_buckets" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"reset_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "receivables" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"solicitation_id" uuid,
	"company_id" uuid,
	"doctor_id" uuid NOT NULL,
	"shift_id" uuid,
	"payer_name" text NOT NULL,
	"payer_cnpj" text,
	"description" text NOT NULL,
	"invoice_number" text,
	"due_date" date NOT NULL,
	"nominal_cents" bigint NOT NULL,
	"dedup_key" text NOT NULL,
	"status" text DEFAULT 'SUBMITTED' NOT NULL,
	"payer_confirmed" boolean DEFAULT false NOT NULL,
	"payer_confirmed_by" uuid,
	"payer_confirmed_at" timestamp with time zone,
	"registry_status" text DEFAULT 'NOT_REGISTERED' NOT NULL,
	"registry_external_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recovery_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"channel" text NOT NULL,
	"trigger_stage" text NOT NULL,
	"subject" text,
	"body_template" text NOT NULL,
	"min_delay_minutes" integer DEFAULT 30 NOT NULL,
	"max_sends_per_lead" integer DEFAULT 2 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "referral_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"owner_name" text NOT NULL,
	"owner_user_id" uuid,
	"partner_type" text DEFAULT 'COMMERCIAL_PARTNER' NOT NULL,
	"commission_bps" integer DEFAULT 15 NOT NULL,
	"clicks_count" integer DEFAULT 0 NOT NULL,
	"conversions_count" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "risk_alerts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"solicitation_id" uuid NOT NULL,
	"receivable_id" uuid,
	"doctor_id" uuid,
	"alert_type" text NOT NULL,
	"severity" text DEFAULT 'MEDIUM' NOT NULL,
	"description" text NOT NULL,
	"status" text DEFAULT 'OPEN' NOT NULL,
	"resolved_by" uuid,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "secure_access_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token_hash" text NOT NULL,
	"purpose" text NOT NULL,
	"user_id" uuid NOT NULL,
	"solicitation_id" uuid,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"mfa_verified_at" timestamp with time zone,
	"ip_address" text,
	"user_agent" text,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settlements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"contract_id" uuid NOT NULL,
	"receivable_id" uuid NOT NULL,
	"payer_company_id" uuid,
	"expected_cents" bigint NOT NULL,
	"received_cents" bigint DEFAULT 0 NOT NULL,
	"expected_date" date NOT NULL,
	"settled_at" timestamp with time zone,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"reconciliation_reference" text,
	"reconciled_by_user_id" uuid,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shifts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"doctor_id" uuid NOT NULL,
	"shift_date" date NOT NULL,
	"hours" integer DEFAULT 12 NOT NULL,
	"unit_name" text NOT NULL,
	"specialty" text,
	"amount_cents" bigint NOT NULL,
	"expected_payment_date" date NOT NULL,
	"status" text DEFAULT 'COMPLETED' NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "simulations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_key" text,
	"amount_cents" bigint NOT NULL,
	"term_days" integer NOT NULL,
	"expected_payment_date" date NOT NULL,
	"pricing_rule_version_id" uuid NOT NULL,
	"monthly_rate_bps" integer NOT NULL,
	"discount_cents" bigint NOT NULL,
	"iof_cents" bigint NOT NULL,
	"operational_fee_cents" bigint DEFAULT 0 NOT NULL,
	"total_cost_cents" bigint NOT NULL,
	"net_amount_cents" bigint NOT NULL,
	"coupon_code" text,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"utm_content" text,
	"utm_term" text,
	"referral_code" text,
	"converted_to_solicitation_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "solicitation_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"solicitation_id" uuid NOT NULL,
	"author_user_id" uuid,
	"note_type" text DEFAULT 'INTERNAL' NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "solicitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"protocol" text NOT NULL,
	"simulation_id" uuid,
	"doctor_id" uuid NOT NULL,
	"payer_company_id" uuid,
	"payer_name_input" text NOT NULL,
	"payer_cnpj_input" text,
	"person_type" text DEFAULT 'PF' NOT NULL,
	"pj_cnpj" text,
	"services_already_performed" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'DRAFT' NOT NULL,
	"requested_amount_cents" bigint NOT NULL,
	"estimated_discount_cents" bigint DEFAULT 0 NOT NULL,
	"estimated_costs_cents" bigint DEFAULT 0 NOT NULL,
	"estimated_net_cents" bigint NOT NULL,
	"expected_payment_date" date NOT NULL,
	"pricing_rule_version_id" uuid NOT NULL,
	"assigned_admin_id" uuid,
	"financial_partner_id" uuid,
	"risk_score" integer,
	"risk_level" text DEFAULT 'MEDIUM' NOT NULL,
	"requires_dual_approval" boolean DEFAULT false NOT NULL,
	"first_approver_id" uuid,
	"first_approved_at" timestamp with time zone,
	"second_approver_id" uuid,
	"second_approved_at" timestamp with time zone,
	"rejection_reason" text,
	"coupon_code" text,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"referral_code" text,
	"abandoned_at" timestamp with time zone,
	"submitted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text,
	"full_name" text NOT NULL,
	"phone" text,
	"role" text DEFAULT 'DOCTOR' NOT NULL,
	"company_id" uuid,
	"is_active" boolean DEFAULT true NOT NULL,
	"account_status" text DEFAULT 'ACTIVE' NOT NULL,
	"mfa_enabled" boolean DEFAULT false NOT NULL,
	"mfa_secret_encrypted" text,
	"mfa_backup_codes_hash" jsonb,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "webhook_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"event_id" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"signature_valid" boolean DEFAULT false NOT NULL,
	"payload_json" jsonb NOT NULL,
	"processed_status" text DEFAULT 'RECEIVED' NOT NULL,
	"error_message" text,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "companies" ADD CONSTRAINT "companies_economic_group_id_economic_groups_id_fk" FOREIGN KEY ("economic_group_id") REFERENCES "public"."economic_groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_doctors" ADD CONSTRAINT "company_doctors_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_doctors" ADD CONSTRAINT "company_doctors_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_logs" ADD CONSTRAINT "consent_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_logs" ADD CONSTRAINT "consent_logs_solicitation_id_solicitations_id_fk" FOREIGN KEY ("solicitation_id") REFERENCES "public"."solicitations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_solicitation_id_solicitations_id_fk" FOREIGN KEY ("solicitation_id") REFERENCES "public"."solicitations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_financial_partner_id_financial_partners_id_fk" FOREIGN KEY ("financial_partner_id") REFERENCES "public"."financial_partners"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_leads" ADD CONSTRAINT "crm_leads_solicitation_id_solicitations_id_fk" FOREIGN KEY ("solicitation_id") REFERENCES "public"."solicitations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_leads" ADD CONSTRAINT "crm_leads_assigned_to_users_id_fk" FOREIGN KEY ("assigned_to") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_solicitation_id_solicitations_id_fk" FOREIGN KEY ("solicitation_id") REFERENCES "public"."solicitations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_financial_partner_id_financial_partners_id_fk" FOREIGN KEY ("financial_partner_id") REFERENCES "public"."financial_partners"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_receipt_document_id_documents_id_fk" FOREIGN KEY ("receipt_document_id") REFERENCES "public"."documents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_confirmed_by_user_id_users_id_fk" FOREIGN KEY ("confirmed_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_solicitation_id_solicitations_id_fk" FOREIGN KEY ("solicitation_id") REFERENCES "public"."solicitations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_receivable_id_receivables_id_fk" FOREIGN KEY ("receivable_id") REFERENCES "public"."receivables"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_uploaded_by_user_id_users_id_fk" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_validated_by_users_id_fk" FOREIGN KEY ("validated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_transaction_id_ledger_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."ledger_transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_account_id_ledger_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."ledger_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger_transactions" ADD CONSTRAINT "ledger_transactions_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lgpd_requests" ADD CONSTRAINT "lgpd_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lgpd_requests" ADD CONSTRAINT "lgpd_requests_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_logs" ADD CONSTRAINT "notification_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_logs" ADD CONSTRAINT "notification_logs_solicitation_id_solicitations_id_fk" FOREIGN KEY ("solicitation_id") REFERENCES "public"."solicitations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_logs" ADD CONSTRAINT "notification_logs_lead_id_crm_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."crm_leads"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_solicitation_id_solicitations_id_fk" FOREIGN KEY ("solicitation_id") REFERENCES "public"."solicitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_financial_partner_id_financial_partners_id_fk" FOREIGN KEY ("financial_partner_id") REFERENCES "public"."financial_partners"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_pricing_rule_version_id_pricing_rule_versions_id_fk" FOREIGN KEY ("pricing_rule_version_id") REFERENCES "public"."pricing_rule_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pricing_overrides" ADD CONSTRAINT "pricing_overrides_pricing_rule_version_id_pricing_rule_versions_id_fk" FOREIGN KEY ("pricing_rule_version_id") REFERENCES "public"."pricing_rule_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pricing_overrides" ADD CONSTRAINT "pricing_overrides_payer_company_id_companies_id_fk" FOREIGN KEY ("payer_company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pricing_overrides" ADD CONSTRAINT "pricing_overrides_financial_partner_id_financial_partners_id_fk" FOREIGN KEY ("financial_partner_id") REFERENCES "public"."financial_partners"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pricing_rule_versions" ADD CONSTRAINT "pricing_rule_versions_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receivables" ADD CONSTRAINT "receivables_solicitation_id_solicitations_id_fk" FOREIGN KEY ("solicitation_id") REFERENCES "public"."solicitations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receivables" ADD CONSTRAINT "receivables_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receivables" ADD CONSTRAINT "receivables_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receivables" ADD CONSTRAINT "receivables_shift_id_shifts_id_fk" FOREIGN KEY ("shift_id") REFERENCES "public"."shifts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receivables" ADD CONSTRAINT "receivables_payer_confirmed_by_users_id_fk" FOREIGN KEY ("payer_confirmed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_links" ADD CONSTRAINT "referral_links_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "risk_alerts" ADD CONSTRAINT "risk_alerts_solicitation_id_solicitations_id_fk" FOREIGN KEY ("solicitation_id") REFERENCES "public"."solicitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "risk_alerts" ADD CONSTRAINT "risk_alerts_receivable_id_receivables_id_fk" FOREIGN KEY ("receivable_id") REFERENCES "public"."receivables"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "risk_alerts" ADD CONSTRAINT "risk_alerts_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "risk_alerts" ADD CONSTRAINT "risk_alerts_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "secure_access_tokens" ADD CONSTRAINT "secure_access_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "secure_access_tokens" ADD CONSTRAINT "secure_access_tokens_solicitation_id_solicitations_id_fk" FOREIGN KEY ("solicitation_id") REFERENCES "public"."solicitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_receivable_id_receivables_id_fk" FOREIGN KEY ("receivable_id") REFERENCES "public"."receivables"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_payer_company_id_companies_id_fk" FOREIGN KEY ("payer_company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_reconciled_by_user_id_users_id_fk" FOREIGN KEY ("reconciled_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulations" ADD CONSTRAINT "simulations_pricing_rule_version_id_pricing_rule_versions_id_fk" FOREIGN KEY ("pricing_rule_version_id") REFERENCES "public"."pricing_rule_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitation_notes" ADD CONSTRAINT "solicitation_notes_solicitation_id_solicitations_id_fk" FOREIGN KEY ("solicitation_id") REFERENCES "public"."solicitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitation_notes" ADD CONSTRAINT "solicitation_notes_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitations" ADD CONSTRAINT "solicitations_simulation_id_simulations_id_fk" FOREIGN KEY ("simulation_id") REFERENCES "public"."simulations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitations" ADD CONSTRAINT "solicitations_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitations" ADD CONSTRAINT "solicitations_payer_company_id_companies_id_fk" FOREIGN KEY ("payer_company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitations" ADD CONSTRAINT "solicitations_pricing_rule_version_id_pricing_rule_versions_id_fk" FOREIGN KEY ("pricing_rule_version_id") REFERENCES "public"."pricing_rule_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitations" ADD CONSTRAINT "solicitations_assigned_admin_id_users_id_fk" FOREIGN KEY ("assigned_admin_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitations" ADD CONSTRAINT "solicitations_financial_partner_id_financial_partners_id_fk" FOREIGN KEY ("financial_partner_id") REFERENCES "public"."financial_partners"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitations" ADD CONSTRAINT "solicitations_first_approver_id_users_id_fk" FOREIGN KEY ("first_approver_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitations" ADD CONSTRAINT "solicitations_second_approver_id_users_id_fk" FOREIGN KEY ("second_approver_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_logs_entity_idx" ON "audit_logs" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "audit_logs_created_idx" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "companies_cnpj_uidx" ON "companies" USING btree ("cnpj");--> statement-breakpoint
CREATE INDEX "companies_trade_name_idx" ON "companies" USING btree ("trade_name");--> statement-breakpoint
CREATE UNIQUE INDEX "company_doctors_pair_uidx" ON "company_doctors" USING btree ("company_id","doctor_id");--> statement-breakpoint
CREATE INDEX "consent_logs_user_idx" ON "consent_logs" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "contracts_number_uidx" ON "contracts" USING btree ("contract_number");--> statement-breakpoint
CREATE UNIQUE INDEX "contracts_offer_uidx" ON "contracts" USING btree ("offer_id");--> statement-breakpoint
CREATE INDEX "contracts_sol_idx" ON "contracts" USING btree ("solicitation_id");--> statement-breakpoint
CREATE UNIQUE INDEX "coupons_code_uidx" ON "coupons" USING btree ("code");--> statement-breakpoint
CREATE INDEX "crm_leads_stage_idx" ON "crm_leads" USING btree ("stage");--> statement-breakpoint
CREATE INDEX "disbursements_sol_idx" ON "disbursements" USING btree ("solicitation_id");--> statement-breakpoint
CREATE UNIQUE INDEX "doctors_user_id_uidx" ON "doctors" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "doctors_cpf_hash_uidx" ON "doctors" USING btree ("cpf_hash");--> statement-breakpoint
CREATE INDEX "doctors_crm_idx" ON "doctors" USING btree ("crm_uf","crm_number");--> statement-breakpoint
CREATE UNIQUE INDEX "documents_storage_key_uidx" ON "documents" USING btree ("storage_key");--> statement-breakpoint
CREATE INDEX "documents_sol_idx" ON "documents" USING btree ("solicitation_id");--> statement-breakpoint
CREATE INDEX "documents_doctor_idx" ON "documents" USING btree ("doctor_id");--> statement-breakpoint
CREATE UNIQUE INDEX "integration_jobs_idem_uidx" ON "integration_jobs" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "integration_jobs_status_idx" ON "integration_jobs" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "ledger_accounts_code_uidx" ON "ledger_accounts" USING btree ("code");--> statement-breakpoint
CREATE INDEX "ledger_entries_tx_idx" ON "ledger_entries" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "ledger_entries_acc_idx" ON "ledger_entries" USING btree ("account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ledger_tx_idempotency_uidx" ON "ledger_transactions" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "ledger_tx_ref_idx" ON "ledger_transactions" USING btree ("reference_type","reference_id");--> statement-breakpoint
CREATE UNIQUE INDEX "marketing_campaigns_utm_uidx" ON "marketing_campaigns" USING btree ("utm_campaign");--> statement-breakpoint
CREATE INDEX "notification_logs_sol_idx" ON "notification_logs" USING btree ("solicitation_id");--> statement-breakpoint
CREATE INDEX "offers_sol_idx" ON "offers" USING btree ("solicitation_id");--> statement-breakpoint
CREATE INDEX "pricing_overrides_ver_idx" ON "pricing_overrides" USING btree ("pricing_rule_version_id");--> statement-breakpoint
CREATE INDEX "pricing_overrides_payer_idx" ON "pricing_overrides" USING btree ("payer_company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "pricing_rule_versions_ver_uidx" ON "pricing_rule_versions" USING btree ("version_number");--> statement-breakpoint
CREATE INDEX "receivables_sol_idx" ON "receivables" USING btree ("solicitation_id");--> statement-breakpoint
CREATE INDEX "receivables_doctor_idx" ON "receivables" USING btree ("doctor_id");--> statement-breakpoint
CREATE INDEX "receivables_company_idx" ON "receivables" USING btree ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "receivables_active_dedup_uidx" ON "receivables" USING btree ("dedup_key") WHERE "receivables"."status" NOT IN ('REJECTED', 'CANCELLED');--> statement-breakpoint
CREATE UNIQUE INDEX "recovery_templates_key_uidx" ON "recovery_templates" USING btree ("key");--> statement-breakpoint
CREATE UNIQUE INDEX "referral_links_code_uidx" ON "referral_links" USING btree ("code");--> statement-breakpoint
CREATE INDEX "risk_alerts_sol_idx" ON "risk_alerts" USING btree ("solicitation_id");--> statement-breakpoint
CREATE INDEX "risk_alerts_status_idx" ON "risk_alerts" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "secure_access_tokens_hash_uidx" ON "secure_access_tokens" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "secure_access_tokens_user_idx" ON "secure_access_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_token_hash_uidx" ON "sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "sessions_user_id_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "settlements_contract_idx" ON "settlements" USING btree ("contract_id");--> statement-breakpoint
CREATE INDEX "settlements_status_idx" ON "settlements" USING btree ("status");--> statement-breakpoint
CREATE INDEX "shifts_company_idx" ON "shifts" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "shifts_doctor_idx" ON "shifts" USING btree ("doctor_id");--> statement-breakpoint
CREATE INDEX "simulations_created_idx" ON "simulations" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "solicitation_notes_sol_idx" ON "solicitation_notes" USING btree ("solicitation_id");--> statement-breakpoint
CREATE UNIQUE INDEX "solicitations_protocol_uidx" ON "solicitations" USING btree ("protocol");--> statement-breakpoint
CREATE INDEX "solicitations_status_idx" ON "solicitations" USING btree ("status");--> statement-breakpoint
CREATE INDEX "solicitations_doctor_idx" ON "solicitations" USING btree ("doctor_id");--> statement-breakpoint
CREATE INDEX "solicitations_payer_idx" ON "solicitations" USING btree ("payer_company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_uidx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "users_role_idx" ON "users" USING btree ("role");--> statement-breakpoint
CREATE INDEX "users_company_idx" ON "users" USING btree ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "webhook_events_idem_uidx" ON "webhook_events" USING btree ("idempotency_key");