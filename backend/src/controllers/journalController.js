import { query, getClient } from '../config/database.js';
import { validationResult } from 'express-validator';

const headerFields = `id, journal_date, posting_date, journal_reference, journal_header,
  journal_type, document_link, journal_currency, forex_rate_id, forex_rate, description, book_code, status,
  created_by, created_at AS creation_date, reviewed_by, reviewed_at AS review_date,
  approved_by, approved_at AS approve_date,
  (SELECT name FROM users WHERE id = journal_entries.created_by) AS preparer_username,
  (SELECT name FROM users WHERE id = journal_entries.reviewed_by) AS reviewer_username,
  (SELECT name FROM users WHERE id = journal_entries.approved_by) AS approver_username`;

const validateCurrency = async (executor, companyId, currency) => {
  const result = await executor.query(
    `SELECT company_code, local_currency, report_currency FROM companies
     WHERE id = $1 AND $2 IN (local_currency, report_currency)`, [companyId, currency]);
  return result.rows[0];
};
const resolveForex=async(executor,companyId,forexRateId,journalDate)=>{if(!forexRateId)return{id:null,rate:1};const r=await executor.query(`SELECT id,rate FROM forex_rates WHERE id=$1 AND company_id=$2 AND active=TRUE AND effective_date<=$3`,[forexRateId,companyId,journalDate]);return r.rows[0]||null};

const insertLines = async (client, journalId, companyId, entries) => {
  const lineItems = [];
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    const account = await client.query(
      'SELECT id FROM accounts WHERE id = $1 AND company_id = $2 AND active = TRUE',
      [entry.accountId, companyId]);
    if (account.rows.length === 0) {
      const error = new Error('An account is not available for the selected company');
      error.status = 422;
      throw error;
    }
    const maintained = {
      POST_CODE: entry.postCode, PROFIT_CENTER: entry.profitCenter,
      COST_CENTER: entry.costCenter, INVESTMENT_CENTER: entry.investmentCenter,
      REVENUE_CENTER: entry.revenueCenter, SEGMENT: entry.segment,
      CAMPAIGN: entry.campaign, EXPENSE_CATEGORIZATION: entry.expenseCategorization,
      PRODUCT_GROUP: entry.productGroup
    };
    for (const [category, code] of Object.entries(maintained)) {
      if (!code) continue;
      const valid = await client.query(
        `SELECT id FROM maintenance_values WHERE company_id=$1 AND category=$2 AND code=$3 AND active=TRUE`,
        [companyId, category, code]);
      if (!valid.rows.length) { const error = new Error(`${category.replaceAll('_', ' ')} code is not active for the selected company`); error.status = 422; throw error; }
    }
    const lineNumber = entry.lineNumber || index + 1;
    const localAmount = Number(entry.localAmount);
    const reportAmount = Number(entry.reportAmount);
    const debit = entry.postCode === 'DEBIT' ? localAmount : 0;
    const credit = entry.postCode === 'CREDIT' ? localAmount : 0;
    const result = await client.query(
      `INSERT INTO journal_line_items
       (journal_id, account_id, debit, credit, description, post_code, local_amount,
        report_amount, source_reference, line_number, start_date, end_date, budget_code,
        profit_center, cost_center, investment_center, revenue_center, segment, campaign,
        expense_categorization, product_group)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
       RETURNING id, account_id, post_code, local_amount, report_amount, source_reference,
                 line_number, start_date, end_date, budget_code, profit_center, cost_center,
                 investment_center, revenue_center, segment, campaign,
                 expense_categorization, product_group`,
      [journalId, entry.accountId, debit, credit, entry.description || null, entry.postCode,
       localAmount, reportAmount, entry.sourceReference || null, lineNumber,
       entry.startDate || null, entry.endDate || null, entry.budgetCode || null,
       entry.profitCenter || null, entry.costCenter || null, entry.investmentCenter || null,
       entry.revenueCenter || null, entry.segment || null, entry.campaign || null,
       entry.expenseCategorization || null, entry.productGroup || null]);
    lineItems.push(result.rows[0]);
  }
  return lineItems;
};

