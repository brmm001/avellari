import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  bigint,
  timestamp,
  date,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ============================================================================
// 1. ECONOMIC GROUPS & COMPANIES (Hospitals, Clinics, Cooperatives, Payers)
// ============================================================================

export const economicGroups = pgTable("economic_groups", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  exposureLimitCents: bigint("exposure_limit_cents", { mode: "number" })
    .notNull()
    .default(500_000_000), // R$ 5.000.000,00
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const companies = pgTable(
  "companies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    economicGroupId: uuid("economic_group_id").references(() => economicGroups.id),
    legalName: text("legal_name").notNull(),
    tradeName: text("trade_name").notNull(),
    cnpj: text("cnpj").notNull(),
    companyType: text("company_type").notNull().default("HOSPITAL"), // HOSPITAL | CLINIC | COOPERATIVE | STAFFING_COMPANY | HEALTH_PLAN
    isPartnerCompany: boolean("is_partner_company").notNull().default(false),
    isRegisteredPayer: boolean("is_registered_payer").notNull().default(true),
    riskRating: text("risk_rating").notNull().default("B"), // A | B | C | D | E | UNRATED
    exposureLimitCents: bigint("exposure_limit_cents", { mode: "number" })
      .notNull()
      .default(200_000_000), // R$ 2.000.000,00
    defaultPaymentDays: integer("default_payment_days").notNull().default(45),
    settlementInstructions: jsonb("settlement_instructions").$type<{
      bankName?: string;
      branch?: string;
      account?: string;
      pixKey?: string;
      beneficiaryName?: string;
      beneficiaryCnpj?: string;
      notes?: string;
    }>(),
    onboardingStatus: text("onboarding_status").notNull().default("ACTIVE"), // PENDING | ACTIVE | BLOCKED
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("companies_cnpj_uidx").on(table.cnpj),
    index("companies_trade_name_idx").on(table.tradeName),
  ]
);

// ============================================================================
// 2. USERS, SESSIONS, MFA, SECURE ACCESS TOKENS & LGPD CONSENTS
// ============================================================================

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash"),
    fullName: text("full_name").notNull(),
    phone: text("phone"),
    role: text("role").notNull().default("DOCTOR"),
    // DOCTOR | COMPANY_ADMIN | COMPANY_FINANCE | COMPANY_OPERATOR | ADMIN | CREDIT_ANALYST | TREASURY | COMPLIANCE | COMMERCIAL
    companyId: uuid("company_id").references(() => companies.id),
    isActive: boolean("is_active").notNull().default(true),
    accountStatus: text("account_status").notNull().default("ACTIVE"), // PROGRESSIVE | ACTIVE | SUSPENDED
    mfaEnabled: boolean("mfa_enabled").notNull().default(false),
    mfaSecretEncrypted: text("mfa_secret_encrypted"),
    mfaBackupCodesHash: jsonb("mfa_backup_codes_hash").$type<string[]>(),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("users_email_uidx").on(table.email),
    index("users_role_idx").on(table.role),
    index("users_company_idx").on(table.companyId),
  ]
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    mfaVerifiedAt: timestamp("mfa_verified_at", { withTimezone: true }),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_uidx").on(table.tokenHash),
    index("sessions_user_id_idx").on(table.userId),
  ]
);

export const doctors = pgTable(
  "doctors",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    cpfEncrypted: text("cpf_encrypted").notNull(),
    cpfHash: text("cpf_hash").notNull(),
    cpfMasked: text("cpf_masked").notNull(),
    crmNumber: text("crm_number").notNull(),
    crmUf: text("crm_uf").notNull(),
    personType: text("person_type").notNull().default("PF"), // PF | PJ
    pjCnpj: text("pj_cnpj"),
    pjLegalName: text("pj_legal_name"),
    whatsapp: text("whatsapp").notNull(),
    kycStatus: text("kyc_status").notNull().default("PENDING"), // PENDING | MANUAL_VERIFIED | REJECTED
    crmVerificationStatus: text("crm_verification_status")
      .notNull()
      .default("UNVERIFIED"), // UNVERIFIED | MANUAL_VERIFIED | FLAGGED
    riskRating: text("risk_rating").notNull().default("UNRATED"), // A | B | C | D | UNRATED
    exposureLimitCents: bigint("exposure_limit_cents", { mode: "number" })
      .notNull()
      .default(15_000_000), // R$ 150.000,00
    bankDetailsEncrypted: text("bank_details_encrypted"),
    bankSummaryMasked: text("bank_summary_masked"),
    bankOwnershipStatus: text("bank_ownership_status")
      .notNull()
      .default("UNVERIFIED"), // UNVERIFIED | PENDING_VERIFICATION | MANUAL_VERIFIED | MISMATCH
    marketingOptIn: boolean("marketing_opt_in").notNull().default(false),
    recoveryContactCount: integer("recovery_contact_count").notNull().default(0),
    lastRecoveryContactAt: timestamp("last_recovery_contact_at", {
      withTimezone: true,
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("doctors_user_id_uidx").on(table.userId),
    uniqueIndex("doctors_cpf_hash_uidx").on(table.cpfHash),
    index("doctors_crm_idx").on(table.crmUf, table.crmNumber),
  ]
);

export const companyDoctors = pgTable(
  "company_doctors",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctors.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("ACTIVE"), // ACTIVE | INACTIVE
    specialty: text("specialty"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("company_doctors_pair_uidx").on(table.companyId, table.doctorId),
  ]
);

export const shifts = pgTable(
  "shifts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctors.id, { onDelete: "cascade" }),
    shiftDate: date("shift_date").notNull(),
    hours: integer("hours").notNull().default(12),
    unitName: text("unit_name").notNull(),
    specialty: text("specialty"),
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    expectedPaymentDate: date("expected_payment_date").notNull(),
    status: text("status").notNull().default("COMPLETED"), // SCHEDULED | COMPLETED | CONFIRMED | PAID | CANCELLED
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("shifts_company_idx").on(table.companyId),
    index("shifts_doctor_idx").on(table.doctorId),
  ]
);

