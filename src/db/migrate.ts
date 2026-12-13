import "dotenv/config";
import { config as loadEnv } from "dotenv";
import path from "path";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

loadEnv({ path: path.resolve(process.cwd(), ".env.local") });

async function main() {
  const directUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!directUrl) {
    throw new Error("DATABASE_URL_UNPOOLED or DATABASE_URL is required for migrations.");
  }

  const pool = new Pool({
    connectionString: directUrl,
    max: 2,
    ssl: directUrl.includes("sslmode=require")
      ? { rejectUnauthorized: false }
      : undefined,
  });

  try {
    const db = drizzle(pool);
    console.log("Running Drizzle migrations against direct connection...");
    await migrate(db, { migrationsFolder: path.resolve(process.cwd(), "drizzle") });

    // Apply financial integrity constraints & immutability triggers
    console.log("Applying financial integrity constraints and ledger immutability triggers...");
    await pool.query(`
      -- Prevent direct UPDATE or DELETE on immutable double-entry ledger tables
      CREATE OR REPLACE FUNCTION prevent_ledger_mutation()
      RETURNS TRIGGER AS $$
      BEGIN
        RAISE EXCEPTION 'Movimentacoes financeiras historicas no razao sao imutaveis. Utilize um lancamento de estorno.';
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trg_ledger_transactions_immutable ON ledger_transactions;
      CREATE TRIGGER trg_ledger_transactions_immutable
        BEFORE UPDATE OR DELETE ON ledger_transactions
        FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();

      DROP TRIGGER IF EXISTS trg_ledger_entries_immutable ON ledger_entries;
      CREATE TRIGGER trg_ledger_entries_immutable
        BEFORE UPDATE OR DELETE ON ledger_entries
        FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();

      -- Prevent UPDATE or DELETE on audit_logs
      CREATE OR REPLACE FUNCTION prevent_audit_mutation()
      RETURNS TRIGGER AS $$
      BEGIN
        RAISE EXCEPTION 'Logs de auditoria sao imutaveis.';
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON audit_logs;
      CREATE TRIGGER trg_audit_logs_immutable
        BEFORE UPDATE OR DELETE ON audit_logs
        FOR EACH ROW EXECUTE FUNCTION prevent_audit_mutation();

      -- Positive monetary constraints
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_ledger_entries_positive') THEN
          ALTER TABLE ledger_entries ADD CONSTRAINT chk_ledger_entries_positive CHECK (amount_cents > 0);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_ledger_entries_dir') THEN
          ALTER TABLE ledger_entries ADD CONSTRAINT chk_ledger_entries_dir CHECK (direction IN ('DEBIT', 'CREDIT'));
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_receivables_positive') THEN
          ALTER TABLE receivables ADD CONSTRAINT chk_receivables_positive CHECK (nominal_cents > 0);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_offers_net_positive') THEN
          ALTER TABLE offers ADD CONSTRAINT chk_offers_net_positive CHECK (nominal_cents > 0 AND net_cents > 0 AND net_cents <= nominal_cents);
        END IF;
      END $$;
    `);

    await pool.query(`
CREATE TABLE IF NOT EXISTS commercial_validation_baseline (id integer PRIMARY KEY CHECK (id=1), started_at timestamptz NOT NULL DEFAULT now());
INSERT INTO commercial_validation_baseline(id) VALUES(1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS commercial_validation_review (doctor_id uuid PRIMARY KEY REFERENCES doctors(id), classification text NOT NULL CHECK (classification IN ('TEST','UNVERIFIED','EXTERNAL')), reviewed_at timestamptz NOT NULL DEFAULT now(), evidence text NOT NULL);
INSERT INTO commercial_validation_review(doctor_id,classification,evidence) SELECT d.id, CASE WHEN lower(coalesce(u.email,'')||' '||coalesce(u.full_name,'')) ~ '(teste|test|demo|example|exemplo|seed)' THEN 'TEST' ELSE 'UNVERIFIED' END, 'Registro anterior à validação comercial; não utilizar como prova de demanda externa' FROM doctors d JOIN users u ON u.id=d.user_id CROSS JOIN commercial_validation_baseline b WHERE d.created_at < b.started_at ON CONFLICT DO NOTHING;
CREATE OR REPLACE VIEW commercial_validation_summary AS
WITH b AS (SELECT started_at FROM commercial_validation_baseline WHERE id=1),
s AS (SELECT sol.*,d.created_at AS doctor_created_at,coalesce(r.classification,'UNVERIFIED') AS classification FROM solicitations sol JOIN doctors d ON d.id=sol.doctor_id LEFT JOIN commercial_validation_review r ON r.doctor_id=d.id CROSS JOIN b WHERE sol.created_at>=b.started_at AND d.created_at>=b.started_at AND coalesce(r.classification,'UNVERIFIED') <> 'TEST'),
e AS (SELECT a.* FROM attribution_events a CROSS JOIN b WHERE a.created_at>=b.started_at)
SELECT b.started_at,
(SELECT count(DISTINCT session_key) FROM e WHERE event_name='page_view') AS sessions,
(SELECT count(DISTINCT session_key) FROM e WHERE event_name='simulation_started') AS simulation_intents,
(SELECT count(DISTINCT session_key) FROM e WHERE event_name='anticipation_started') AS anticipation_intents,
(SELECT count(DISTINCT doctor_id) FROM s) AS candidate_doctors,
(SELECT count(DISTINCT doctor_id) FROM s WHERE submitted_at IS NOT NULL) AS submitted_doctors,
(SELECT coalesce(sum(requested_amount_cents),0) FROM s WHERE submitted_at IS NOT NULL) AS submitted_cents,
(SELECT count(DISTINCT doctor_id) FROM s WHERE classification='EXTERNAL') AS verified_external_doctors,
(SELECT count(DISTINCT s.id) FROM s WHERE s.classification='EXTERNAL' AND s.submitted_at IS NOT NULL AND s.services_already_performed AND EXISTS(SELECT 1 FROM receivables r WHERE r.solicitation_id=s.id AND r.payer_confirmed) AND NOT EXISTS(SELECT 1 FROM receivables r WHERE r.solicitation_id=s.id AND NOT r.payer_confirmed) AND EXISTS(SELECT 1 FROM documents d WHERE d.solicitation_id=s.id AND d.validation_status='VALID')) AS qualified_requests,
(SELECT coalesce(sum(s.requested_amount_cents),0) FROM s WHERE s.classification='EXTERNAL' AND s.submitted_at IS NOT NULL AND s.services_already_performed AND EXISTS(SELECT 1 FROM receivables r WHERE r.solicitation_id=s.id AND r.payer_confirmed) AND NOT EXISTS(SELECT 1 FROM receivables r WHERE r.solicitation_id=s.id AND NOT r.payer_confirmed) AND EXISTS(SELECT 1 FROM documents d WHERE d.solicitation_id=s.id AND d.validation_status='VALID')) AS qualified_cents,
(SELECT count(DISTINCT o.solicitation_id) FROM offers o JOIN s ON s.id=o.solicitation_id WHERE s.classification='EXTERNAL' AND o.accepted_at IS NOT NULL) AS accepted_offers,
(SELECT count(*) FROM commercial_validation_review WHERE classification='TEST') AS legacy_test_accounts,
(SELECT count(*) FROM commercial_validation_review WHERE classification='UNVERIFIED') AS unverified_review_accounts,
(SELECT count(DISTINCT s.id) FROM s JOIN audit_logs a ON a.entity_id=s.id::text AND a.entity_type='SOLICITATION' AND a.action='SOLICITATION_SUBMITTED' WHERE a.after_json->>'indicativePriceAccepted'='true') AS indicative_interest_requests,
(SELECT count(DISTINCT s.id) FROM s JOIN audit_logs a ON a.entity_id=s.id::text AND a.entity_type='SOLICITATION' AND a.action='SOLICITATION_SUBMITTED' WHERE s.classification='EXTERNAL' AND a.after_json->>'indicativePriceAccepted'='true') AS indicative_interest_external
FROM b;
    `);

    console.log("Migrations and financial integrity rules applied successfully.");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
