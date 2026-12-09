import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  coupons,
  crmLeads,
  doctors,
  marketingCampaigns,
  notificationLogs,
  recoveryTemplates,
  referralLinks,
  simulations,
  solicitations,
  users,
} from "@/db/schema";
import { issueSecureAccessToken, requireAdminSession } from "@/lib/auth";
import { dispatchNotification } from "@/lib/integrations";
import { writeAuditLog } from "@/lib/audit";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const [
    leads,
    templates,
    campaigns,
    couponsList,
    referrals,
    notifications,
    utmStats,
    recurrenceStats,
  ] = await Promise.all([
    db.select().from(crmLeads).orderBy(desc(crmLeads.updatedAt)).limit(150),
    db.select().from(recoveryTemplates).orderBy(recoveryTemplates.key),
    db
      .select()
      .from(marketingCampaigns)
      .orderBy(desc(marketingCampaigns.createdAt)),
    db.select().from(coupons).orderBy(desc(coupons.createdAt)),
    db.select().from(referralLinks).orderBy(desc(referralLinks.createdAt)),
    db
      .select()
      .from(notificationLogs)
      .orderBy(desc(notificationLogs.createdAt))
      .limit(80),
    db.execute<{
      utm_source: string;
      simulations_count: string;
      solicitations_count: string;
      converted_count: string;
    }>(sql`
      SELECT
        COALESCE(s.utm_source, 'direct') AS utm_source,
        COUNT(DISTINCT s.id)::bigint AS simulations_count,
        COUNT(DISTINCT sol.id)::bigint AS solicitations_count,
        COUNT(DISTINCT CASE WHEN sol.status IN ('AWAITING_PAYMENT', 'PAID', 'SETTLED') THEN sol.id END)::bigint AS converted_count
      FROM simulations s
      LEFT JOIN solicitations sol ON sol.simulation_id = s.id
      GROUP BY COALESCE(s.utm_source, 'direct')
      ORDER BY simulations_count DESC
      LIMIT 20
    `),
    db.execute<{ total_doctors: string; recurring_doctors: string }>(sql`
      SELECT
        COUNT(DISTINCT doctor_id)::bigint AS total_doctors,
        COUNT(DISTINCT CASE WHEN cnt > 1 THEN doctor_id END)::bigint AS recurring_doctors
      FROM (
        SELECT doctor_id, COUNT(*) AS cnt
        FROM solicitations
        WHERE status NOT IN ('DRAFT', 'CANCELLED')
        GROUP BY doctor_id
      ) t
    `),
  ]);

  return NextResponse.json({
    leads,
    templates,
    campaigns,
    coupons: couponsList,
    referrals,
    notifications,
    utmAttribution: utmStats.rows.map((r) => ({
      source: r.utm_source,
      simulations: Number(r.simulations_count),
      solicitations: Number(r.solicitations_count),
      converted: Number(r.converted_count),
    })),
    recurrence: {
      totalDoctorsWithSolicitations: Number(
        recurrenceStats.rows[0]?.total_doctors ?? 0
      ),
      recurringDoctors: Number(recurrenceStats.rows[0]?.recurring_doctors ?? 0),
    },
  });
}

const growthActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("SEND_RECOVERY"),
    leadId: z.string().uuid(),
    templateKey: z.string().min(2),
  }),
  z.object({
    action: z.literal("UPDATE_TEMPLATE"),
    templateId: z.string().uuid(),
    subject: z.string().max(180).nullable().optional(),
    bodyTemplate: z.string().min(10).max(1000),
    maxSendsPerLead: z.number().int().min(1).max(5),
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal("UPDATE_LEAD"),
    leadId: z.string().uuid(),
    stage: z
      .enum([
        "SIMULATED",
        "DRAFT_ABANDONED",
        "DOCS_PENDING",
        "OFFER_PENDING",
        "CONVERTED",
        "LOST",
      ])
      .optional(),
    notes: z.string().max(1000).optional(),
  }),
  z.object({
    action: z.literal("CREATE_COUPON"),
    code: z.string().min(3).max(30),
    description: z.string().min(3).max(200),
    discountRateBpsOff: z.number().int().min(5).max(200),
    maxUses: z.number().int().positive().nullable().optional(),
  }),
  z.object({
    action: z.literal("CREATE_REFERRAL"),
    code: z.string().min(3).max(30),
    ownerName: z.string().min(2).max(160),
    partnerType: z.enum(["DOCTOR", "COMMERCIAL_PARTNER", "COMPANY"]),
    commissionBps: z.number().int().min(0).max(100),
  }),
  z.object({
    action: z.literal("CREATE_CAMPAIGN"),
    name: z.string().min(3).max(160),
    channel: z.enum([
      "GOOGLE_ADS",
      "META_ADS",
      "SEO",
      "REFERRAL",
      "DIRECT",
      "PARTNERSHIP",
    ]),
    utmCampaign: z.string().min(2).max(80),
    budgetCents: z.number().int().min(0),
    spentCents: z.number().int().min(0).default(0),
  }),
]);