// ============================================================================
// 3. FINANCIAL ENGINE & PARTNERS (Versioned, Immutable Rules)
// ============================================================================

export const financialPartners = pgTable("financial_partners", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  legalName: text("legal_name").notNull(),
  cnpj: text("cnpj").notNull(),
  partnerType: text("partner_type").notNull().default("SECURITIZADORA"),
  // SECURITIZADORA | FIDC | SCD | BANK | FACTORING
  integrationMode: text("integration_mode").notNull().default("MANUAL"), // MANUAL | API_WEBHOOK
  fundingLimitCents: bigint("funding_limit_cents", { mode: "number" })
    .notNull()
    .default(1_000_000_000),
  allocatedCents: bigint("allocated_cents", { mode: "number" }).notNull().default(0),
  baseFundingCostBps: integer("base_funding_cost_bps").notNull().default(145), // 1.45%/month
  defaultMonthlyRateBps: integer("default_monthly_rate_bps").notNull().default(249), // 2.49%/month
  webhookUrl: text("webhook_url"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export interface TermRateTier {
  maxDays: number;
  monthlyRateBps: number; // basis points per 30 days (e.g. 240 = 2.40%/mês)
}

export interface PromotionalRule {
  code: string;
  label: string;
  rateDiscountBps: number;
  active: boolean;
}

export const pricingRuleVersions = pgTable(
  "pricing_rule_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    versionNumber: integer("version_number").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    name: text("name").notNull(),
    minAmountCents: bigint("min_amount_cents", { mode: "number" })
      .notNull()
      .default(50_000), // R$ 500,00
    maxAmountCents: bigint("max_amount_cents", { mode: "number" })
      .notNull()
      .default(50_000_000), // R$ 500.000,00
    minTermDays: integer("min_term_days").notNull().default(5),
    maxTermDays: integer("max_term_days").notNull().default(120),
    minMonthlyRateBps: integer("min_monthly_rate_bps").notNull().default(150),
    maxMonthlyRateBps: integer("max_monthly_rate_bps").notNull().default(490),
    termRatesJson: jsonb("term_rates_json").$type<TermRateTier[]>().notNull(),
    avellariCommissionBps: integer("avellari_commission_bps").notNull().default(65),
    fundingCostBps: integer("funding_cost_bps").notNull().default(145),
    iofFixedBps: integer("iof_fixed_bps").notNull().default(38), // 0.38%
    iofDailyMicros: integer("iof_daily_micros").notNull().default(82), // 0.0082% per day (82 / 1_000_000)
    operationalFeeCents: bigint("operational_fee_cents", { mode: "number" })
      .notNull()
      .default(0),
    defaultDoctorLimitCents: bigint("default_doctor_limit_cents", { mode: "number" })
      .notNull()
      .default(15_000_000),
    defaultPayerLimitCents: bigint("default_payer_limit_cents", { mode: "number" })
      .notNull()
      .default(200_000_000),
    promotionalRulesJson: jsonb("promotional_rules_json")
      .$type<PromotionalRule[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("pricing_rule_versions_ver_uidx").on(table.versionNumber),
  ]
);

export const pricingOverrides = pgTable(
  "pricing_overrides",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pricingRuleVersionId: uuid("pricing_rule_version_id")
      .notNull()
      .references(() => pricingRuleVersions.id, { onDelete: "cascade" }),
    payerCompanyId: uuid("payer_company_id").references(() => companies.id),
    financialPartnerId: uuid("financial_partner_id").references(
      () => financialPartners.id
    ),
    customMonthlyRateBps: integer("custom_monthly_rate_bps").notNull(),
    customCommissionBps: integer("custom_commission_bps"),
    customFundingCostBps: integer("custom_funding_cost_bps"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("pricing_overrides_ver_idx").on(table.pricingRuleVersionId),
    index("pricing_overrides_payer_idx").on(table.payerCompanyId),
  ]
);

// ============================================================================
// 4. SIMULATIONS, SOLICITATIONS (13-STAGE PIPELINE), RECEIVABLES & DOCUMENTS
// ============================================================================

export const simulations = pgTable(
  "simulations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionKey: text("session_key"),
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    termDays: integer("term_days").notNull(),
    expectedPaymentDate: date("expected_payment_date").notNull(),
    pricingRuleVersionId: uuid("pricing_rule_version_id")
      .notNull()
      .references(() => pricingRuleVersions.id),
    monthlyRateBps: integer("monthly_rate_bps").notNull(),
    discountCents: bigint("discount_cents", { mode: "number" }).notNull(),
    iofCents: bigint("iof_cents", { mode: "number" }).notNull(),
    operationalFeeCents: bigint("operational_fee_cents", { mode: "number" })
      .notNull()
      .default(0),
    totalCostCents: bigint("total_cost_cents", { mode: "number" }).notNull(),
    netAmountCents: bigint("net_amount_cents", { mode: "number" }).notNull(),
    couponCode: text("coupon_code"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmContent: text("utm_content"),
    utmTerm: text("utm_term"),
    referralCode: text("referral_code"),
    convertedToSolicitationId: uuid("converted_to_solicitation_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("simulations_created_idx").on(table.createdAt)]
);

export const solicitations = pgTable(
  "solicitations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    protocol: text("protocol").notNull(),
    simulationId: uuid("simulation_id").references(() => simulations.id),
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctors.id),
    payerCompanyId: uuid("payer_company_id").references(() => companies.id),
    payerNameInput: text("payer_name_input").notNull(),
    payerCnpjInput: text("payer_cnpj_input"),
    personType: text("person_type").notNull().default("PF"),
    pjCnpj: text("pj_cnpj"),
    servicesAlreadyPerformed: boolean("services_already_performed")
      .notNull()
      .default(false),
    status: text("status").notNull().default("DRAFT"),
    // DRAFT | NEW | DOCS_PENDING | PAYER_VALIDATION | FINANCIAL_ANALYSIS | SENT_TO_FUNDER
    // | APPROVED | OFFER_AVAILABLE | AWAITING_SIGNATURE | AWAITING_PAYMENT | PAID | SETTLED | REJECTED | CANCELLED
    requestedAmountCents: bigint("requested_amount_cents", { mode: "number" }).notNull(),
    estimatedDiscountCents: bigint("estimated_discount_cents", { mode: "number" })
      .notNull()
      .default(0),
    estimatedCostsCents: bigint("estimated_costs_cents", { mode: "number" })
      .notNull()
      .default(0),
    estimatedNetCents: bigint("estimated_net_cents", { mode: "number" }).notNull(),
    expectedPaymentDate: date("expected_payment_date").notNull(),
    pricingRuleVersionId: uuid("pricing_rule_version_id")
      .notNull()
      .references(() => pricingRuleVersions.id),
    assignedAdminId: uuid("assigned_admin_id").references(() => users.id),
    financialPartnerId: uuid("financial_partner_id").references(
      () => financialPartners.id
    ),
    riskScore: integer("risk_score"),
    riskLevel: text("risk_level").notNull().default("MEDIUM"), // LOW | MEDIUM | HIGH | CRITICAL
    requiresDualApproval: boolean("requires_dual_approval").notNull().default(false),
    firstApproverId: uuid("first_approver_id").references(() => users.id),
    firstApprovedAt: timestamp("first_approved_at", { withTimezone: true }),
    secondApproverId: uuid("second_approver_id").references(() => users.id),
    secondApprovedAt: timestamp("second_approved_at", { withTimezone: true }),
    rejectionReason: text("rejection_reason"),
    couponCode: text("coupon_code"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    referralCode: text("referral_code"),
    abandonedAt: timestamp("abandoned_at", { withTimezone: true }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("solicitations_protocol_uidx").on(table.protocol),
    index("solicitations_status_idx").on(table.status),
    index("solicitations_doctor_idx").on(table.doctorId),
    index("solicitations_payer_idx").on(table.payerCompanyId),
  ]
);

export const secureAccessTokens = pgTable(
  "secure_access_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tokenHash: text("token_hash").notNull(),
    purpose: text("purpose").notNull(), // TRACK_SOLICITATION | RESUME_DRAFT | OFFER_ACCEPTANCE | ACCOUNT_CLAIM
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    solicitationId: uuid("solicitation_id").references(() => solicitations.id, {
      onDelete: "cascade",
    }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("secure_access_tokens_hash_uidx").on(table.tokenHash),
    index("secure_access_tokens_user_idx").on(table.userId),
  ]
);

export const consentLogs = pgTable(
  "consent_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    solicitationId: uuid("solicitation_id").references(() => solicitations.id, {
      onDelete: "set null",
    }),
    consentType: text("consent_type").notNull(),
    // TERMS_PRIVACY | PROGRESSIVE_ACCOUNT | MARKETING_OPT_IN | CREDIT_ANALYSIS | CONTRACT_ACCEPTANCE
    version: text("version").notNull().default("1.0"),
    granted: boolean("granted").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("consent_logs_user_idx").on(table.userId)]
);

export const lgpdRequests = pgTable("lgpd_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  requestType: text("request_type").notNull(), // EXPORT | RECTIFICATION | ERASURE | REVOKE_MARKETING
  status: text("status").notNull().default("OPEN"), // OPEN | COMPLETED | DENIED_LEGAL_RETENTION
  notes: text("notes"),
  resolvedBy: uuid("resolved_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

export const solicitationNotes = pgTable(
  "solicitation_notes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    solicitationId: uuid("solicitation_id")
      .notNull()
      .references(() => solicitations.id, { onDelete: "cascade" }),
    authorUserId: uuid("author_user_id").references(() => users.id),
    noteType: text("note_type").notNull().default("INTERNAL"), // INTERNAL | DOC_REQUEST | RISK_REVIEW | STATUS_CHANGE
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("solicitation_notes_sol_idx").on(table.solicitationId)]
);

export const receivables = pgTable(
  "receivables",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    solicitationId: uuid("solicitation_id").references(() => solicitations.id, {
      onDelete: "set null",
    }),
    companyId: uuid("company_id").references(() => companies.id),
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctors.id),
    shiftId: uuid("shift_id").references(() => shifts.id),
    payerName: text("payer_name").notNull(),
    payerCnpj: text("payer_cnpj"),
    description: text("description").notNull(),
    invoiceNumber: text("invoice_number"),
    dueDate: date("due_date").notNull(),
    nominalCents: bigint("nominal_cents", { mode: "number" }).notNull(),
    dedupKey: text("dedup_key").notNull(),
    status: text("status").notNull().default("SUBMITTED"),
    // AVAILABLE | SUBMITTED | UNDER_REVIEW | PAYER_CONFIRMED | APPROVED | CEDED | PAID_TO_DOCTOR | SETTLED | DEFAULTED | REJECTED | CANCELLED
    payerConfirmed: boolean("payer_confirmed").notNull().default(false),
    payerConfirmedBy: uuid("payer_confirmed_by").references(() => users.id),
    payerConfirmedAt: timestamp("payer_confirmed_at", { withTimezone: true }),
    registryStatus: text("registry_status").notNull().default("NOT_REGISTERED"), // NOT_REGISTERED | MANUAL_PENDING | REGISTERED
    registryExternalId: text("registry_external_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("receivables_sol_idx").on(table.solicitationId),
    index("receivables_doctor_idx").on(table.doctorId),
    index("receivables_company_idx").on(table.companyId),
    uniqueIndex("receivables_active_dedup_uidx")
      .on(table.dedupKey)
      .where(sql`${table.status} NOT IN ('REJECTED', 'CANCELLED')`),
  ]
);

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    solicitationId: uuid("solicitation_id").references(() => solicitations.id, {
      onDelete: "set null",
    }),
    receivableId: uuid("receivable_id").references(() => receivables.id, {
      onDelete: "set null",
    }),
    doctorId: uuid("doctor_id").references(() => doctors.id),
    companyId: uuid("company_id").references(() => companies.id),
    uploadedByUserId: uuid("uploaded_by_user_id").references(() => users.id),
    docType: text("doc_type").notNull(),
    // INVOICE | PAY_STATEMENT | SHIFT_SCHEDULE | COMPLETION_PROOF | SERVICE_CONTRACT | IDENTITY | BANK_PROOF | PAYMENT_RECEIPT | OTHER
    originalFilename: text("original_filename").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    sha256Hash: text("sha256_hash").notNull(),
    storageBucket: text("storage_bucket").notNull(),
    storageKey: text("storage_key").notNull(),
    extractedSuggestionsJson: jsonb("extracted_suggestions_json").$type<{
      source: "XML_NFSE" | "FILENAME_HEURISTIC" | "MANUAL_REVIEW_REQUIRED";
      suggestedAmountCents?: number;
      suggestedInvoiceNumber?: string;
      suggestedPayerCnpj?: string;
      suggestedDueDate?: string;
      note: string;
    }>(),
    validationStatus: text("validation_status").notNull().default("PENDING"), // PENDING | VALID | INVALID | NEEDS_REPLACEMENT
    validationNotes: text("validation_notes"),
    validatedBy: uuid("validated_by").references(() => users.id),
    validatedAt: timestamp("validated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("documents_storage_key_uidx").on(table.storageKey),
    index("documents_sol_idx").on(table.solicitationId),
    index("documents_doctor_idx").on(table.doctorId),
  ]
);

