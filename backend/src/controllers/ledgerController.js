import { query } from '../config/database.js';

const requiredLedgerFilters = (req, res) => {
  const { year, period, bookCode, accountCode } = req.query;
  if (!year || !period || !bookCode || !accountCode) {
    res.status(422).json({ error: 'Year, period, book code, and GL account code are required' });
    return null;
  }
  return { year: Number(year), period: Number(period), bookCode, accountCode };
};

export const getLedger = async (req, res, next) => {
  try {
    const filters = requiredLedgerFilters(req, res);
    if (!filters) return;
    const { year, period, bookCode, accountCode } = filters;
    const { page = 1, limit = 20 } = req.query;
    const result = await query(
      `SELECT pl.id, pl.journal_id, pl.debit, pl.credit, je.journal_date,
              je.description, je.book_code, a.account_number, a.account_name,
              SUM(COALESCE(pl.debit, 0) - COALESCE(pl.credit, 0))
                OVER (ORDER BY je.journal_date, pl.id) AS balance
       FROM postings pl
       JOIN journal_entries je ON je.id = pl.journal_id
       JOIN accounts a ON a.id = pl.account_id
       WHERE pl.company_id = $1 AND je.company_id = $1
         AND a.company_id = $1 AND je.status IN ('approved', 'posted')
         AND EXTRACT(YEAR FROM je.journal_date) = $2
         AND EXTRACT(MONTH FROM je.journal_date) = $3
         AND je.book_code = $4 AND a.account_number = $5
       ORDER BY je.journal_date, pl.id LIMIT $6 OFFSET $7`,
      [req.user.companyId, year, period, bookCode, accountCode, limit, (page - 1) * limit]
    );
    res.json({ data: result.rows, filters, pagination: { page: Number(page), limit: Number(limit) } });
  } catch (error) { next(error); }
};

export const getTrialBalance = async (req, res, next) => {
  try {
    const { asOfDate, bookCode = 'ACT' } = req.query;
    const result = await query(
      `SELECT a.id, a.account_number, a.account_name, a.account_type,
              COALESCE(SUM(CASE WHEN je.id IS NOT NULL THEN pl.debit ELSE 0 END), 0) total_debit,
              COALESCE(SUM(CASE WHEN je.id IS NOT NULL THEN pl.credit ELSE 0 END), 0) total_credit
       FROM accounts a
       LEFT JOIN postings pl ON pl.account_id = a.id AND pl.company_id = $1 AND pl.book_code = $2
       LEFT JOIN journal_entries je ON je.id = pl.journal_id AND je.company_id = $1
         AND je.status IN ('approved', 'posted') AND ($3::date IS NULL OR je.journal_date <= $3)
       WHERE a.company_id = $1
       GROUP BY a.id ORDER BY a.account_number`,
      [req.user.companyId, bookCode, asOfDate || null]
    );
    const accounts = result.rows.map(r => ({ ...r, debit: Number(r.total_debit), credit: Number(r.total_credit), balance: Number(r.total_debit) - Number(r.total_credit) }));
    const totalDebits = accounts.reduce((n, a) => n + a.debit, 0);
    const totalCredits = accounts.reduce((n, a) => n + a.credit, 0);
    res.json({ asOfDate: asOfDate || new Date().toISOString().slice(0, 10), bookCode, accounts, totals: { totalDebits, totalCredits, difference: totalDebits - totalCredits, isBalanced: Math.abs(totalDebits - totalCredits) < .01 } });
  } catch (error) { next(error); }
};

export const getAccountLedgerSummary = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT a.id, a.account_number, a.account_name, a.account_type,
              COALESCE(SUM(pl.debit), 0) total_debit, COALESCE(SUM(pl.credit), 0) total_credit
       FROM accounts a LEFT JOIN postings pl ON pl.account_id = a.id AND pl.company_id = $1
       WHERE a.company_id = $1 GROUP BY a.id ORDER BY a.account_number`, [req.user.companyId]);
    res.json({ data: result.rows.map(r => ({ id: r.id, accountNumber: r.account_number, accountName: r.account_name, accountType: r.account_type, debit: Number(r.total_debit), credit: Number(r.total_credit), balance: Number(r.total_debit) - Number(r.total_credit) })) });
  } catch (error) { next(error); }
};
