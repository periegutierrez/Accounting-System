CREATE TABLE IF NOT EXISTS special_journal_transactions (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id),
  party_type VARCHAR(10) NOT NULL CHECK (party_type IN ('CUSTOMER','VENDOR')),
  transaction_type VARCHAR(30) NOT NULL,
  transaction_date DATE NOT NULL,
  party_code VARCHAR(50) NOT NULL,
  party_name VARCHAR(255) NOT NULL,
  reference_number VARCHAR(100) NOT NULL,
  currency CHAR(3) NOT NULL,
  amount DECIMAL(15,2) NOT NULL CHECK (amount >= 0),
  description TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'recorded',
  created_by INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(company_id, party_type, reference_number),
  CHECK (
    (party_type='CUSTOMER' AND transaction_type IN ('SALES_CREDIT','CASH_SALES','COLLECTIONS','ADJUSTMENTS')) OR
    (party_type='VENDOR' AND transaction_type IN ('PURCHASE_ACCOUNT','CASH_PURCHASE','DISBURSEMENTS','ADJUSTMENTS'))
  )
);
CREATE INDEX IF NOT EXISTS idx_special_journal_company_party_date
  ON special_journal_transactions(company_id, party_type, transaction_date);
CREATE INDEX IF NOT EXISTS idx_special_journal_party_code
  ON special_journal_transactions(company_id, party_type, party_code);
