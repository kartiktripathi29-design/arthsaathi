-- Enable Row Level Security on every public table (fixes issue #62).
--
-- The Supabase Security Advisor reported RLS disabled on 15 public tables, with the `anon` and
-- `authenticated` roles holding full grants on them. The anon key ships in the browser bundle,
-- so anyone could read, change or wipe these tables through the Supabase Data API (PostgREST).
--
-- Cause: prisma/rls.sql was a standalone script, never a migration, so `prisma migrate deploy`
-- never applied it, and it didn't cover the newer tables. This migration replaces it.
--
-- App impact: none expected. The app reads and writes these tables only through Prisma, which
-- connects as the table owner (`postgres`), and the owner bypasses RLS. Nothing in `src/` queries
-- these tables through supabase-js. This only closes the public Data API door.
--
-- Idempotent: policies are dropped first if they exist, so a partial manual run can't break the
-- deploy.

-- 1. RLS on for every table.
ALTER TABLE "User"              ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Account"           ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Statement"         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Transaction"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TransactionTag"    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Classification"    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PersonTag"         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Entity"            ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ActivityEvent"     ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SalarySlip"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserProfile"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserData"          ENABLE ROW LEVEL SECURITY;
-- Server-only tables: RLS on with NO policies, so only the owner (Prisma) can touch them.
ALTER TABLE "EmailCapture"      ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AnalyticsEvent"    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AnalyticsCounter"  ENABLE ROW LEVEL SECURITY;

-- Prisma's own bookkeeping table: server-only. Prisma creates it before running migrations, so it
-- exists in every real deploy; the guard just keeps this safe on any other setup.
DO $$
BEGIN
  IF to_regclass('public."_prisma_migrations"') IS NOT NULL THEN
    ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON "_prisma_migrations" FROM anon, authenticated;
  END IF;
END $$;

-- 2. Defence in depth: signed-out visitors (anon) get no table access at all.
REVOKE ALL ON "User", "Account", "Statement", "Transaction", "TransactionTag", "Classification",
  "PersonTag", "Entity", "ActivityEvent", "SalarySlip", "UserProfile", "UserData",
  "EmailCapture", "AnalyticsEvent", "AnalyticsCounter" FROM anon;
-- Server-only tables: signed-in users get no direct access either.
REVOKE ALL ON "EmailCapture", "AnalyticsEvent", "AnalyticsCounter" FROM authenticated;
-- Nobody but the owner may TRUNCATE (TRUNCATE ignores RLS).
REVOKE TRUNCATE ON "User", "Account", "Statement", "Transaction", "TransactionTag",
  "Classification", "PersonTag", "Entity", "ActivityEvent", "SalarySlip", "UserProfile",
  "UserData" FROM authenticated;

-- 3. Owner-only policies for signed-in users (same rules as the old prisma/rls.sql).
DROP POLICY IF EXISTS user_select_own ON "User";
CREATE POLICY user_select_own ON "User" FOR SELECT TO authenticated
  USING (id = (select auth.uid())::text);
DROP POLICY IF EXISTS user_update_own ON "User";
CREATE POLICY user_update_own ON "User" FOR UPDATE TO authenticated
  USING (id = (select auth.uid())::text) WITH CHECK (id = (select auth.uid())::text);

DROP POLICY IF EXISTS account_owner ON "Account";
CREATE POLICY account_owner ON "Account" FOR ALL TO authenticated
  USING ("userId" = (select auth.uid())::text) WITH CHECK ("userId" = (select auth.uid())::text);

DROP POLICY IF EXISTS statement_owner ON "Statement";
CREATE POLICY statement_owner ON "Statement" FOR ALL TO authenticated
  USING ("userId" = (select auth.uid())::text) WITH CHECK ("userId" = (select auth.uid())::text);

DROP POLICY IF EXISTS transaction_owner ON "Transaction";
CREATE POLICY transaction_owner ON "Transaction" FOR ALL TO authenticated
  USING ("userId" = (select auth.uid())::text) WITH CHECK ("userId" = (select auth.uid())::text);

DROP POLICY IF EXISTS tag_owner ON "TransactionTag";
CREATE POLICY tag_owner ON "TransactionTag" FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM "Transaction" t
                 WHERE t.id = "TransactionTag"."transactionId"
                   AND t."userId" = (select auth.uid())::text))
  WITH CHECK (EXISTS (SELECT 1 FROM "Transaction" t
                      WHERE t.id = "TransactionTag"."transactionId"
                        AND t."userId" = (select auth.uid())::text));

DROP POLICY IF EXISTS classification_owner ON "Classification";
CREATE POLICY classification_owner ON "Classification" FOR ALL TO authenticated
  USING ("userId" = (select auth.uid())::text) WITH CHECK ("userId" = (select auth.uid())::text);

DROP POLICY IF EXISTS persontag_owner ON "PersonTag";
CREATE POLICY persontag_owner ON "PersonTag" FOR ALL TO authenticated
  USING ("userId" = (select auth.uid())::text) WITH CHECK ("userId" = (select auth.uid())::text);

-- Entity is shared reference data (merchants etc.): signed-in users may read, not write.
DROP POLICY IF EXISTS entity_read_all ON "Entity";
CREATE POLICY entity_read_all ON "Entity" FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS activity_owner ON "ActivityEvent";
CREATE POLICY activity_owner ON "ActivityEvent" FOR ALL TO authenticated
  USING ("userId" = (select auth.uid())::text) WITH CHECK ("userId" = (select auth.uid())::text);

DROP POLICY IF EXISTS salary_owner ON "SalarySlip";
CREATE POLICY salary_owner ON "SalarySlip" FOR ALL TO authenticated
  USING ("userId" = (select auth.uid())::text) WITH CHECK ("userId" = (select auth.uid())::text);

DROP POLICY IF EXISTS profile_owner ON "UserProfile";
CREATE POLICY profile_owner ON "UserProfile" FOR ALL TO authenticated
  USING ("userId" = (select auth.uid())::text) WITH CHECK ("userId" = (select auth.uid())::text);

-- UserData already has RLS + userdata_owner (migration 20260611120000); left as is.
