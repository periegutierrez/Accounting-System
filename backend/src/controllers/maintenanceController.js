import { query } from '../config/database.js';
import { validationResult } from 'express-validator';

export const categories = ['JOURNAL_TYPE','GL_ACCOUNT','POST_CODE','PROFIT_CENTER','COST_CENTER',
  'INVESTMENT_CENTER','REVENUE_CENTER','SEGMENT','CAMPAIGN','EXPENSE_CATEGORIZATION','PRODUCT_GROUP'];

export const listValues = async (req, res, next) => {
  try {
    if (req.params.category === 'GL_ACCOUNT') {
      const result = await query(
        `SELECT id, account_number AS code, account_name AS name, account_type AS type, active
         FROM accounts WHERE company_id=$1 ORDER BY account_number`, [req.user.companyId]);
      return res.json({ data: result.rows });
    }
    const result = await query(
      `SELECT id, category, code, name, active FROM maintenance_values
       WHERE company_id=$1 AND category=$2 ORDER BY code`, [req.user.companyId, req.params.category]);
    res.json({ data: result.rows });
  } catch (error) { next(error); }
};

export const createValue = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });
    const { code, name, type } = req.body;
    if (req.params.category === 'GL_ACCOUNT') {
      const result = await query(
        `INSERT INTO accounts(account_number,account_name,account_type,company_id)
         VALUES($1,$2,$3,$4) RETURNING id,account_number AS code,account_name AS name,account_type AS type,active`,
        [code, name, type, req.user.companyId]);
      return res.status(201).json({ data: result.rows[0] });
    }
    const result = await query(
      `INSERT INTO maintenance_values(company_id,category,code,name)
       VALUES($1,$2,$3,$4) RETURNING id,category,code,name,active`,
      [req.user.companyId, req.params.category, code, name]);
    res.status(201).json({ data: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'Code already exists for this company' });
    next(error);
  }
};

export const updateValue = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });
    const { code, name, type, active = true } = req.body;
    const result = req.params.category === 'GL_ACCOUNT'
      ? await query(`UPDATE accounts SET account_number=$1,account_name=$2,account_type=$3,active=$4
          WHERE id=$5 AND company_id=$6 RETURNING id,account_number AS code,account_name AS name,account_type AS type,active`,
          [code,name,type,active,req.params.id,req.user.companyId])
      : await query(`UPDATE maintenance_values SET code=$1,name=$2,active=$3,updated_at=NOW()
          WHERE id=$4 AND company_id=$5 AND category=$6 RETURNING id,category,code,name,active`,
          [code,name,active,req.params.id,req.user.companyId,req.params.category]);
    if (!result.rows.length) return res.status(404).json({ error: 'Maintenance value not found' });
    res.json({ data: result.rows[0] });
  } catch (error) { next(error); }
};
