ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS reviewed_by INTEGER REFERENCES users(id);
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP;

-- Posting date is now the actual system posting date and is blank before final approval.
UPDATE journal_entries SET posting_date = NULL WHERE status IN ('draft', 'pending', 'pending_review', 'pending_approval');

ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS profit_center VARCHAR(50);
ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS cost_center VARCHAR(50);
ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS investment_center VARCHAR(50);
ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS revenue_center VARCHAR(50);
ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS segment VARCHAR(50);
ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS campaign VARCHAR(50);
ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS expense_categorization VARCHAR(50);
ALTER TABLE journal_line_items ADD COLUMN IF NOT EXISTS product_group VARCHAR(50);

CREATE TABLE IF NOT EXISTS maintenance_values (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  category VARCHAR(50) NOT NULL,
  code VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(company_id, category, code)
);

ALTER TABLE maintenance_values DROP CONSTRAINT IF EXISTS maintenance_values_category_check;
ALTER TABLE maintenance_values ADD CONSTRAINT maintenance_values_category_check CHECK (category IN (
  'JOURNAL_TYPE','POST_CODE','PROFIT_CENTER','COST_CENTER','INVESTMENT_CENTER',
  'REVENUE_CENTER','SEGMENT','CAMPAIGN','EXPENSE_CATEGORIZATION','PRODUCT_GROUP'
));

INSERT INTO maintenance_values (company_id, category, code, name)
SELECT c.id, seed.category, seed.code, seed.name FROM companies c CROSS JOIN (VALUES
  ('JOURNAL_TYPE','GENERAL','General Journal'),
  ('JOURNAL_TYPE','ADJUSTMENT','Adjusting Journal'),
  ('POST_CODE','DEBIT','Debit'),
  ('POST_CODE','CREDIT','Credit')
) AS seed(category, code, name)
ON CONFLICT (company_id, category, code) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_maintenance_company_category
  ON maintenance_values(company_id, category, active);
