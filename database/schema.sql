-- ============================================================
-- VISMAN — Visa Management CRM
-- Supabase PostgreSQL Schema
-- ============================================================

-- ── EXTENSIONS ──────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── ENUMS ───────────────────────────────────────────────────
CREATE TYPE user_role AS ENUM (
  'owner', 'counsellor', 'doc_officer', 'visa_officer', 'accounts', 'student'
);

CREATE TYPE applicant_status AS ENUM (
  'new', 'on-track', 'urgent', 'on-hold', 'closed'
);

CREATE TYPE stage_id AS ENUM (
  'lead_generation', 'counselling', 'documentation',
  'application', 'offer_letter', 'visa_filing', 'post_visa'
);

CREATE TYPE doc_status AS ENUM ('pending', 'uploaded', 'verified', 'rejected');

CREATE TYPE request_type AS ENUM (
  'document_upload', 'document_resubmission', 'fee_payment',
  'call', 'meeting', 'follow_up', 'additional_info',
  'biometric', 'form_signature', 'bank_details', 'receipt_confirm'
);

CREATE TYPE commission_type AS ENUM (
  'per_student', 'percentage', 'per_fees_collected', 'target_based', 'referral'
);

CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'overdue', 'partial');

-- ── PROFILES ────────────────────────────────────────────────
-- Extended user profile linked to Supabase Auth
CREATE TABLE profiles (
  id             UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name      TEXT NOT NULL,
  role           user_role NOT NULL DEFAULT 'student',
  email          TEXT NOT NULL,
  phone          TEXT,
  photo_url      TEXT,
  consultancy_id UUID,                        -- which consultancy they belong to
  date_format    TEXT DEFAULT 'DD MMM YYYY',
  time_format    TEXT DEFAULT '12h',
  theme          TEXT DEFAULT 'light',
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── CONSULTANCIES ────────────────────────────────────────────
CREATE TABLE consultancies (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name         TEXT NOT NULL,
  owner_id     UUID REFERENCES profiles(id),
  plan         TEXT DEFAULT 'starter',       -- starter / growth / pro
  logo_url     TEXT,
  address      TEXT,
  phone        TEXT,
  email        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles
  ADD CONSTRAINT fk_consultancy
  FOREIGN KEY (consultancy_id) REFERENCES consultancies(id);

-- ── COUNTRIES ────────────────────────────────────────────────
CREATE TABLE countries (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultancy_id  UUID NOT NULL REFERENCES consultancies(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  flag_emoji      TEXT NOT NULL,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(consultancy_id, name)
);

-- NOTE: Countries are NOT seeded here because they require a valid consultancy_id.
-- Default countries are inserted automatically when a consultancy is created,
-- via the POST /api/v1/auth/register/consultancy onboarding API route.

-- ── APPLICANTS ───────────────────────────────────────────────
CREATE TABLE applicants (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultancy_id    UUID NOT NULL REFERENCES consultancies(id) ON DELETE CASCADE,
  student_user_id   UUID REFERENCES profiles(id),     -- linked student login
  full_name         TEXT NOT NULL,
  email             TEXT,
  phone             TEXT,
  country_id        UUID REFERENCES countries(id),
  course            TEXT,
  university        TEXT,
  current_stage     stage_id NOT NULL DEFAULT 'lead_generation',
  status            applicant_status NOT NULL DEFAULT 'new',
  stage_assignee_id UUID REFERENCES profiles(id),     -- who picked up current stage
  lead_source       TEXT,                              -- referral / walk-in / online
  referral_agent    TEXT,
  stage_deadline    DATE,
  app_deadline      DATE,
  closed            BOOLEAN DEFAULT FALSE,
  closed_on         DATE,
  closed_by         UUID REFERENCES profiles(id),
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ── STAGE HISTORY ────────────────────────────────────────────
-- Records who handled each stage and when
CREATE TABLE stage_history (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  applicant_id   UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
  stage          stage_id NOT NULL,
  assignee_id    UUID REFERENCES profiles(id),
  started_at     TIMESTAMPTZ DEFAULT NOW(),
  completed_at   TIMESTAMPTZ,
  note           TEXT,                               -- back-stage note if sent back
  direction      TEXT DEFAULT 'forward'              -- 'forward' | 'backward'
);

-- ── NOTES ────────────────────────────────────────────────────
CREATE TABLE notes (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  applicant_id   UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
  author_id      UUID NOT NULL REFERENCES profiles(id),
  content        TEXT NOT NULL,
  is_system      BOOLEAN DEFAULT FALSE,              -- auto-generated (e.g. stage change)
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── DOCUMENT CHECKLIST TEMPLATES ─────────────────────────────
CREATE TABLE document_templates (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultancy_id  UUID NOT NULL REFERENCES consultancies(id) ON DELETE CASCADE,
  country_id      UUID REFERENCES countries(id),     -- NULL = applies to all countries
  name            TEXT NOT NULL,
  is_required     BOOLEAN DEFAULT TRUE,
  sort_order      INT DEFAULT 0
);

-- ── APPLICANT DOCUMENTS ──────────────────────────────────────
CREATE TABLE applicant_documents (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  applicant_id    UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
  template_id     UUID REFERENCES document_templates(id),
  name            TEXT NOT NULL,
  status          doc_status DEFAULT 'pending',
  file_url        TEXT,                              -- Supabase Storage URL
  file_name       TEXT,
  file_size       INT,
  uploaded_by     UUID REFERENCES profiles(id),
  uploaded_at     TIMESTAMPTZ,
  verified_by     UUID REFERENCES profiles(id),
  verified_at     TIMESTAMPTZ,
  rejection_note  TEXT,
  expires_on      DATE,                              -- passport expiry, bank statement validity etc.
  is_required     BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── REQUESTS ─────────────────────────────────────────────────
-- Role-person → Applicant requests
CREATE TABLE applicant_requests (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  applicant_id   UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
  sent_by        UUID NOT NULL REFERENCES profiles(id),
  request_type   request_type NOT NULL,
  message        TEXT,
  is_resolved    BOOLEAN DEFAULT FALSE,
  resolved_at    TIMESTAMPTZ,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── TASKS ────────────────────────────────────────────────────
-- Owner assigns tasks to team members
CREATE TABLE tasks (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultancy_id  UUID NOT NULL REFERENCES consultancies(id) ON DELETE CASCADE,
  assigned_to     UUID NOT NULL REFERENCES profiles(id),
  assigned_by     UUID NOT NULL REFERENCES profiles(id),
  applicant_id    UUID REFERENCES applicants(id),    -- optional: task linked to applicant
  title           TEXT NOT NULL,
  description     TEXT,
  due_date        DATE,
  is_done         BOOLEAN DEFAULT FALSE,
  done_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── FINANCE ──────────────────────────────────────────────────
CREATE TABLE fee_records (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  applicant_id    UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
  consultancy_id  UUID NOT NULL REFERENCES consultancies(id) ON DELETE CASCADE,
  fee_type        TEXT NOT NULL,                     -- tuition / processing / visa / other
  amount          NUMERIC(12,2) NOT NULL,
  currency        TEXT DEFAULT 'INR',
  status          payment_status DEFAULT 'pending',
  due_date        DATE,
  paid_on         DATE,
  payment_method  TEXT,                              -- UPI / bank / cash / card
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  receipt_url     TEXT,
  recorded_by     UUID REFERENCES profiles(id),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── COMMISSION ───────────────────────────────────────────────
CREATE TABLE commission_rules (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultancy_id  UUID NOT NULL REFERENCES consultancies(id) ON DELETE CASCADE,
  person_id       UUID REFERENCES profiles(id),      -- NULL = applies to all
  commission_type commission_type NOT NULL,
  value           NUMERIC(10,2) NOT NULL,            -- amount or percentage
  description     TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE commission_records (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  applicant_id    UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
  person_id       UUID NOT NULL REFERENCES profiles(id),
  rule_id         UUID REFERENCES commission_rules(id),
  amount          NUMERIC(12,2) NOT NULL,
  is_paid         BOOLEAN DEFAULT FALSE,
  paid_on         DATE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── NOTIFICATIONS ────────────────────────────────────────────
CREATE TABLE notifications (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id        UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  body           TEXT,
  type           TEXT,                               -- deadline / request / stage_change / task
  is_read        BOOLEAN DEFAULT FALSE,
  related_id     UUID,                               -- applicant_id / task_id etc.
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── INTERVIEW PREP ───────────────────────────────────────────
CREATE TABLE interview_prep (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  applicant_id   UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
  uploaded_by    UUID NOT NULL REFERENCES profiles(id),
  file_url       TEXT NOT NULL,
  file_name      TEXT NOT NULL,
  notes          TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── UPDATED_AT TRIGGER ───────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_applicants_updated_at
  BEFORE UPDATE ON applicants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── HANDLE NEW USER (Auth → Profile) ─────────────────────────
-- Called server-side via API route using service role key
-- (trigger approach avoided per project pattern)

-- ── ROW LEVEL SECURITY ───────────────────────────────────────
ALTER TABLE profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultancies      ENABLE ROW LEVEL SECURITY;
ALTER TABLE countries          ENABLE ROW LEVEL SECURITY;
ALTER TABLE applicants         ENABLE ROW LEVEL SECURITY;
ALTER TABLE stage_history      ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes              ENABLE ROW LEVEL SECURITY;
ALTER TABLE applicant_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE applicant_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks              ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_records        ENABLE ROW LEVEL SECURITY;
ALTER TABLE commission_rules   ENABLE ROW LEVEL SECURITY;
ALTER TABLE commission_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications      ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_prep     ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;

-- Helper function: get caller's consultancy_id
CREATE OR REPLACE FUNCTION my_consultancy_id()
RETURNS UUID AS $$
  SELECT consultancy_id FROM profiles WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper function: get caller's role
CREATE OR REPLACE FUNCTION my_role()
RETURNS TEXT AS $$
  SELECT role::TEXT FROM profiles WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- PROFILES: users see own profile; owner sees all in consultancy
CREATE POLICY "profiles_select" ON profiles FOR SELECT
  USING (id = auth.uid() OR consultancy_id = my_consultancy_id());

CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  USING (id = auth.uid());

-- CONSULTANCIES: members of the consultancy can view
CREATE POLICY "consultancies_select" ON consultancies FOR SELECT
  USING (id = my_consultancy_id());

CREATE POLICY "consultancies_update_owner" ON consultancies FOR UPDATE
  USING (id = my_consultancy_id() AND my_role() = 'owner');

-- COUNTRIES: all members can view; owner can manage
CREATE POLICY "countries_select" ON countries FOR SELECT
  USING (consultancy_id = my_consultancy_id());

CREATE POLICY "countries_insert_owner" ON countries FOR INSERT
  WITH CHECK (consultancy_id = my_consultancy_id() AND my_role() = 'owner');

CREATE POLICY "countries_update_owner" ON countries FOR UPDATE
  USING (consultancy_id = my_consultancy_id() AND my_role() = 'owner');

-- APPLICANTS: all consultancy members can view; students see only their own
CREATE POLICY "applicants_select_staff" ON applicants FOR SELECT
  USING (
    consultancy_id = my_consultancy_id()
    AND (
      my_role() IN ('owner','counsellor','doc_officer','visa_officer','accounts')
      OR student_user_id = auth.uid()
    )
  );

CREATE POLICY "applicants_insert" ON applicants FOR INSERT
  WITH CHECK (
    consultancy_id = my_consultancy_id()
    AND my_role() IN ('owner','counsellor')
  );

CREATE POLICY "applicants_update" ON applicants FOR UPDATE
  USING (
    consultancy_id = my_consultancy_id()
    AND my_role() IN ('owner','counsellor','doc_officer','visa_officer','accounts')
  );

-- STAGE HISTORY: consultancy members can view
CREATE POLICY "stage_history_select" ON stage_history FOR SELECT
  USING (
    applicant_id IN (
      SELECT id FROM applicants WHERE consultancy_id = my_consultancy_id()
    )
  );

CREATE POLICY "stage_history_insert" ON stage_history FOR INSERT
  WITH CHECK (
    applicant_id IN (
      SELECT id FROM applicants WHERE consultancy_id = my_consultancy_id()
    )
  );

-- NOTES: consultancy members + linked student can view/add
CREATE POLICY "notes_select" ON notes FOR SELECT
  USING (
    applicant_id IN (
      SELECT id FROM applicants
      WHERE consultancy_id = my_consultancy_id()
         OR student_user_id = auth.uid()
    )
  );

CREATE POLICY "notes_insert" ON notes FOR INSERT
  WITH CHECK (
    author_id = auth.uid()
    AND applicant_id IN (
      SELECT id FROM applicants WHERE consultancy_id = my_consultancy_id()
    )
  );

-- DOCUMENTS: staff + linked student
CREATE POLICY "docs_select" ON applicant_documents FOR SELECT
  USING (
    applicant_id IN (
      SELECT id FROM applicants
      WHERE consultancy_id = my_consultancy_id()
         OR student_user_id = auth.uid()
    )
  );

CREATE POLICY "docs_insert" ON applicant_documents FOR INSERT
  WITH CHECK (
    applicant_id IN (
      SELECT id FROM applicants WHERE consultancy_id = my_consultancy_id()
    )
    AND my_role() IN ('owner','doc_officer','student')
  );

CREATE POLICY "docs_update" ON applicant_documents FOR UPDATE
  USING (
    applicant_id IN (
      SELECT id FROM applicants WHERE consultancy_id = my_consultancy_id()
    )
    AND my_role() IN ('owner','doc_officer','student')
  );

-- REQUESTS: staff can send; student can view own
CREATE POLICY "requests_select" ON applicant_requests FOR SELECT
  USING (
    applicant_id IN (
      SELECT id FROM applicants
      WHERE consultancy_id = my_consultancy_id()
         OR student_user_id = auth.uid()
    )
  );

CREATE POLICY "requests_insert" ON applicant_requests FOR INSERT
  WITH CHECK (
    sent_by = auth.uid()
    AND applicant_id IN (
      SELECT id FROM applicants WHERE consultancy_id = my_consultancy_id()
    )
  );

-- TASKS: assigned person + owner
CREATE POLICY "tasks_select" ON tasks FOR SELECT
  USING (
    consultancy_id = my_consultancy_id()
    AND (assigned_to = auth.uid() OR my_role() = 'owner')
  );

CREATE POLICY "tasks_insert_owner" ON tasks FOR INSERT
  WITH CHECK (consultancy_id = my_consultancy_id() AND my_role() = 'owner');

CREATE POLICY "tasks_update" ON tasks FOR UPDATE
  USING (
    consultancy_id = my_consultancy_id()
    AND (assigned_to = auth.uid() OR my_role() = 'owner')
  );

CREATE POLICY "tasks_delete_owner" ON tasks FOR DELETE
  USING (consultancy_id = my_consultancy_id() AND my_role() = 'owner');

-- FINANCE: accounts + owner
CREATE POLICY "finance_select" ON fee_records FOR SELECT
  USING (
    consultancy_id = my_consultancy_id()
    AND (
      my_role() IN ('owner','accounts')
      OR applicant_id IN (
        SELECT id FROM applicants WHERE student_user_id = auth.uid()
      )
    )
  );

CREATE POLICY "finance_insert" ON fee_records FOR INSERT
  WITH CHECK (
    consultancy_id = my_consultancy_id()
    AND my_role() IN ('owner','accounts')
  );

CREATE POLICY "finance_update" ON fee_records FOR UPDATE
  USING (
    consultancy_id = my_consultancy_id()
    AND my_role() IN ('owner','accounts')
  );

-- NOTIFICATIONS: user sees own only
CREATE POLICY "notifs_select" ON notifications FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "notifs_update" ON notifications FOR UPDATE
  USING (user_id = auth.uid());

-- DOCUMENT TEMPLATES: all staff view; owner manages
CREATE POLICY "doc_templates_select" ON document_templates FOR SELECT
  USING (consultancy_id = my_consultancy_id());

CREATE POLICY "doc_templates_insert" ON document_templates FOR INSERT
  WITH CHECK (consultancy_id = my_consultancy_id() AND my_role() = 'owner');

-- INTERVIEW PREP: staff view; student sees own
CREATE POLICY "interview_prep_select" ON interview_prep FOR SELECT
  USING (
    applicant_id IN (
      SELECT id FROM applicants
      WHERE consultancy_id = my_consultancy_id()
         OR student_user_id = auth.uid()
    )
  );

CREATE POLICY "interview_prep_insert" ON interview_prep FOR INSERT
  WITH CHECK (
    my_role() IN ('owner','counsellor','visa_officer')
    AND applicant_id IN (
      SELECT id FROM applicants WHERE consultancy_id = my_consultancy_id()
    )
  );

-- ── INDEXES ──────────────────────────────────────────────────
CREATE INDEX idx_applicants_consultancy    ON applicants(consultancy_id);
CREATE INDEX idx_applicants_stage          ON applicants(current_stage);
CREATE INDEX idx_applicants_assignee       ON applicants(stage_assignee_id);
CREATE INDEX idx_applicants_closed         ON applicants(closed);
CREATE INDEX idx_notes_applicant           ON notes(applicant_id);
CREATE INDEX idx_docs_applicant            ON applicant_documents(applicant_id);
CREATE INDEX idx_tasks_assigned_to         ON tasks(assigned_to);
CREATE INDEX idx_tasks_consultancy         ON tasks(consultancy_id);
CREATE INDEX idx_stage_history_applicant   ON stage_history(applicant_id);
CREATE INDEX idx_notifications_user        ON notifications(user_id, is_read);
CREATE INDEX idx_fee_records_applicant     ON fee_records(applicant_id);
CREATE INDEX idx_fee_records_consultancy   ON fee_records(consultancy_id);
