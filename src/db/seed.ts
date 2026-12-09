import "./load-env";
import { eq } from "drizzle-orm";
import { db, pool } from "./index";
import {
  companies,
  coupons,
  economicGroups,
  financialPartners,
  ledgerAccounts,
  marketingCampaigns,
  pricingRuleVersions,
  recoveryTemplates,
  users,
} from "./schema";
import { encryptSensitive, hashPassword, sha256Hex } from "../lib/crypto";
import { LEDGER_ACCOUNT_CODES } from "../lib/ledger";

function makeValidCnpj(base12: string): string {
  const digits = base12.replace(/\D/g, "").slice(0, 12).padEnd(12, "0");
  const calc = (s: string, weights: number[]) => {
    const sum = s
      .split("")
      .reduce((acc, ch, i) => acc + Number(ch) * weights[i], 0);
    const mod = sum % 11;
    return mod < 2 ? 0 : 11 - mod;
  };
  const d1 = calc(digits, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = calc(`${digits}${d1}`, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return `${digits}${d1}${d2}`;
}

export const DEV_ADMIN_TOTP_SECRET = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";

async function seed() {
  console.log("Seeding Avellari operational baseline...");

  // 1. Ledger Accounts (Double-Entry Chart of Accounts)
  const accountsData = [
    {
      code: LEDGER_ACCOUNT_CODES.RECEIVABLES_CEDED,
      name: "Recebíveis Médicos Cedidos a Liquidar",
      accountType: "ASSET",
    },
    {
      code: LEDGER_ACCOUNT_CODES.SETTLEMENT_CLEARING,
      name: "Liquidações Confirmadas em Conciliação",
      accountType: "ASSET",
    },
    {
      code: LEDGER_ACCOUNT_CODES.COMMISSION_RECEIVABLE,
      name: "Comissões Avellari a Receber",
      accountType: "ASSET",
    },
    {
      code: LEDGER_ACCOUNT_CODES.FUNDING_PARTNER_LIABILITY,
      name: "Funding Alocado — Parceiros Financeiros",
      accountType: "LIABILITY",
    },
    {
      code: LEDGER_ACCOUNT_CODES.DOCTOR_DISBURSEMENT_PAYABLE,
      name: "Desembolsos a Profissionais Médicos",
      accountType: "LIABILITY",
    },
    {
      code: LEDGER_ACCOUNT_CODES.IOF_TAX_LIABILITY,
      name: "IOF e Tributos Operacionais",
      accountType: "LIABILITY",
    },
    {
      code: LEDGER_ACCOUNT_CODES.AVELLARI_COMMISSION_REV,
      name: "Receita de Originação e Plataforma Avellari",
      accountType: "REVENUE",
    },
    {
      code: LEDGER_ACCOUNT_CODES.FUNDING_DISCOUNT_REV,
      name: "Receita de Deságio do Parceiro Financeiro",
      accountType: "REVENUE",
    },
    {
      code: LEDGER_ACCOUNT_CODES.DEFAULT_LOSS_EXPENSE,
      name: "Provisão para Perdas / Inadimplência",
      accountType: "EXPENSE",
    },
  ];

  for (const acc of accountsData) {
    await db
      .insert(ledgerAccounts)
      .values(acc)
      .onConflictDoNothing({ target: ledgerAccounts.code });
  }

  // 2. Initial Versioned Pricing Rules (v1)
  const existingRule = await db
    .select()
    .from(pricingRuleVersions)
    .where(eq(pricingRuleVersions.versionNumber, 1))
    .limit(1);

  if (!existingRule[0]) {
    await db.insert(pricingRuleVersions).values({
      versionNumber: 1,
      isActive: true,
      name: "Tabela Padrão Avellari v1",
      minAmountCents: 50_000, // R$ 500,00
      maxAmountCents: 50_000_000, // R$ 500.000,00
      minTermDays: 5,
      maxTermDays: 120,
      minMonthlyRateBps: 150, // 1.50%/mês
      maxMonthlyRateBps: 490, // 4.90%/mês
      termRatesJson: [
        { maxDays: 15, monthlyRateBps: 210 },
        { maxDays: 30, monthlyRateBps: 225 },
        { maxDays: 45, monthlyRateBps: 235 },
        { maxDays: 60, monthlyRateBps: 245 },
        { maxDays: 90, monthlyRateBps: 260 },
        { maxDays: 120, monthlyRateBps: 275 },
      ],
      avellariCommissionBps: 65,
      fundingCostBps: 145,
      iofFixedBps: 38,
      iofDailyMicros: 82,
      operationalFeeCents: 0,
      defaultDoctorLimitCents: 15_000_000,
      defaultPayerLimitCents: 200_000_000,
      promotionalRulesJson: [
        {
          code: "PRIMEIRAANTECIPACAO",
          label: "Condição de boas-vindas (-20 bps/mês)",
          rateDiscountBps: 20,
          active: true,
        },
      ],
    });
  }

  // 3. Financial Partners
  const existingPartners = await db.select().from(financialPartners);
  if (existingPartners.length === 0) {
    await db.insert(financialPartners).values([
      {
        name: "Securitizadora Saúde Brasil",
        legalName: "Saúde Brasil Companhia Securitizadora de Créditos S.A.",
        cnpj: makeValidCnpj("412001000001"),
        partnerType: "SECURITIZADORA",
        integrationMode: "MANUAL",
        fundingLimitCents: 1_000_000_000, // R$ 10M
        allocatedCents: 0,
        baseFundingCostBps: 140,
        defaultMonthlyRateBps: 235,
        isActive: true,
      },
      {
        name: "FIDC MedRecebíveis I",
        legalName: "Fundo de Investimento em Direitos Creditórios MedRecebíveis I",
        cnpj: makeValidCnpj("485002000001"),
        partnerType: "FIDC",
        integrationMode: "MANUAL",
        fundingLimitCents: 2_500_000_000, // R$ 25M
        allocatedCents: 0,
        baseFundingCostBps: 135,
        defaultMonthlyRateBps: 225,
        isActive: true,
      },
    ]);
  }

  // 4. Economic Groups & Initial Registered Payers / Partner Companies
  let group = (await db.select().from(economicGroups).limit(1))[0];
  if (!group) {
    [group] = await db
      .insert(economicGroups)
      .values({
        name: "Grupo Hospitalar Metropolitano",
        exposureLimitCents: 500_000_000,
        notes: "Grupo econômico de referência para homologação de pagadores.",
      })
      .returning();
  }

  const cnpjSantaChiara = makeValidCnpj("521001000001");
  const cnpjPinheiros = makeValidCnpj("521002000001");
  const cnpjCoopMed = makeValidCnpj("521003000001");

  const companiesSeed = [
    {
      economicGroupId: group.id,
      legalName: "Hospital Santa Chiara Serviços Médicos S.A.",
      tradeName: "Hospital Santa Chiara",
      cnpj: cnpjSantaChiara,
      companyType: "HOSPITAL",
      isPartnerCompany: true,
      isRegisteredPayer: true,
      riskRating: "A",
      exposureLimitCents: 300_000_000,
      defaultPaymentDays: 45,
      settlementInstructions: {
        bankName: "Banco Parceiro Liquidação (definido por contrato de cessão)",
        notes:
          "Liquidação direta ao adquirente conforme notificação formal de cessão de crédito.",
      },
    },
    {
      economicGroupId: group.id,
      legalName: "Clínica Médica Pinheiros Especialidades Ltda.",
      tradeName: "Clínica Médica Pinheiros",
      cnpj: cnpjPinheiros,
      companyType: "CLINIC",
      isPartnerCompany: true,
      isRegisteredPayer: true,
      riskRating: "B",
      exposureLimitCents: 120_000_000,
      defaultPaymentDays: 30,
    },
    {
      economicGroupId: null,
      legalName: "Cooperativa de Trabalho Médico Integrado",
      tradeName: "Cooperativa Médica Integrada",
      cnpj: cnpjCoopMed,
      companyType: "COOPERATIVE",
      isPartnerCompany: false,
      isRegisteredPayer: true,
      riskRating: "B",
      exposureLimitCents: 180_000_000,
      defaultPaymentDays: 60,
    },
  ];

  for (const comp of companiesSeed) {
    await db
      .insert(companies)
      .values(comp)
      .onConflictDoNothing({ target: companies.cnpj });
  }

  const santaChiara = (
    await db
      .select()
      .from(companies)
      .where(eq(companies.cnpj, cnpjSantaChiara))
      .limit(1)
  )[0];
  const pinheiros = (
    await db
      .select()
      .from(companies)
      .where(eq(companies.cnpj, cnpjPinheiros))
      .limit(1)
  )[0];

  // 5. Internal Admins (with TOTP MFA ready for dev/acceptance) & Company Portal Users
  const devBackupHashes = ["AVEL-0001", "AVEL-0002"].map((c) => sha256Hex(c));

  const usersSeed = [
    {
      email: "admin@avellari.com.br",
      passwordHash: hashPassword("Avellari@Admin2026"),
      fullName: "Diretoria Operacional Avellari",
      phone: "11999990001",
      role: "ADMIN",
      companyId: null,
      accountStatus: "ACTIVE",
      mfaEnabled: true,
      mfaSecretEncrypted: encryptSensitive(DEV_ADMIN_TOTP_SECRET),
      mfaBackupCodesHash: devBackupHashes,
    },
    {
      email: "credito@avellari.com.br",
      passwordHash: hashPassword("Avellari@Credito2026"),
      fullName: "Comitê de Crédito Avellari",
      phone: "11999990002",
      role: "CREDIT_ANALYST",
      companyId: null,
      accountStatus: "ACTIVE",
      mfaEnabled: true,
      mfaSecretEncrypted: encryptSensitive(DEV_ADMIN_TOTP_SECRET),
      mfaBackupCodesHash: devBackupHashes,
    },
    {
      email: "gestao@santachiara.com.br",
      passwordHash: hashPassword("Empresa@2026"),
      fullName: "Gestão Médica Santa Chiara",
      phone: "11999990010",
      role: "COMPANY_ADMIN",
      companyId: santaChiara?.id ?? null,
      accountStatus: "ACTIVE",
      mfaEnabled: false,
    },
    {
      email: "gestao@clinicapinheiros.com.br",
      passwordHash: hashPassword("Empresa@2026"),
      fullName: "Diretoria Clínica Pinheiros",
      phone: "11999990020",
      role: "COMPANY_ADMIN",
      companyId: pinheiros?.id ?? null,
      accountStatus: "ACTIVE",
      mfaEnabled: false,
    },
  ];

  for (const u of usersSeed) {
    await db
      .insert(users)
      .values(u)
      .onConflictDoNothing({ target: users.email });
  }

  // 6. Configurable Recovery Templates
  const templatesSeed = [
    {
      key: "ABANDONED_DRAFT_WHATSAPP",
      name: "Recuperação de solicitação abandonada (WhatsApp)",
      channel: "WHATSAPP",
      triggerStage: "DRAFT_ABANDONED",
      subject: null,
      bodyTemplate:
        "Olá, Dr. {{nome}}! Sua solicitação de antecipação na Avellari está quase concluída. Você pode continuar de onde parou através do seu link seguro: {{link}}",
      minDelayMinutes: 30,
      maxSendsPerLead: 2,
      isActive: true,
    },
    {
      key: "ABANDONED_DRAFT_EMAIL",
      name: "Recuperação de solicitação abandonada (E-mail)",
      channel: "EMAIL",
      triggerStage: "DRAFT_ABANDONED",
      subject: "Continue sua solicitação na Avellari",
      bodyTemplate:
        "Olá, Dr. {{nome}}. Salvamos o andamento da sua solicitação de antecipação. Acesse seu link seguro para concluir quando preferir: {{link}}",
      minDelayMinutes: 60,
      maxSendsPerLead: 2,
      isActive: true,
    },
    {
      key: "DOCS_PENDING_WHATSAPP",
      name: "Lembrete de documentação pendente (WhatsApp)",
      channel: "WHATSAPP",
      triggerStage: "DOCS_PENDING",
      subject: null,
      bodyTemplate:
        "Olá, Dr. {{nome}}! Para avançarmos na validação do protocolo {{protocolo}}, envie os documentos pendentes pelo seu acesso seguro: {{link}}",
      minDelayMinutes: 120,
      maxSendsPerLead: 2,
      isActive: true,
    },
    {
      key: "OFFER_READY_WHATSAPP",
      name: "Oferta definitiva disponível (WhatsApp)",
      channel: "WHATSAPP",
      triggerStage: "OFFER_PENDING",
      subject: null,
      bodyTemplate:
        "Olá, Dr. {{nome}}! Sua oferta definitiva para o protocolo {{protocolo}} está disponível para revisão e assinatura eletrônica: {{link}}",
      minDelayMinutes: 5,
      maxSendsPerLead: 2,
      isActive: true,
    },
  ];

  for (const tpl of templatesSeed) {
    await db
      .insert(recoveryTemplates)
      .values(tpl)
      .onConflictDoNothing({ target: recoveryTemplates.key });
  }

  // 7. Coupon & Campaign baseline
  await db
    .insert(coupons)
    .values({
      code: "PRIMEIRAANTECIPACAO",
      description: "Condição inaugural — redução de 0,20% a.m. na taxa estimada",
      discountRateBpsOff: 20,
      maxUses: 500,
      isActive: true,
    })
    .onConflictDoNothing({ target: coupons.code });

  await db
    .insert(marketingCampaigns)
    .values([
      {
        name: "SEO Orgânico — Antecipação Médica",
        channel: "SEO",
        utmCampaign: "organico-seo",
        budgetCents: 0,
        spentCents: 0,
      },
      {
        name: "Busca Institucional Google",
        channel: "GOOGLE_ADS",
        utmCampaign: "google-antecipacao-plantoes",
        budgetCents: 1_500_000,
        spentCents: 0,
      },
    ])
    .onConflictDoNothing({ target: marketingCampaigns.utmCampaign });

  console.log("Seed completed successfully.");
  console.log("Dev Admin 1: admin@avellari.com.br / Avellari@Admin2026");
  console.log("Dev Admin 2 (dupla alçada): credito@avellari.com.br / Avellari@Credito2026");
  console.log("Dev Company 1: gestao@santachiara.com.br / Empresa@2026");
  console.log("Dev Company 2: gestao@clinicapinheiros.com.br / Empresa@2026");
  console.log("Dev TOTP Base32 Secret (admins):", DEV_ADMIN_TOTP_SECRET);
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
