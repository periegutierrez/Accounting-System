import express from 'express';
import { body } from 'express-validator';
import { authMiddleware } from '../middleware/auth.js';
import {
  getUserCompanies,
  getCompanyBookCodes,
  createBookCode
} from '../controllers/companyController.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/my-companies', getUserCompanies);

router.get('/book-codes', getCompanyBookCodes);

router.post('/book-codes',
  body('bookCode').notEmpty().isLength({ min: 1, max: 50 }),
  body('bookName').notEmpty().isLength({ min: 1, max: 255 }),
  body('description').optional().trim(),
  createBookCode
);

export default router;