// ============================================================================
// 5. OFFERS, CONTRACTS, DISBURSEMENTS & SETTLEMENTS
// ============================================================================

export const offers = pgTable(
  "offers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    solicitationId: uuid("solicitation_id")
      .notNull()
      .references(() => solicitations.id, { onDelete: "cascade" }),
    financialPartnerId: uuid("financial_partner_id")
      .notNull()
      .references(() => financialPartners.id),
    pricingRuleVersionId: uuid("pricing_rule_version_id")
      .notNull()
      .references(() => pricingRuleVersions.id),
    versionNumber: integer("version_number").notNull().default(1),
    nominalCents: bigint("nominal_cents", { mode: "number" }).notNull(),
    discountCents: bigint("discount_cents", { mode: "number" }).notNull(),
    iofCents: bigint("iof_cents", { mode: "number" }).notNull(),
    otherFeesCents: bigint("other_fees_cents", { mode: "number" })
      .notNull()
      .default(0),
    avellariCommissionCents: bigint("avellari_commission_cents", {
      mode: "number",
    }).notNull(),
    fundingCostCents: bigint("funding_cost_cents", { mode: "number" }).notNull(),
    netCents: bigint("net_cents", { mode: "number" }).notNull(),
    monthlyRateBps: integer("monthly_rate_bps").notNull(),
    expectedDisbursementDate: date("expected_disbursement_date").notNull(),
    contractTermsVersion: text("contract_terms_version").notNull().default("v1.0-draft"),
    contractTextSnapshot: text("contract_text_snapshot").notNull(),
    responsibilitiesSummary: text("responsibilities_summary").notNull(),
    status: text("status").notNull().default("ACTIVE"), // ACTIVE | ACCEPTED | EXPIRED | SUPERSEDED | DECLINED
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("offers_sol_idx").on(table.solicitationId)]
);

