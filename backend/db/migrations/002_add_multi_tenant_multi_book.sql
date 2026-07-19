-- Migration: Add Multi-Tenant (Company Code) and Multi-Book Support
-- This migration adds company-based multi-tenancy and multi-book accounting

-- 1. Create Companies table
CREATE TABLE IF NOT EXISTS companies (
  id SERIAL PRIMARY KEY,
  company_code VARCHAR(50) UNIQUE NOT NULL,
  company_name VARCHAR(255) NOT NULL,
  description TEXT,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Create User-Company Access table
CREATE TABLE IF NOT EXISTS user_company_access (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  company_id INTEGER NOT NULL,
  role VARCHAR(50) DEFAULT 'user', -- admin, accountant, user
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  UNIQUE(user_id, company_id)
);

-- 3. Create Book Codes table
CREATE TABLE IF NOT EXISTS book_codes (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL,
  book_code VARCHAR(50) NOT NULL,
  book_name VARCHAR(255) NOT NULL,
  description TEXT,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  UNIQUE(company_id, book_code)
);

-- 4. Add company_id to accounts
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS company_id INTEGER;
ALTER TABLE accounts ADD FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_accounts_company ON accounts(company_id);

-- 5. Add company_id to journal_entries
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS company_id INTEGER;
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS book_code VARCHAR(50);
ALTER TABLE journal_entries ADD FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_journal_entries_company ON journal_entries(company_id);
CREATE INDEX IF NOT EXISTS idx_journal_entries_book_code ON journal_entries(book_code);

-- 6. Add company_id to postings
ALTER TABLE postings ADD COLUMN IF NOT EXISTS company_id INTEGER;
ALTER TABLE postings ADD COLUMN IF NOT EXISTS book_code VARCHAR(50);
ALTER TABLE postings ADD FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_postings_company ON postings(company_id);

-- 7. Add company_id to special journals
ALTER TABLE sales_journal ADD COLUMN IF NOT EXISTS company_id INTEGER;
ALTER TABLE sales_journal ADD COLUMN IF NOT EXISTS book_code VARCHAR(50);
ALTER TABLE sales_journal ADD FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;

ALTER TABLE purchases_journal ADD COLUMN IF NOT EXISTS company_id INTEGER;
ALTER TABLE purchases_journal ADD COLUMN IF NOT EXISTS book_code VARCHAR(50);
ALTER TABLE purchases_journal ADD FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;

ALTER TABLE cash_journal ADD COLUMN IF NOT EXISTS company_id INTEGER;
ALTER TABLE cash_journal ADD COLUMN IF NOT EXISTS book_code VARCHAR(50);
ALTER TABLE cash_journal ADD FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;

ALTER TABLE bank_journal ADD COLUMN IF NOT EXISTS company_id INTEGER;
ALTER TABLE bank_journal ADD COLUMN IF NOT EXISTS book_code VARCHAR(50);
ALTER TABLE bank_journal ADD FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;

-- 8. Add company_id to budgets
ALTER TABLE budgets ADD COLUMN IF NOT EXISTS company_id INTEGER;
ALTER TABLE budgets ADD FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_budgets_company ON budgets(company_id);

-- 9. Add company_id to workflow_actions
ALTER TABLE workflow_actions ADD COLUMN IF NOT EXISTS company_id INTEGER;
ALTER TABLE workflow_actions ADD FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_workflow_actions_company ON workflow_actions(company_id);

-- 10. Create indexes for multi-tenant queries
CREATE INDEX IF NOT EXISTS idx_user_company_access_user ON user_company_access(user_id);
CREATE INDEX IF NOT EXISTS idx_user_company_access_company ON user_company_access(company_id);
CREATE INDEX IF NOT EXISTS idx_book_codes_company ON book_codes(company_id);

-- Sample data: Default company
INSERT INTO companies (company_code, company_name) VALUES
  ('DEFAULT', 'Default Company')
ON CONFLICT (company_code) DO NOTHING;

-- Sample book codes for default company
INSERT INTO book_codes (company_id, book_code, book_name) VALUES
  (1, 'ACT', 'Accounting Books'),
  (1, 'TAX', 'Tax Books'),
  (1, 'IFRS', 'IFRS Books')
ON CONFLICT (company_id, book_code) DO NOTHING;
