-- Add tenant/company isolation and accounting book support.
CREATE TABLE IF NOT EXISTS companies (
  id SERIAL PRIMARY KEY,
  company_code VARCHAR(50) UNIQUE NOT NULL,
  company_name VARCHAR(255) NOT NULL,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_companies (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, company_id)
);

ALTER TABLE accounts ADD COLUMN IF NOT EXISTS company_id INTEGER REFERENCES companies(id);
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS company_id INTEGER REFERENCES companies(id);
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS book_code VARCHAR(20) NOT NULL DEFAULT 'ACT';
ALTER TABLE postings ADD COLUMN IF NOT EXISTS company_id INTEGER REFERENCES companies(id);
ALTER TABLE postings ADD COLUMN IF NOT EXISTS book_code VARCHAR(20) NOT NULL DEFAULT 'ACT';
ALTER TABLE sales_journal ADD COLUMN IF NOT EXISTS company_id INTEGER REFERENCES companies(id);
ALTER TABLE purchases_journal ADD COLUMN IF NOT EXISTS company_id INTEGER REFERENCES companies(id);
ALTER TABLE cash_journal ADD COLUMN IF NOT EXISTS company_id INTEGER REFERENCES companies(id);
ALTER TABLE bank_journal ADD COLUMN IF NOT EXISTS company_id INTEGER REFERENCES companies(id);
ALTER TABLE budgets ADD COLUMN IF NOT EXISTS company_id INTEGER REFERENCES companies(id);

INSERT INTO companies (company_code, company_name) VALUES ('DEMO', 'Demo Company')
ON CONFLICT (company_code) DO NOTHING;
INSERT INTO user_companies (user_id, company_id)
SELECT u.id, c.id FROM users u CROSS JOIN companies c WHERE c.company_code = 'DEMO'
ON CONFLICT DO NOTHING;
UPDATE accounts SET company_id = c.id FROM companies c WHERE company_id IS NULL AND c.company_code = 'DEMO';
UPDATE journal_entries SET company_id = c.id FROM companies c WHERE company_id IS NULL AND c.company_code = 'DEMO';
UPDATE postings p SET company_id = je.company_id, book_code = je.book_code FROM journal_entries je WHERE p.journal_id = je.id AND p.company_id IS NULL;
UPDATE budgets SET company_id = c.id FROM companies c WHERE company_id IS NULL AND c.company_code = 'DEMO';
UPDATE sales_journal SET company_id = c.id FROM companies c WHERE company_id IS NULL AND c.company_code = 'DEMO';
UPDATE purchases_journal SET company_id = c.id FROM companies c WHERE company_id IS NULL AND c.company_code = 'DEMO';
UPDATE cash_journal SET company_id = c.id FROM companies c WHERE company_id IS NULL AND c.company_code = 'DEMO';
UPDATE bank_journal SET company_id = c.id FROM companies c WHERE company_id IS NULL AND c.company_code = 'DEMO';

ALTER TABLE journal_entries DROP CONSTRAINT IF EXISTS journal_entries_book_code_check;
ALTER TABLE journal_entries ADD CONSTRAINT journal_entries_book_code_check
  CHECK (book_code IN ('ACT', 'IFRS', 'TAX', 'OTHERS'));
ALTER TABLE postings DROP CONSTRAINT IF EXISTS postings_book_code_check;
ALTER TABLE postings ADD CONSTRAINT postings_book_code_check
  CHECK (book_code IN ('ACT', 'IFRS', 'TAX', 'OTHERS'));

ALTER TABLE accounts DROP CONSTRAINT IF EXISTS accounts_account_number_key;
CREATE UNIQUE INDEX IF NOT EXISTS uq_accounts_company_number ON accounts(company_id, account_number);
CREATE INDEX IF NOT EXISTS idx_user_companies_user ON user_companies(user_id);
CREATE INDEX IF NOT EXISTS idx_journals_company_book_date ON journal_entries(company_id, book_code, journal_date);
CREATE INDEX IF NOT EXISTS idx_postings_company_book_account ON postings(company_id, book_code, account_id);
CREATE INDEX IF NOT EXISTS idx_budgets_company_year ON budgets(company_id, budget_year);
