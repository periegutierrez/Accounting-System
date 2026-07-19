ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS journal_type VARCHAR(50);
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS document_link VARCHAR(1000);

UPDATE journal_entries SET journal_type = COALESCE(journal_type, 'GENERAL');

ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS budget_code VARCHAR(50);

ALTER TABLE journal_line_items DROP CONSTRAINT IF EXISTS journal_line_items_date_range_check;
ALTER TABLE journal_line_items ADD CONSTRAINT journal_line_items_date_range_check
  CHECK (start_date IS NULL OR end_date IS NULL OR end_date >= start_date);

CREATE INDEX IF NOT EXISTS idx_journal_entries_company_type
  ON journal_entries(company_id, journal_type);
CREATE INDEX IF NOT EXISTS idx_journal_lines_budget_code
  ON journal_line_items(budget_code);