export const createJournal = async (req, res, next) => {
  const client = await getClient();
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });
    const { journalDate, journalHeader, journalType, documentLink,
      journalCurrency, forexRateId, entries, bookCode = 'ACT' } = req.body;
    const company = await validateCurrency(client, req.user.companyId, journalCurrency);
    if (!company) return res.status(422).json({ error: 'Journal currency must be the company local or report currency' });
    const validType = await client.query(`SELECT id FROM maintenance_values WHERE company_id=$1 AND category='JOURNAL_TYPE' AND code=$2 AND active=TRUE`, [req.user.companyId, journalType]);
    if (!validType.rows.length) return res.status(422).json({ error: 'Journal type is not active for the selected company' });
    const forex=await resolveForex(client,req.user.companyId,forexRateId,journalDate);if(!forex)return res.status(422).json({error:'Forex rate is not active or effective for the journal date'});

    await client.query('BEGIN');
    const inserted = await client.query(
      `INSERT INTO journal_entries
       (journal_date, journal_header, journal_type, document_link,
        journal_currency, forex_rate_id, forex_rate, description, created_by, company_id, book_code, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'draft') RETURNING id`,
      [journalDate, journalHeader, journalType, documentLink || null,
       journalCurrency, forex.id, forex.rate, journalHeader, req.user.userId, req.user.companyId, bookCode]);
    const journalId = inserted.rows[0].id;
    const journalReference = `${company.company_code}${journalDate.slice(0, 4)}${journalDate.slice(5, 7)}${String(journalId).padStart(8, '0')}`;
    const journalResult = await client.query(
      `UPDATE journal_entries SET journal_reference = $1 WHERE id = $2 RETURNING ${headerFields}`,
      [journalReference, journalId]);
    const journal = journalResult.rows[0];
    journal.lineItems = await insertLines(client, journalId, req.user.companyId, entries);
    await client.query('COMMIT');
    res.status(201).json({ message: 'Journal entry created', data: journal });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally { client.release(); }
};

export const getJournals = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    let sql = `SELECT ${headerFields} FROM journal_entries WHERE company_id = $1`;
    const params = [req.user.companyId];
    if (status) { params.push(status); sql += ` AND status = $${params.length}`; }
    params.push(limit, (page - 1) * limit);
    sql += ` ORDER BY posting_date DESC, id DESC LIMIT $${params.length - 1} OFFSET $${params.length}`;
    const result = await query(sql, params);
    res.json({ data: result.rows, pagination: { page: Number(page), limit: Number(limit) } });
  } catch (error) { next(error); }
};

export const getJournalById = async (req, res, next) => {
  try {
    const result = await query(`SELECT ${headerFields} FROM journal_entries WHERE id = $1 AND company_id = $2`, [req.params.id, req.user.companyId]);
    if (!result.rows.length) return res.status(404).json({ error: 'Journal entry not found' });
    const journal = result.rows[0];
    const lines = await query(
      `SELECT id, account_id, description, post_code, local_amount, report_amount,
              source_reference, line_number, start_date, end_date, budget_code,
              profit_center, cost_center, investment_center, revenue_center, segment,
              campaign, expense_categorization, product_group FROM journal_line_items
       WHERE journal_id = $1 ORDER BY line_number`, [req.params.id]);
    journal.lineItems = lines.rows;
    res.json({ data: journal });
  } catch (error) { next(error); }
};

export const updateJournal = async (req, res, next) => {
  const client = await getClient();
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });
    const { journalDate, journalHeader, journalType, documentLink,
      journalCurrency, forexRateId, entries, bookCode = 'ACT' } = req.body;
    const company = await validateCurrency(client, req.user.companyId, journalCurrency);
    if (!company) return res.status(422).json({ error: 'Journal currency must be the company local or report currency' });
    const validType = await client.query(`SELECT id FROM maintenance_values WHERE company_id=$1 AND category='JOURNAL_TYPE' AND code=$2 AND active=TRUE`, [req.user.companyId, journalType]);
    if (!validType.rows.length) return res.status(422).json({ error: 'Journal type is not active for the selected company' });
    const forex=await resolveForex(client,req.user.companyId,forexRateId,journalDate);if(!forex)return res.status(422).json({error:'Forex rate is not active or effective for the journal date'});
    await client.query('BEGIN');
    const check = await client.query('SELECT id, status FROM journal_entries WHERE id = $1 AND company_id = $2 FOR UPDATE', [req.params.id, req.user.companyId]);
    if (!check.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Journal entry not found' }); }
    if (check.rows[0].status !== 'draft') { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Can only edit draft journal entries' }); }
    await client.query(
      `UPDATE journal_entries SET journal_date=$1, journal_header=$2,
       journal_type=$3, document_link=$4, journal_currency=$5, forex_rate_id=$6,
       forex_rate=$7, description=$8, book_code=$9 WHERE id=$10`,
      [journalDate, journalHeader, journalType, documentLink || null,
       journalCurrency, forex.id, forex.rate, journalHeader, bookCode, req.params.id]);
    await client.query('DELETE FROM journal_line_items WHERE journal_id = $1', [req.params.id]);
    await insertLines(client, req.params.id, req.user.companyId, entries);
    await client.query('COMMIT');
    res.json({ message: 'Journal entry updated successfully' });
  } catch (error) { await client.query('ROLLBACK'); next(error); }
  finally { client.release(); }
};

export const deleteJournal = async (req, res, next) => {
  try {
    const check = await query('SELECT status FROM journal_entries WHERE id=$1 AND company_id=$2', [req.params.id, req.user.companyId]);
    if (!check.rows.length) return res.status(404).json({ error: 'Journal entry not found' });
    if (check.rows[0].status !== 'draft') return res.status(400).json({ error: 'Can only delete draft journal entries' });
    await query('DELETE FROM journal_entries WHERE id=$1 AND company_id=$2', [req.params.id, req.user.companyId]);
    res.json({ message: 'Journal entry deleted' });
  } catch (error) { next(error); }
};