export const contracts = pgTable(
  "contracts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    contractNumber: text("contract_number").notNull(),
    solicitationId: uuid("solicitation_id")
      .notNull()
      .references(() => solicitations.id),
    offerId: uuid("offer_id")
      .notNull()
      .references(() => offers.id),
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctors.id),
    financialPartnerId: uuid("financial_partner_id")
      .notNull()
      .references(() => financialPartners.id),
    templateVersion: text("template_version").notNull(),
    documentBody: text("document_body").notNull(),
    documentSha256: text("document_sha256").notNull(),
    status: text("status").notNull().default("AWAITING_SIGNATURE"),
    // AWAITING_SIGNATURE | SIGNED | DISBURSED | SETTLED | CANCELLED
    bankSnapshotEncrypted: text("bank_snapshot_encrypted").notNull(),
    bankSnapshotMasked: text("bank_snapshot_masked").notNull(),
    signedAt: timestamp("signed_at", { withTimezone: true }),
    signerIp: text("signer_ip"),
    signerUserAgent: text("signer_user_agent"),
    signatureHash: text("signature_hash"),
    payerNotifiedAt: timestamp("payer_notified_at", { withTimezone: true }),
    payerNotificationChannel: text("payer_notification_channel"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("contracts_number_uidx").on(table.contractNumber),
    uniqueIndex("contracts_offer_uidx").on(table.offerId),
    index("contracts_sol_idx").on(table.solicitationId),
  ]
);

