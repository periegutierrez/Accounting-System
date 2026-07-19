CREATE TABLE IF NOT EXISTS clients (
  id SERIAL PRIMARY KEY, company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  client_code VARCHAR(50) NOT NULL, client_name VARCHAR(255) NOT NULL,
  is_customer BOOLEAN NOT NULL DEFAULT FALSE, is_vendor BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(company_id,client_code), CHECK(is_customer OR is_vendor)
);
CREATE TABLE IF NOT EXISTS client_addresses (
  id SERIAL PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  address_type VARCHAR(50), address_line1 VARCHAR(255) NOT NULL, address_line2 VARCHAR(255),
  city VARCHAR(100), state_province VARCHAR(100), postal_code VARCHAR(30), country VARCHAR(100),
  valid_from DATE, valid_to DATE, CHECK(valid_from IS NULL OR valid_to IS NULL OR valid_to>=valid_from)
);
CREATE TABLE IF NOT EXISTS client_contacts (
  id SERIAL PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  contact_type VARCHAR(10) NOT NULL CHECK(contact_type IN('PHONE','EMAIL')),
  label VARCHAR(50), contact_value VARCHAR(255) NOT NULL, primary_contact BOOLEAN DEFAULT FALSE
);
CREATE TABLE IF NOT EXISTS client_documents (
  id SERIAL PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  document_type VARCHAR(50), document_name VARCHAR(255) NOT NULL, document_link VARCHAR(1000) NOT NULL,
  valid_from DATE, valid_to DATE, CHECK(valid_from IS NULL OR valid_to IS NULL OR valid_to>=valid_from)
);
CREATE INDEX IF NOT EXISTS idx_clients_company_roles ON clients(company_id,is_customer,is_vendor,active);
ALTER TABLE special_journal_transactions ADD COLUMN IF NOT EXISTS client_id INTEGER REFERENCES clients(id);
CREATE INDEX IF NOT EXISTS idx_special_journal_client ON special_journal_transactions(client_id);
