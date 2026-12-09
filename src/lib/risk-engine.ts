import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  companies,
  doctors,
  documents,
  economicGroups,
  receivables,
  riskAlerts,
  solicitations,
} from "@/db/schema";

const DUAL_APPROVAL_THRESHOLD_CENTS = 2_000_000; // R$ 20.000,00

export interface RiskEvaluationSummary {
  riskScore: number; // 0 (lowest risk) to 100 (highest risk)
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  requiresDualApproval: boolean;
  alertsCreated: number;
  alerts: Array<{
    alertType: string;
    severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    description: string;
  }>;
}

export async function evaluateSolicitationRisk(
  solicitationId: string
): Promise<RiskEvaluationSummary> {
  const solRows = await db
    .select()
    .from(solicitations)
    .where(eq(solicitations.id, solicitationId))
    .limit(1);
  const sol = solRows[0];
  if (!sol) {
    throw new Error("Solicitação não encontrada para análise de risco.");
  }

  const [docList, recList, doctorRows] = await Promise.all([
    db
      .select()
      .from(documents)
      .where(eq(documents.solicitationId, solicitationId)),
    db
      .select()
      .from(receivables)
      .where(eq(receivables.solicitationId, solicitationId)),
    db.select().from(doctors).where(eq(doctors.id, sol.doctorId)).limit(1),
  ]);
  const doctor = doctorRows[0];

  const findings: Array<{
    alertType: string;
    severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    description: string;
    receivableId?: string;
  }> = [];

  let riskScore = 15; // Base score for unverified request

  // 1. Payer registration & exposure check
  if (!sol.payerCompanyId) {
    riskScore += 20;
    findings.push({
      alertType: "UNREGISTERED_PAYER",
      severity: "MEDIUM",
      description: `Pagador "${sol.payerNameInput}" ainda não possui cadastro homologado na Avellari. Requer validação cadastral e confirmação direta.`,
    });
  } else {
    const compRows = await db
      .select()
      .from(companies)
      .where(eq(companies.id, sol.payerCompanyId))
      .limit(1);
    const comp = compRows[0];
    if (comp) {
      // Calculate active exposure for this payer
      const expRes = await db
        .select({
          total: sql<number>`COALESCE(SUM(${receivables.nominalCents}), 0)::bigint`,
        })
        .from(receivables)
        .where(
          and(
            eq(receivables.companyId, comp.id),
            inArray(receivables.status, [
              "APPROVED",
              "CEDED",
              "PAID_TO_DOCTOR",
            ])
          )
        );
      const currentExposure = Number(expRes[0]?.total ?? 0);
      if (currentExposure + sol.requestedAmountCents > comp.exposureLimitCents) {
        riskScore += 30;
        findings.push({
          alertType: "EXPOSURE_LIMIT",
          severity: "HIGH",
          description: `Exposição do pagador ${comp.tradeName} excederia o limite configurado (${(comp.exposureLimitCents / 100).toFixed(2)}).`,
        });
      }

      // Economic group exposure check
      if (comp.economicGroupId) {
        const grpRows = await db
          .select()
          .from(economicGroups)
          .where(eq(economicGroups.id, comp.economicGroupId))
          .limit(1);
        const grp = grpRows[0];
        if (grp) {
          const grpExp = await db.execute<{ total: string }>(sql`
            SELECT COALESCE(SUM(r.nominal_cents), 0)::bigint AS total
            FROM receivables r
            INNER JOIN companies c ON c.id = r.company_id
            WHERE c.economic_group_id = ${grp.id}
              AND r.status IN ('APPROVED', 'CEDED', 'PAID_TO_DOCTOR')
          `);
          const currentGrpTotal = Number(grpExp.rows[0]?.total ?? 0);
          if (currentGrpTotal + sol.requestedAmountCents > grp.exposureLimitCents) {
            riskScore += 25;
            findings.push({
              alertType: "CONCENTRATION_LIMIT",
              severity: "HIGH",
              description: `Limite de concentração do grupo econômico ${grp.name} seria ultrapassado.`,
            });
          }
        }
      }

      if (comp.riskRating === "D" || comp.riskRating === "E") {
        riskScore += 25;
        findings.push({
          alertType: "MANUAL_CHECK_REQUIRED",
          severity: "HIGH",
          description: `Pagador classificado com rating interno ${comp.riskRating}. Exige revisão manual aprofundada.`,
        });
      }
    }
  }

  // 2. Doctor exposure & manual KYC/CRM indicator
  if (doctor) {
    if (doctor.kycStatus !== "MANUAL_VERIFIED") {
      riskScore += 10;
      findings.push({
        alertType: "MANUAL_CHECK_REQUIRED",
        severity: "LOW",
        description:
          "Identidade (CPF/CRM) aguardando validação manual (sem bureau externo automático ativo).",
      });
    }

    const docExp = await db
      .select({
        total: sql<number>`COALESCE(SUM(${receivables.nominalCents}), 0)::bigint`,
      })
      .from(receivables)
      .where(
        and(
          eq(receivables.doctorId, doctor.id),
          inArray(receivables.status, ["APPROVED", "CEDED", "PAID_TO_DOCTOR"])
        )
      );
    const currentDocExp = Number(docExp[0]?.total ?? 0);
    if (currentDocExp + sol.requestedAmountCents > doctor.exposureLimitCents) {
      riskScore += 25;
      findings.push({
        alertType: "EXPOSURE_LIMIT",
        severity: "HIGH",
        description: `Operação excede o limite de exposição configurado para este médico.`,
      });
    }
  }

  // 3. Document presence & value divergence check
  const hasAnyValidOrPendingDoc = docList.some(
    (d) => d.validationStatus !== "INVALID"
  );
  const allPayerConfirmed =
    recList.length > 0 && recList.every((r) => r.payerConfirmed);

  if (!hasAnyValidOrPendingDoc && !allPayerConfirmed) {
    riskScore += 20;
    findings.push({
      alertType: "DOCUMENT_ANOMALY",
      severity: "MEDIUM",
      description:
        "Solicitação sem documentação comprobatória anexada e sem confirmação prévia do pagador.",
    });
  }

  const sumReceivables = recList.reduce((acc, r) => acc + r.nominalCents, 0);
  if (recList.length > 0 && sumReceivables !== sol.requestedAmountCents) {
    riskScore += 15;
    findings.push({
      alertType: "VALUE_DIVERGENCE",
      severity: "MEDIUM",
      description: `Divergência entre valor solicitado (${sol.requestedAmountCents}) e soma dos recebíveis cadastrados (${sumReceivables}).`,
    });
  }

  // 4. Fuzzy duplicate / prior cession check across other solicitations
  for (const r of recList) {
    const similar = await db
      .select()
      .from(receivables)
      .where(
        and(
          ne(receivables.id, r.id),
          eq(receivables.doctorId, r.doctorId),
          eq(receivables.dueDate, r.dueDate),
          eq(receivables.nominalCents, r.nominalCents),
          inArray(receivables.status, [
            "SUBMITTED",
            "UNDER_REVIEW",
            "PAYER_CONFIRMED",
            "APPROVED",
            "CEDED",
            "PAID_TO_DOCTOR",
            "SETTLED",
          ])
        )
      );
    if (similar.length > 0) {
      const priorCeded = similar.some((s) =>
        ["CEDED", "PAID_TO_DOCTOR", "SETTLED"].includes(s.status)
      );
      riskScore += 40;
      findings.push({
        alertType: priorCeded ? "PRIOR_CESSION" : "DUPLICATE_RECEIVABLE",
        severity: "CRITICAL",
        receivableId: r.id,
        description: priorCeded
          ? `Possível recebível já cedido anteriormente (mesmo médico, vencimento ${r.dueDate} e valor). Bloquear até auditoria.`
          : `Possível duplicidade detectada com outro recebível ativo de mesmo valor e vencimento (${r.dueDate}).`,
      });
    }
  }

  riskScore = Math.min(100, riskScore);
  let riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" = "LOW";
  if (riskScore >= 75) riskLevel = "CRITICAL";
  else if (riskScore >= 50) riskLevel = "HIGH";
  else if (riskScore >= 25) riskLevel = "MEDIUM";

  const requiresDualApproval =
    sol.requestedAmountCents >= DUAL_APPROVAL_THRESHOLD_CENTS ||
    riskLevel === "HIGH" ||
    riskLevel === "CRITICAL";

  // Clear previously OPEN automated alerts for this solicitation and re-insert current findings
  await db
    .delete(riskAlerts)
    .where(
      and(
        eq(riskAlerts.solicitationId, solicitationId),
        eq(riskAlerts.status, "OPEN")
      )
    );

  if (findings.length > 0) {
    await db.insert(riskAlerts).values(
      findings.map((f) => ({
        solicitationId,
        receivableId: f.receivableId ?? null,
        doctorId: sol.doctorId,
        alertType: f.alertType,
        severity: f.severity,
        description: f.description,
        status: "OPEN",
      }))
    );
  }

  await db
    .update(solicitations)
    .set({
      riskScore,
      riskLevel,
      requiresDualApproval,
      updatedAt: new Date(),
    })
    .where(eq(solicitations.id, solicitationId));

  return {
    riskScore,
    riskLevel,
    requiresDualApproval,
    alertsCreated: findings.length,
    alerts: findings.map(({ alertType, severity, description }) => ({
      alertType,
      severity,
      description,
    })),
  };
}