export const disbursements = pgTable(
  "disbursements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    contractId: uuid("contract_id")
      .notNull()
      .references(() => contracts.id),
    solicitationId: uuid("solicitation_id")
      .notNull()
      .references(() => solicitations.id),
    financialPartnerId: uuid("financial_partner_id")
      .notNull()
      .references(() => financialPartners.id),
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    status: text("status").notNull().default("PENDING_APPROVAL"),
    // PENDING_APPROVAL | SCHEDULED | CONFIRMED | FAILED | REVERSED
    sourceType: text("source_type").notNull().default("MANUAL_BANK_RECEIPT"),
    // MANUAL_BANK_RECEIPT | BAAS_WEBHOOK
    externalReference: text("external_reference"),
    receiptDocumentId: uuid("receipt_document_id").references(() => documents.id),
    confirmedByUserId: uuid("confirmed_by_user_id").references(() => users.id),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("disbursements_sol_idx").on(table.solicitationId)]
);

export const settlements = pgTable(
  "settlements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    contractId: uuid("contract_id")
      .notNull()
      .references(() => contracts.id),
    receivableId: uuid("receivable_id")
      .notNull()
      .references(() => receivables.id),
    payerCompanyId: uuid("payer_company_id").references(() => companies.id),
    expectedCents: bigint("expected_cents", { mode: "number" }).notNull(),
    receivedCents: bigint("received_cents", { mode: "number" }).notNull().default(0),
    expectedDate: date("expected_date").notNull(),
    settledAt: timestamp("settled_at", { withTimezone: true }),
    status: text("status").notNull().default("PENDING"), // PENDING | PARTIAL | SETTLED | OVERDUE | DEFAULTED
    reconciliationReference: text("reconciliation_reference"),
    reconciledByUserId: uuid("reconciled_by_user_id").references(() => users.id),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("settlements_contract_idx").on(table.contractId),
    index("settlements_status_idx").on(table.status),
  ]
);

// ============================================================================
// 6. IMMUTABLE DOUBLE-ENTRY FINANCIAL LEDGER (Partidas Dobradas)
// ============================================================================

