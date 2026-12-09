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

    console.log("Migrations and financial integrity rules applied successfully.");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
