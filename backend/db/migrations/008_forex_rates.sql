CREATE TABLE IF NOT EXISTS forex_rates (
  id SERIAL PRIMARY KEY, company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  from_currency CHAR(3) NOT NULL, to_currency CHAR(3) NOT NULL,
  effective_date DATE NOT NULL, rate DECIMAL(20,8) NOT NULL CHECK(rate>0),
  active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(company_id,from_currency,to_currency,effective_date)
);
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS forex_rate_id INTEGER REFERENCES forex_rates(id);
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS forex_rate DECIMAL(20,8) NOT NULL DEFAULT 1;
ALTER TABLE special_journal_transactions ADD COLUMN IF NOT EXISTS forex_rate_id INTEGER REFERENCES forex_rates(id);
ALTER TABLE special_journal_transactions ADD COLUMN IF NOT EXISTS forex_rate DECIMAL(20,8) NOT NULL DEFAULT 1;
CREATE INDEX IF NOT EXISTS idx_forex_company_date ON forex_rates(company_id,effective_date DESC,active);