export const ledgerAccounts = pgTable(
  "ledger_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    accountType: text("account_type").notNull(), // ASSET | LIABILITY | EQUITY | REVENUE | EXPENSE
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("ledger_accounts_code_uidx").on(table.code)]
);

export const ledgerTransactions = pgTable(
  "ledger_transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceType: text("reference_type").notNull(),
    // DISBURSEMENT | SETTLEMENT | COMMISSION | ADJUSTMENT | REVERSAL | DEFAULT_PROVISION
    referenceId: text("reference_id").notNull(),
    description: text("description").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    reversesTransactionId: uuid("reverses_transaction_id"),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("ledger_tx_idempotency_uidx").on(table.idempotencyKey),
    index("ledger_tx_ref_idx").on(table.referenceType, table.referenceId),
  ]
);

export const ledgerEntries = pgTable(
  "ledger_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    transactionId: uuid("transaction_id")
      .notNull()
      .references(() => ledgerTransactions.id),
    accountId: uuid("account_id")
      .notNull()
      .references(() => ledgerAccounts.id),
    direction: text("direction").notNull(), // DEBIT | CREDIT
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("ledger_entries_tx_idx").on(table.transactionId),
    index("ledger_entries_acc_idx").on(table.accountId),
  ]
);

// ============================================================================
// 7. RISK ALERTS, CRM, RECOVERY, MARKETING, INTEGRATIONS & AUDIT
// ============================================================================

export const riskAlerts = pgTable(
  "risk_alerts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    solicitationId: uuid("solicitation_id")
      .notNull()
      .references(() => solicitations.id, { onDelete: "cascade" }),
    receivableId: uuid("receivable_id").references(() => receivables.id),
    doctorId: uuid("doctor_id").references(() => doctors.id),
    alertType: text("alert_type").notNull(),
    severity: text("severity").notNull().default("MEDIUM"), // LOW | MEDIUM | HIGH | CRITICAL
    description: text("description").notNull(),
    status: text("status").notNull().default("OPEN"), // OPEN | ACKNOWLEDGED | RESOLVED | DISMISSED
    resolvedBy: uuid("resolved_by").references(() => users.id),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("risk_alerts_sol_idx").on(table.solicitationId),
    index("risk_alerts_status_idx").on(table.status),
  ]
);

export const crmLeads = pgTable(
  "crm_leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fullName: text("full_name").notNull(),
    email: text("email"),
    whatsapp: text("whatsapp"),
    crmUf: text("crm_uf"),
    sourceChannel: text("source_channel").notNull().default("DIRECT"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    referralCode: text("referral_code"),
    stage: text("stage").notNull().default("DRAFT_ABANDONED"),
    // SIMULATED | DRAFT_ABANDONED | DOCS_PENDING | OFFER_PENDING | CONVERTED | LOST
    solicitationId: uuid("solicitation_id").references(() => solicitations.id),
    assignedTo: uuid("assigned_to").references(() => users.id),
    nextFollowupAt: timestamp("next_followup_at", { withTimezone: true }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("crm_leads_stage_idx").on(table.stage)]
);

export const recoveryTemplates = pgTable(
  "recovery_templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    key: text("key").notNull(),
    name: text("name").notNull(),
    channel: text("channel").notNull(), // WHATSAPP | EMAIL
    triggerStage: text("trigger_stage").notNull(),
    subject: text("subject"),
    bodyTemplate: text("body_template").notNull(),
    minDelayMinutes: integer("min_delay_minutes").notNull().default(30),
    maxSendsPerLead: integer("max_sends_per_lead").notNull().default(2),
    isActive: boolean("is_active").notNull().default(true),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("recovery_templates_key_uidx").on(table.key)]
);

export const notificationLogs = pgTable(
  "notification_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id),
    solicitationId: uuid("solicitation_id").references(() => solicitations.id),
    leadId: uuid("lead_id").references(() => crmLeads.id),
    channel: text("channel").notNull(), // WHATSAPP | EMAIL | INTERNAL
    recipientMasked: text("recipient_masked").notNull(),
    templateKey: text("template_key").notNull(),
    bodyPreview: text("body_preview").notNull(),
    deliveryStatus: text("delivery_status").notNull(),
    // SENT | QUEUED_MANUAL | PROVIDER_NOT_CONFIGURED | FAILED | OPTED_OUT
    providerResponse: text("provider_response"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("notification_logs_sol_idx").on(table.solicitationId)]
);

export const marketingCampaigns = pgTable(
  "marketing_campaigns",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    channel: text("channel").notNull(), // GOOGLE_ADS | META_ADS | SEO | REFERRAL | DIRECT | PARTNERSHIP
    utmCampaign: text("utm_campaign").notNull(),
    budgetCents: bigint("budget_cents", { mode: "number" }).notNull().default(0),
    spentCents: bigint("spent_cents", { mode: "number" }).notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("marketing_campaigns_utm_uidx").on(table.utmCampaign)]
);

