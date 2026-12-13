BEGIN;
CREATE TABLE IF NOT EXISTS commercial_prospects (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 company text NOT NULL,
 website text NOT NULL,
 source_url text NOT NULL,
 category text NOT NULL CHECK (category IN ('ESCALAS','CONTABILIDADE','COOPERATIVA','COMUNIDADE','PAGADOR','OUTRO')),
 region text NOT NULL,
 email text,
 phone text,
 doctors_estimate integer CHECK (doctors_estimate >= 0),
 payment_days integer CHECK (payment_days >= 0),
 evidence text,
 score integer NOT NULL DEFAULT 0,
 stage text NOT NULL DEFAULT 'NEW' CHECK(stage IN ('NEW','QUALIFIED','CONTACTED','REPLIED','PARTNER','LOST','OPT_OUT')),
 contact_permission text,
 notes text NOT NULL DEFAULT '',
 next_followup date,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (website)
);
CREATE INDEX IF NOT EXISTS commercial_prospects_queue_idx ON commercial_prospects(stage,next_followup,score);
COMMIT;