export async function POST(request: Request) {
  const auth = await requireAdminSession({
    allowedRoles: ["ADMIN", "COMMERCIAL"],
  });
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const body = await request.json();
  const parsed = growthActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Parâmetros inválidos." },
      { status: 400 }
    );
  }

  const d = parsed.data;

  if (d.action === "SEND_RECOVERY") {
    const [leadRows, tplRows] = await Promise.all([
      db.select().from(crmLeads).where(eq(crmLeads.id, d.leadId)).limit(1),
      db
        .select()
        .from(recoveryTemplates)
        .where(eq(recoveryTemplates.key, d.templateKey))
        .limit(1),
    ]);
    const lead = leadRows[0];
    const tpl = tplRows[0];
    if (!lead || !tpl) {
      return NextResponse.json(
        { error: "Lead ou template não encontrado." },
        { status: 404 }
      );
    }

    // Respect frequency caps & communication preferences!
    let doctorRow = null;
    let userRow = null;
    let solRow = null;
    if (lead.solicitationId) {
      solRow = (
        await db
          .select()
          .from(solicitations)
          .where(eq(solicitations.id, lead.solicitationId))
          .limit(1)
      )[0];
      if (solRow) {
        doctorRow = (
          await db
            .select()
            .from(doctors)
            .where(eq(doctors.id, solRow.doctorId))
            .limit(1)
        )[0];
        if (doctorRow) {
          userRow = (
            await db
              .select()
              .from(users)
              .where(eq(users.id, doctorRow.userId))
              .limit(1)
          )[0];
        }
      }
    }

    if (doctorRow && doctorRow.recoveryContactCount >= tpl.maxSendsPerLead) {
      return NextResponse.json(
        {
          error: `Limite de frequência atingido (${tpl.maxSendsPerLead} envios de recuperação para este contato).`,
        },
        { status: 429 }
      );
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    let secureLink = `${appUrl}/acompanhar`;
    if (userRow && solRow) {
      const issued = await issueSecureAccessToken({
        userId: userRow.id,
        solicitationId: solRow.id,
        purpose: solRow.status === "DRAFT" ? "RESUME_DRAFT" : "TRACK_SOLICITATION",
        ttlHours: 72,
      });
      secureLink =
        solRow.status === "DRAFT"
          ? `${appUrl}/?retomar=${issued.rawToken}`
          : `${appUrl}/acompanhar?token=${issued.rawToken}`;
    }

    const renderedBody = tpl.bodyTemplate
      .replace(/\{\{nome\}\}/gi, lead.fullName.split(" ")[0] || lead.fullName)
      .replace(/\{\{protocolo\}\}/gi, solRow?.protocol || "Avellari")
      .replace(/\{\{link\}\}/gi, secureLink);

    const recipient =
      tpl.channel === "EMAIL" ? lead.email || "" : lead.whatsapp || "";
    if (!recipient) {
      return NextResponse.json(
        { error: `Lead não possui ${tpl.channel} cadastrado.` },
        { status: 400 }
      );
    }

    const res = await dispatchNotification({
      channel: tpl.channel as "WHATSAPP" | "EMAIL",
      recipient,
      templateKey: tpl.key,
      subject: tpl.subject || undefined,
      body: renderedBody,
      userId: userRow?.id ?? null,
      solicitationId: solRow?.id ?? null,
      leadId: lead.id,
    });

    if (doctorRow) {
      await db
        .update(doctors)
        .set({
          recoveryContactCount: doctorRow.recoveryContactCount + 1,
          lastRecoveryContactAt: new Date(),
        })
        .where(eq(doctors.id, doctorRow.id));
    }

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "CRM_LEAD",
      entityId: lead.id,
      action: "RECOVERY_MESSAGE_TRIGGERED",
      after: { channel: tpl.channel, deliveryStatus: res.status },
    });

    return NextResponse.json({
      ok: true,
      deliveryStatus: res.status,
      providerNote: res.providerNote,
      preview: renderedBody,
    });
  }

  if (d.action === "UPDATE_TEMPLATE") {
    await db
      .update(recoveryTemplates)
      .set({
        subject: d.subject ?? null,
        bodyTemplate: d.bodyTemplate,
        maxSendsPerLead: d.maxSendsPerLead,
        isActive: d.isActive,
        updatedAt: new Date(),
      })
      .where(eq(recoveryTemplates.id, d.templateId));
    return NextResponse.json({ ok: true });
  }

  if (d.action === "UPDATE_LEAD") {
    await db
      .update(crmLeads)
      .set({
        ...(d.stage ? { stage: d.stage } : {}),
        ...(d.notes !== undefined ? { notes: d.notes } : {}),
        updatedAt: new Date(),
      })
      .where(eq(crmLeads.id, d.leadId));
    return NextResponse.json({ ok: true });
  }

  if (d.action === "CREATE_COUPON") {
    const [created] = await db
      .insert(coupons)
      .values({
        code: d.code.trim().toUpperCase(),
        description: d.description.trim(),
        discountRateBpsOff: d.discountRateBpsOff,
        maxUses: d.maxUses ?? null,
      })
      .returning();
    return NextResponse.json({ coupon: created });
  }

  if (d.action === "CREATE_REFERRAL") {
    const [created] = await db
      .insert(referralLinks)
      .values({
        code: d.code.trim().toUpperCase(),
        ownerName: d.ownerName.trim(),
        partnerType: d.partnerType,
        commissionBps: d.commissionBps,
      })
      .returning();
    return NextResponse.json({ referral: created });
  }

  if (d.action === "CREATE_CAMPAIGN") {
    const [created] = await db
      .insert(marketingCampaigns)
      .values({
        name: d.name.trim(),
        channel: d.channel,
        utmCampaign: d.utmCampaign.trim().toLowerCase(),
        budgetCents: d.budgetCents,
        spentCents: d.spentCents,
      })
      .returning();
    return NextResponse.json({ campaign: created });
  }

  return NextResponse.json({ error: "Ação desconhecida." }, { status: 400 });
}