export const coupons = pgTable(
  "coupons",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    description: text("description").notNull(),
    discountRateBpsOff: integer("discount_rate_bps_off").notNull().default(20),
    maxUses: integer("max_uses"),
    usedCount: integer("used_count").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("coupons_code_uidx").on(table.code)]
);

export const referralLinks = pgTable(
  "referral_links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    ownerName: text("owner_name").notNull(),
    ownerUserId: uuid("owner_user_id").references(() => users.id),
    partnerType: text("partner_type").notNull().default("COMMERCIAL_PARTNER"),
    commissionBps: integer("commission_bps").notNull().default(15),
    clicksCount: integer("clicks_count").notNull().default(0),
    conversionsCount: integer("conversions_count").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("referral_links_code_uidx").on(table.code)]
);

export const integrationJobs = pgTable(
  "integration_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    adapterName: text("adapter_name").notNull(),
    operation: text("operation").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    payloadJson: jsonb("payload_json").notNull(),
    status: text("status").notNull().default("PENDING"),
    // PENDING | PROCESSING | COMPLETED | MANUAL_REQUIRED | FAILED | DEAD_LETTER
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(5),
    lastError: text("last_error"),
    resultJson: jsonb("result_json"),
    nextRunAt: timestamp("next_run_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("integration_jobs_idem_uidx").on(table.idempotencyKey),
    index("integration_jobs_status_idx").on(table.status),
  ]
);

export const webhookEvents = pgTable(
  "webhook_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    provider: text("provider").notNull(),
    eventId: text("event_id").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    signatureValid: boolean("signature_valid").notNull().default(false),
    payloadJson: jsonb("payload_json").notNull(),
    processedStatus: text("processed_status").notNull().default("RECEIVED"),
    errorMessage: text("error_message"),
    receivedAt: timestamp("received_at", { withTimezone: true }).defaultNow().notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (table) => [uniqueIndex("webhook_events_idem_uidx").on(table.idempotencyKey)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorUserId: uuid("actor_user_id").references(() => users.id),
    actorRole: text("actor_role"),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    action: text("action").notNull(),
    beforeJson: jsonb("before_json"),
    afterJson: jsonb("after_json"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
    index("audit_logs_created_idx").on(table.createdAt),
  ]
);

export const rateLimitBuckets = pgTable("rate_limit_buckets", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

// ============================================================================
// 8. CMS EDITORIAL, SEO/GEO INTELLIGENCE, INDEXNOW, RESEARCH & ATTRIBUTION
// ============================================================================

export const editorialArticles = pgTable(
  "editorial_articles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    category: text("category").notNull(),
    clusterKey: text("cluster_key").notNull(),
    contentMarkdown: text("content_markdown").notNull(),
    sourcesJson: jsonb("sources_json")
      .$type<Array<{ title: string; url: string; publisher: string }>>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    relatedPathsJson: jsonb("related_paths_json")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    metaTitle: text("meta_title"),
    metaDescription: text("meta_description"),
    authorName: text("author_name").notNull().default("Equipe Editorial Avellari"),
    reviewerName: text("reviewer_name"),
    status: text("status").notNull().default("DRAFT"),
    // RESEARCH | DRAFT | FACT_CHECK | SPECIALIST_REVIEW | APPROVED | PUBLISHED | ARCHIVED
    versionNumber: integer("version_number").notNull().default(1),
    needsReviewFlag: boolean("needs_review_flag").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("editorial_articles_slug_uidx").on(table.slug),
    index("editorial_articles_status_idx").on(table.status),
  ]
);

export const urlRedirects = pgTable(
  "url_redirects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourcePath: text("source_path").notNull(),
    destinationPath: text("destination_path").notNull(),
    statusCode: integer("status_code").notNull().default(308),
    isActive: boolean("is_active").notNull().default(true),
    notes: text("notes"),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("url_redirects_source_uidx").on(table.sourcePath)]
);

export const indexnowSubmissions = pgTable(
  "indexnow_submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    urlListJson: jsonb("url_list_json").$type<string[]>().notNull(),
    urlHash: text("url_hash").notNull(),
    endpoint: text("endpoint").notNull().default("https://api.indexnow.org/indexnow"),
    httpStatus: integer("http_status"),
    status: text("status").notNull().default("PENDING"), // PENDING | SUBMITTED | FAILED | SKIPPED_NO_KEY
    attempts: integer("attempts").notNull().default(0),
    responseBody: text("response_body"),
    indexationStatus: text("indexation_status").notNull().default("NOT_VERIFIED"), // NOT_VERIFIED | CONFIRMED_EXTERNAL
    triggeredBy: uuid("triggered_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
  },
  (table) => [
    index("indexnow_hash_idx").on(table.urlHash),
    index("indexnow_status_idx").on(table.status),
  ]
);

