import { validationResult } from 'express-validator';
import { query } from '../config/database.js';
import { hashPassword, comparePassword, generateTokenPair } from '../services/authService.js';

export const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { email, password, name } = req.body;

    // Check if user already exists
    const existingUser = await query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user
    const result = await query(
      'INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role',
      [email, passwordHash, name, 'user']
    );

    const user = result.rows[0];
    const { accessToken, refreshToken } = generateTokenPair(user.id, user.email, user.role);

    res.status(201).json({
      message: 'User registered successfully',
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      accessToken,
      refreshToken
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { email, password, companyCode } = req.body;

    // Find user
    const result = await query(
      `SELECT u.id, u.email, u.name, u.role, u.password_hash,
              c.id AS company_id, c.company_code, c.company_name, c.local_currency, c.report_currency
       FROM users u
       JOIN user_companies uc ON uc.user_id = u.id
       JOIN companies c ON c.id = uc.company_id
       WHERE u.email = $1 AND u.active = TRUE
         AND UPPER(c.company_code) = UPPER($2) AND c.active = TRUE`,
      [email, companyCode]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials or company access' });
    }

    const user = result.rows[0];

    // Verify password
    const passwordMatch = await comparePassword(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const company = { id: user.company_id, company_code: user.company_code };
    const { accessToken, refreshToken } = generateTokenPair(user.id, user.email, user.role, company);

    res.json({
      message: 'Login successful',
      user: { id: user.id, email: user.email, name: user.name, role: user.role,
              companyId: user.company_id, companyCode: user.company_code, companyName: user.company_name,
              localCurrency: user.local_currency, reportCurrency: user.report_currency },
      accessToken,
      refreshToken
    });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    const user = await query(
      `SELECT u.id, u.email, u.name, u.role, c.id AS company_id, c.company_code
       FROM users u
       JOIN user_companies uc ON uc.user_id = u.id
       JOIN companies c ON c.id = uc.company_id
       WHERE u.id = (SELECT user_id FROM refresh_tokens WHERE token = $1 AND expires_at > NOW())
         AND c.company_code = $2 AND c.active = TRUE`,
      [refreshToken, req.body.companyCode]
    );

    if (user.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    const userData = user.rows[0];
    const { accessToken } = generateTokenPair(userData.id, userData.email, userData.role,
      { id: userData.company_id, company_code: userData.company_code });

    res.json({ accessToken });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      await query(
        'DELETE FROM refresh_tokens WHERE token = $1',
        [refreshToken]
      );
    }

    res.json({ message: 'Logout successful' });
  } catch (error) {
    next(error);
  }
};
