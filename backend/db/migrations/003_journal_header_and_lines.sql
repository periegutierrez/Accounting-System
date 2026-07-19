ALTER TABLE companies ADD COLUMN IF NOT EXISTS local_currency CHAR(3) NOT NULL DEFAULT 'PHP';
ALTER TABLE companies ADD COLUMN IF NOT EXISTS report_currency CHAR(3) NOT NULL DEFAULT 'USD';

ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS posting_date DATE;
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS journal_reference VARCHAR(100);
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS journal_header VARCHAR(500);
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS journal_currency CHAR(3);

UPDATE journal_entries je
SET posting_date = COALESCE(posting_date, journal_date),
    journal_header = COALESCE(journal_header, description),
    journal_currency = COALESCE(journal_currency, c.local_currency),
    journal_reference = COALESCE(journal_reference,
      c.company_code || TO_CHAR(COALESCE(je.posting_date, je.journal_date), 'YYYYMM') || LPAD(je.id::text, 8, '0'))
FROM companies c WHERE c.id = je.company_id;

ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS post_code VARCHAR(10);
ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS local_amount DECIMAL(15,2);
ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS report_amount DECIMAL(15,2);
ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS source_reference VARCHAR(50);
ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS line_number INTEGER;

UPDATE journal_line_items SET
  post_code = COALESCE(post_code, CASE WHEN COALESCE(debit, 0) <> 0 THEN 'DEBIT' ELSE 'CREDIT' END),
  local_amount = COALESCE(local_amount, ABS(COALESCE(NULLIF(debit, 0), credit, 0))),
  report_amount = COALESCE(report_amount, ABS(COALESCE(NULLIF(debit, 0), credit, 0))),
  line_number = COALESCE(line_number, id);

ALTER TABLE journal_line_items DROP CONSTRAINT IF EXISTS journal_line_items_post_code_check;
ALTER TABLE journal_line_items ADD CONSTRAINT journal_line_items_post_code_check CHECK (post_code IN ('DEBIT', 'CREDIT'));
CREATE UNIQUE INDEX IF NOT EXISTS uq_journal_company_reference ON journal_entries(company_id, journal_reference);
CREATE UNIQUE INDEX IF NOT EXISTS uq_journal_line_number ON journal_line_items(journal_id, line_number);
