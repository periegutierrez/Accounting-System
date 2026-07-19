import { query } from '../config/database.js';

export const getUserCompanies = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const result = await query(
      `SELECT c.id, c.company_code, c.company_name, uca.role
       FROM companies c
       JOIN user_company_access uca ON c.id = uca.company_id
       WHERE uca.user_id = $1 AND uca.active = TRUE AND c.active = TRUE
       ORDER BY c.company_name`,
      [userId]
    );

    res.json({ data: result.rows });
  } catch (error) {
    next(error);
  }
};

export const getCompanyBookCodes = async (req, res, next) => {
  try {
    const companyId = req.user.companyId;

    const result = await query(
      `SELECT id, company_id, book_code, book_name, description
       FROM book_codes
       WHERE company_id = $1 AND active = TRUE
       ORDER BY book_code`,
      [companyId]
    );

    res.json({ data: result.rows });
  } catch (error) {
    next(error);
  }
};

export const createBookCode = async (req, res, next) => {
  try {
    const { bookCode, bookName, description } = req.body;
    const companyId = req.user.companyId;

    // Check if book code already exists
    const existingResult = await query(
      'SELECT id FROM book_codes WHERE company_id = $1 AND book_code = $2',
      [companyId, bookCode]
    );

    if (existingResult.rows.length > 0) {
      return res.status(409).json({ error: 'Book code already exists for this company' });
    }

    const result = await query(
      `INSERT INTO book_codes (company_id, book_code, book_name, description)
       VALUES ($1, $2, $3, $4)
       RETURNING id, company_id, book_code, book_name, description`,
      [companyId, bookCode, bookName, description || null]
    );

    res.status(201).json({
      message: 'Book code created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
