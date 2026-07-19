import express from 'express';
import { body } from 'express-validator';
import { authMiddleware } from '../middleware/auth.js';
import {
  createJournal,
  getJournals,
  getJournalById,
  updateJournal,
  deleteJournal
} from '../controllers/journalController.js';

const router = express.Router();

router.use(authMiddleware);

router.post('/',
  body('journalDate').isISO8601(),
  body('journalHeader').trim().notEmpty().isLength({ max: 500 }),
  body('journalType').trim().notEmpty().isLength({ max: 50 }),
  body('documentLink').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 1000 }),
  body('journalCurrency').trim().isLength({ min: 3, max: 3 }),
  body('forexRateId').optional({nullable:true}).isInt({min:1}),
  body('bookCode').optional().isIn(['ACT', 'IFRS', 'TAX', 'OTHERS']),
  body('entries').isArray({ min: 1 }),
  body('entries.*.accountId').isInt({ min: 1 }),
  body('entries.*.postCode').isIn(['DEBIT', 'CREDIT']),
  body('entries.*.localAmount').isFloat({ min: 0 }),
  body('entries.*.reportAmount').isFloat({ min: 0 }),
  body('entries.*.sourceReference').optional({ nullable: true, checkFalsy: true }).isLength({ max: 50 }),
  body('entries.*.lineNumber').optional().isInt({ min: 1 }),
  body('entries.*.startDate').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('entries.*.endDate').optional({ nullable: true, checkFalsy: true }).isISO8601()
    .custom((endDate, { req, pathValues }) => {
      const line = req.body.entries[pathValues[0]];
      return !line.startDate || !endDate || endDate >= line.startDate;
    }).withMessage('End date must be on or after start date'),
  body('entries.*.budgetCode').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.profitCenter').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.costCenter').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.investmentCenter').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.revenueCenter').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.segment').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.campaign').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.expenseCategorization').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.productGroup').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  createJournal
);

router.get('/', getJournals);

router.get('/:id', getJournalById);

router.put('/:id',
  body('journalDate').isISO8601(),
  body('journalHeader').trim().notEmpty().isLength({ max: 500 }),
  body('journalType').trim().notEmpty().isLength({ max: 50 }),
  body('documentLink').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 1000 }),
  body('journalCurrency').trim().isLength({ min: 3, max: 3 }),
  body('forexRateId').optional({nullable:true}).isInt({min:1}),
  body('bookCode').optional().isIn(['ACT', 'IFRS', 'TAX', 'OTHERS']),
  body('entries').isArray({ min: 1 }),
  body('entries.*.accountId').isInt({ min: 1 }),
  body('entries.*.postCode').isIn(['DEBIT', 'CREDIT']),
  body('entries.*.localAmount').isFloat({ min: 0 }),
  body('entries.*.reportAmount').isFloat({ min: 0 }),
  body('entries.*.sourceReference').optional({ nullable: true, checkFalsy: true }).isLength({ max: 50 }),
  body('entries.*.startDate').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('entries.*.endDate').optional({ nullable: true, checkFalsy: true }).isISO8601()
    .custom((endDate, { req, pathValues }) => {
      const line = req.body.entries[pathValues[0]];
      return !line.startDate || !endDate || endDate >= line.startDate;
    }).withMessage('End date must be on or after start date'),
  body('entries.*.budgetCode').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.profitCenter').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.costCenter').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.investmentCenter').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.revenueCenter').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.segment').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.campaign').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.expenseCategorization').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('entries.*.productGroup').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  updateJournal
);

router.delete('/:id', deleteJournal);

export default router;
