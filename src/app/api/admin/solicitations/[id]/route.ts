import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  auditLogs,
  contracts,
  disbursements,
  doctors,
  documents,
  financialPartners,
  offers,
  receivables,
  riskAlerts,
  settlements,
  solicitationNotes,
  solicitations,
  users,
} from "@/db/schema";
import { requireAdminSession } from "@/lib/auth";
import { evaluateSolicitationRisk } from "@/lib/risk-engine";
import { dispatchNotification } from "@/lib/integrations";
import { writeAuditLog } from "@/lib/audit";
import {
  ALLOWED_STATUS_TRANSITIONS,
  STATUS_LABELS,
  type SolicitationStatus,
} from "@/lib/validators";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const { id } = await context.params;
  const solRows = await db
    .select()
    .from(solicitations)
    .where(eq(solicitations.id, id))
    .limit(1);
  const sol = solRows[0];
  if (!sol) {
    return NextResponse.json(
      { error: "Solicitação não encontrada." },
      { status: 404 }
    );
  }

  const [
    docProfileRows,
    recList,
    docList,
    notesList,
    alertsList,
    offersList,
    contractsList,
    disbList,
    partnersList,
    logsList,
  ] = await Promise.all([
    db
      .select({
        doctor: doctors,
        fullName: users.fullName,
        email: users.email,
      })
      .from(doctors)
      .innerJoin(users, eq(doctors.userId, users.id))
      .where(eq(doctors.id, sol.doctorId))
      .limit(1),
    db.select().from(receivables).where(eq(receivables.solicitationId, id)),
    db
      .select()
      .from(documents)
      .where(eq(documents.solicitationId, id))
      .orderBy(desc(documents.createdAt)),
    db
      .select({
        note: solicitationNotes,
        authorName: users.fullName,
      })
      .from(solicitationNotes)
      .leftJoin(users, eq(solicitationNotes.authorUserId, users.id))
      .where(eq(solicitationNotes.solicitationId, id))
      .orderBy(desc(solicitationNotes.createdAt)),
    db
      .select()
      .from(riskAlerts)
      .where(eq(riskAlerts.solicitationId, id))
      .orderBy(desc(riskAlerts.createdAt)),
    db
      .select({
        offer: offers,
        partnerName: financialPartners.name,
      })
      .from(offers)
      .innerJoin(
        financialPartners,
        eq(offers.financialPartnerId, financialPartners.id)
      )
      .where(eq(offers.solicitationId, id))
      .orderBy(desc(offers.createdAt)),
    db.select().from(contracts).where(eq(contracts.solicitationId, id)),
    db.select().from(disbursements).where(eq(disbursements.solicitationId, id)),
    db
      .select()
      .from(financialPartners)
      .where(eq(financialPartners.isActive, true)),
    db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.entityId, id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(50),
  ]);

  const contractIds = contractsList.map((c) => c.id);
  const settList =
    contractIds.length > 0
      ? await db
          .select()
          .from(settlements)
          .where(eq(settlements.contractId, contractIds[0]))
      : [];

  return NextResponse.json({
    solicitation: {
      ...sol,
      statusLabel: STATUS_LABELS[sol.status as SolicitationStatus] || sol.status,
      allowedNextStatuses:
        ALLOWED_STATUS_TRANSITIONS[sol.status as SolicitationStatus] || [],
    },
    doctor: docProfileRows[0]
      ? {
          id: docProfileRows[0].doctor.id,
          fullName: docProfileRows[0].fullName,
          email: docProfileRows[0].email,
          cpfMasked: docProfileRows[0].doctor.cpfMasked,
          crm: `CRM/${docProfileRows[0].doctor.crmUf} ${docProfileRows[0].doctor.crmNumber}`,
          whatsapp: docProfileRows[0].doctor.whatsapp,
          personType: docProfileRows[0].doctor.personType,
          pjCnpj: docProfileRows[0].doctor.pjCnpj,
          kycStatus: docProfileRows[0].doctor.kycStatus,
          crmVerificationStatus: docProfileRows[0].doctor.crmVerificationStatus,
          bankSummaryMasked: docProfileRows[0].doctor.bankSummaryMasked,
          bankOwnershipStatus: docProfileRows[0].doctor.bankOwnershipStatus,
          exposureLimitCents: docProfileRows[0].doctor.exposureLimitCents,
        }
      : null,
    receivables: recList,
    documents: docList,
    notes: notesList.map((n) => ({ ...n.note, authorName: n.authorName })),
    riskAlerts: alertsList,
    offers: offersList.map((o) => ({ ...o.offer, partnerName: o.partnerName })),
    contracts: contractsList,
    disbursements: disbList,
    settlements: settList,
    partners: partnersList,
    auditLogs: logsList,
  });
}

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CHANGE_STATUS"),
    status: z.string(),
    note: z.string().max(500).optional(),
    rejectionReason: z.string().max(400).optional(),
  }),
  z.object({
    action: z.literal("ASSIGN"),
    assignedAdminId: z.string().uuid().nullable(),
  }),
  z.object({
    action: z.literal("ADD_NOTE"),
    noteType: z.enum(["INTERNAL", "DOC_REQUEST", "RISK_REVIEW"]).default("INTERNAL"),
    body: z.string().min(2).max(1000),
  }),
  z.object({
    action: z.literal("VALIDATE_RECEIVABLE"),
    receivableId: z.string().uuid(),
    payerConfirmed: z.boolean(),
    registryStatus: z.enum(["NOT_REGISTERED", "MANUAL_PENDING", "REGISTERED"]).optional(),
  }),
  z.object({
    action: z.literal("VALIDATE_DOCUMENT"),
    documentId: z.string().uuid(),
    validationStatus: z.enum(["VALID", "INVALID", "NEEDS_REPLACEMENT"]),
    validationNotes: z.string().max(400).optional(),
  }),
  z.object({
    action: z.literal("RUN_RISK"),
  }),
  z.object({
    action: z.literal("APPROVE"),
    financialPartnerId: z.string().uuid().optional(),
    note: z.string().max(500).optional(),
  }),
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const { id } = await context.params;
  const solRows = await db
    .select()
    .from(solicitations)
    .where(eq(solicitations.id, id))
    .limit(1);
  const sol = solRows[0];
  if (!sol) {
    return NextResponse.json(
      { error: "Solicitação não encontrada." },
      { status: 404 }
    );
  }

  const body = await request.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Ação inválida." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const now = new Date();

  if (data.action === "CHANGE_STATUS") {
    const allowed =
      ALLOWED_STATUS_TRANSITIONS[sol.status as SolicitationStatus] || [];
    if (!allowed.includes(data.status as SolicitationStatus)) {
      return NextResponse.json(
        {
          error: `Transição de "${sol.status}" para "${data.status}" não é permitida pelo fluxo operacional.`,
        },
        { status: 409 }
      );
    }

    // Prevent manual bypass of APPROVED -> PAID without confirmed disbursement!
    if (data.status === "PAID" || data.status === "SETTLED") {
      return NextResponse.json(
        {
          error:
            "Status Paga e Liquidada só podem ser confirmados via Tesouraria/Conciliação com registro no Razão Contábil.",
        },
        { status: 409 }
      );
    }

    if (data.status === "APPROVED" && sol.requiresDualApproval && !sol.secondApproverId) {
      return NextResponse.json(
        {
          error:
            "Esta operação exige aprovação em dupla alçada. Utilize o botão de Aprovação com dois aprovadores distintos.",
        },
        { status: 409 }
      );
    }

    await db
      .update(solicitations)
      .set({
        status: data.status,
        rejectionReason:
          data.status === "REJECTED" ? data.rejectionReason || data.note || null : sol.rejectionReason,
        updatedAt: now,
      })
      .where(eq(solicitations.id, id));

    await db.insert(solicitationNotes).values({
      solicitationId: id,
      authorUserId: auth.session.user.id,
      noteType: "STATUS_CHANGE",
      body:
        data.note ||
        `Status alterado de ${STATUS_LABELS[sol.status as SolicitationStatus] || sol.status} para ${STATUS_LABELS[data.status as SolicitationStatus] || data.status}.`,
    });

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "SOLICITATION",
      entityId: id,
      action: "STATUS_CHANGED",
      before: { status: sol.status },
      after: { status: data.status, note: data.note },
    });

    return NextResponse.json({ ok: true, status: data.status });
  }

  if (data.action === "ASSIGN") {
    await db
      .update(solicitations)
      .set({ assignedAdminId: data.assignedAdminId, updatedAt: now })
      .where(eq(solicitations.id, id));

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "SOLICITATION",
      entityId: id,
      action: "ASSIGNED",
      before: { assignedAdminId: sol.assignedAdminId },
      after: { assignedAdminId: data.assignedAdminId },
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "ADD_NOTE") {
    await db.insert(solicitationNotes).values({
      solicitationId: id,
      authorUserId: auth.session.user.id,
      noteType: data.noteType,
      body: data.body.trim(),
    });

    if (data.noteType === "DOC_REQUEST") {
      await db
        .update(solicitations)
        .set({ status: "DOCS_PENDING", updatedAt: now })
        .where(eq(solicitations.id, id));

      // Notify doctor honestly about requested document
      const docRow = (
        await db
          .select({ whatsapp: doctors.whatsapp, email: users.email, userId: users.id })
          .from(doctors)
          .innerJoin(users, eq(doctors.userId, users.id))
          .where(eq(doctors.id, sol.doctorId))
          .limit(1)
      )[0];
      if (docRow) {
        await dispatchNotification({
          channel: "WHATSAPP",
          recipient: docRow.whatsapp,
          templateKey: "DOC_REQUEST",
          body: `Avellari (Protocolo ${sol.protocol}): Solicitamos documentação complementar: ${data.body.trim()}`,
          userId: docRow.userId,
          solicitationId: id,
        });
      }
    }

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "SOLICITATION",
      entityId: id,
      action: `NOTE_${data.noteType}`,
      after: { body: data.body.trim() },
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "VALIDATE_RECEIVABLE") {
    await db
      .update(receivables)
      .set({
        payerConfirmed: data.payerConfirmed,
        payerConfirmedBy: data.payerConfirmed ? auth.session.user.id : null,
        payerConfirmedAt: data.payerConfirmed ? now : null,
        status: data.payerConfirmed ? "PAYER_CONFIRMED" : "UNDER_REVIEW",
        ...(data.registryStatus ? { registryStatus: data.registryStatus } : {}),
        updatedAt: now,
      })
      .where(eq(receivables.id, data.receivableId));

    await evaluateSolicitationRisk(id);

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "RECEIVABLE",
      entityId: data.receivableId,
      action: "ADMIN_VALIDATED_RECEIVABLE",
      after: { payerConfirmed: data.payerConfirmed },
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "VALIDATE_DOCUMENT") {
    await db
      .update(documents)
      .set({
        validationStatus: data.validationStatus,
        validationNotes: data.validationNotes ?? null,
        validatedBy: auth.session.user.id,
        validatedAt: now,
      })
      .where(eq(documents.id, data.documentId));

    await evaluateSolicitationRisk(id);

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "DOCUMENT",
      entityId: data.documentId,
      action: "DOCUMENT_VALIDATED",
      after: { validationStatus: data.validationStatus },
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "RUN_RISK") {
    const risk = await evaluateSolicitationRisk(id);
    return NextResponse.json({ ok: true, risk });
  }

  if (data.action === "APPROVE") {
    // Re-evaluate risk before approving
    const risk = await evaluateSolicitationRisk(id);
    const hasCriticalOpen = (
      await db
        .select()
        .from(riskAlerts)
        .where(eq(riskAlerts.solicitationId, id))
    ).some((a) => a.status === "OPEN" && a.severity === "CRITICAL");

    if (hasCriticalOpen) {
      return NextResponse.json(
        {
          error:
            "Existem alertas críticos de risco/antifraude em aberto. Resolva ou descarte com justificativa antes de aprovar.",
        },
        { status: 409 }
      );
    }

    const partnerId = data.financialPartnerId || sol.financialPartnerId;

    // Enforce Dual-Control Approval (Dupla Alçada)
    if (risk.requiresDualApproval) {
      if (!sol.firstApproverId) {
        await db
          .update(solicitations)
          .set({
            firstApproverId: auth.session.user.id,
            firstApprovedAt: now,
            financialPartnerId: partnerId,
            status: "SENT_TO_FUNDER",
            updatedAt: now,
          })
          .where(eq(solicitations.id, id));

        await db.insert(solicitationNotes).values({
          solicitationId: id,
          authorUserId: auth.session.user.id,
          noteType: "RISK_REVIEW",
          body: `1ª alçada de aprovação registrada (${data.note || "sem observações"}). Aguardando 2ª alçada distinta.`,
        });

        await writeAuditLog({
          actorUserId: auth.session.user.id,
          actorRole: auth.session.user.role,
          entityType: "SOLICITATION",
          entityId: id,
          action: "FIRST_APPROVAL_GRANTED",
        });

        return NextResponse.json({
          ok: true,
          awaitingSecondApproval: true,
          message:
            "Primeira aprovação registrada. Por regra de dupla alçada, um segundo aprovador distinto deve confirmar.",
        });
      }

      if (sol.firstApproverId === auth.session.user.id) {
        return NextResponse.json(
          {
            error:
              "Regra de dupla alçada: o segundo aprovador deve ser um usuário administrador distinto do primeiro.",
            code: "DUAL_APPROVAL_DISTINCT_USER_REQUIRED",
          },
          { status: 403 }
        );
      }

      await db
        .update(solicitations)
        .set({
          secondApproverId: auth.session.user.id,
          secondApprovedAt: now,
          financialPartnerId: partnerId,
          status: "APPROVED",
          updatedAt: now,
        })
        .where(eq(solicitations.id, id));
    } else {
      await db
        .update(solicitations)
        .set({
          firstApproverId: auth.session.user.id,
          firstApprovedAt: now,
          financialPartnerId: partnerId,
          status: "APPROVED",
          updatedAt: now,
        })
        .where(eq(solicitations.id, id));
    }

    await db
      .update(receivables)
      .set({ status: "APPROVED", updatedAt: now })
      .where(eq(receivables.solicitationId, id));

    await db.insert(solicitationNotes).values({
      solicitationId: id,
      authorUserId: auth.session.user.id,
      noteType: "STATUS_CHANGE",
      body: `Operação aprovada para disponibilização de oferta definitiva. ${data.note || ""}`.trim(),
    });

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "SOLICITATION",
      entityId: id,
      action: "SOLICITATION_APPROVED",
      after: { financialPartnerId: partnerId, dualApproval: risk.requiresDualApproval },
    });

    return NextResponse.json({
      ok: true,
      awaitingSecondApproval: false,
      status: "APPROVED",
    });
  }

  return NextResponse.json({ error: "Ação não suportada." }, { status: 400 });
}