export const geoPrompts = pgTable(
  "geo_prompts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    promptText: text("prompt_text").notNull(),
    category: text("category").notNull(),
    intentType: text("intent_type").notNull().default("COMMERCIAL"), // COMMERCIAL | INFORMATIONAL | COMPARATIVE | NAVIGATIONAL
    targetUrl: text("target_url").notNull().default("/"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("geo_prompts_text_uidx").on(table.promptText)]
);

export const geoObservations = pgTable(
  "geo_observations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    promptId: uuid("prompt_id")
      .notNull()
      .references(() => geoPrompts.id, { onDelete: "cascade" }),
    platform: text("platform").notNull(),
    // CHATGPT_SEARCH | GOOGLE_AI_OVERVIEWS | GOOGLE_AI_MODE | COPILOT | PERPLEXITY | CLAUDE | GEMINI
    modelName: text("model_name"),
    observedAt: timestamp("observed_at", { withTimezone: true }).defaultNow().notNull(),
    language: text("language").notNull().default("pt-BR"),
    region: text("region").notNull().default("BR"),
    webSearchEnabled: boolean("web_search_enabled").notNull().default(true),
    avellariMentioned: boolean("avellari_mentioned").notNull().default(false),
    avellariCitedWithUrl: boolean("avellari_cited_with_url").notNull().default(false),
    citedUrl: text("cited_url"),
    competitorsMentionedJson: jsonb("competitors_mentioned_json")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    sourcesJson: jsonb("sources_json")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    collectionMode: text("collection_mode").notNull().default("MANUAL"), // MANUAL | API
    notes: text("notes"),
    recordedBy: uuid("recorded_by").references(() => users.id),
  },
  (table) => [
    index("geo_obs_prompt_idx").on(table.promptId),
    index("geo_obs_platform_idx").on(table.platform),
  ]
);

export const competitorProfiles = pgTable(
  "competitor_profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    domain: text("domain"),
    positioning: text("positioning").notNull(),
    onboardingFlow: text("onboarding_flow"),
    publicRatesNotes: text("public_rates_notes"),
    freeToolsNotes: text("free_tools_notes"),
    authorityNotes: text("authority_notes"),
    aiPresenceNotes: text("ai_presence_notes"),
    lastAuditedAt: timestamp("last_audited_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("competitor_profiles_name_uidx").on(table.name)]
);

export const researchStudies = pgTable(
  "research_studies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    periodLabel: text("period_label").notNull(),
    sampleSize: integer("sample_size").notNull().default(0),
    dataOrigin: text("data_origin").notNull(),
    methodology: text("methodology").notNull(),
    limitations: text("limitations").notNull(),
    anonymizationCriteria: text("anonymization_criteria").notNull(),
    findingsJson: jsonb("findings_json")
      .$type<Array<{ metric: string; value: string; unit?: string }>>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    status: text("status").notNull().default("DRAFT"), // DRAFT | READY_FOR_REVIEW | PUBLISHED
    publishedAt: timestamp("published_at", { withTimezone: true }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("research_studies_slug_uidx").on(table.slug)]
);

export const attributionEvents = pgTable(
  "attribution_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionKey: text("session_key").notNull(),
    eventName: text("event_name").notNull(),
    // page_view | simulation_started | simulation_completed | anticipation_started | application_step_completed | application_submitted | generate_lead | contact_clicked
    landingPath: text("landing_path").notNull(),
    referrer: text("referrer"),
    acquisitionChannel: text("acquisition_channel").notNull().default("DIRECT"),
    // ORGANIC_SEARCH | AI_REFERRAL | PAID_SEARCH | SOCIAL | REFERRAL | DIRECT | EMAIL
    aiReferrer: text("ai_referrer"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmContent: text("utm_content"),
    utmTerm: text("utm_term"),
    firstTouchChannel: text("first_touch_channel"),
    lastTouchChannel: text("last_touch_channel"),
    solicitationId: uuid("solicitation_id").references(() => solicitations.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("attr_events_name_idx").on(table.eventName),
    index("attr_events_channel_idx").on(table.acquisitionChannel),
    index("attr_events_created_idx").on(table.createdAt),
  ]
);

export const seoAuditRuns = pgTable(
  "seo_audit_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cadence: text("cadence").notNull().default("MANUAL"), // DAILY | WEEKLY | MONTHLY | MANUAL
    status: text("status").notNull().default("OK"), // OK | WARNING | ERROR
    issuesCount: integer("issues_count").notNull().default(0),
    summaryJson: jsonb("summary_json").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("seo_audit_runs_created_idx").on(table.createdAt)]
);

export const externalAuthorityMentions = pgTable("external_authority_mentions", {
  id: uuid("id").defaultRandom().primaryKey(),
  sourceName: text("source_name").notNull(),
  sourceCategory: text("source_category").notNull(),
  // MEDICAL_ACCOUNTING | HOSPITAL | ASSOCIATION | PRESS | PORTAL | UNIVERSITY | PODCAST | SOCIAL
  url: text("url"),
  isSponsored: boolean("is_sponsored").notNull().default(false),
  status: text("status").notNull().default("TRACKED"), // TRACKED | PUBLISHED | OUTREACH
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

