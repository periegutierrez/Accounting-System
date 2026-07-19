import express from 'express';
import { body } from 'express-validator';
import { authMiddleware } from '../middleware/auth.js';
import { createTransaction,deleteTransaction,listTransactions } from '../controllers/specialJournalController.js';
const router=express.Router();router.use(authMiddleware);
router.get('/',listTransactions);
router.post('/',body('partyType').isIn(['CUSTOMER','VENDOR']),
  body('transactionType').custom((value,{req})=>req.body.partyType==='CUSTOMER'
    ? ['SALES_CREDIT','CASH_SALES','COLLECTIONS','ADJUSTMENTS'].includes(value)
    : ['PURCHASE_ACCOUNT','CASH_PURCHASE','DISBURSEMENTS','ADJUSTMENTS'].includes(value)),
  body('transactionDate').isISO8601(),body('clientId').isInt({min:1}),body('referenceNumber').trim().notEmpty().isLength({max:100}),
  body('currency').isLength({min:3,max:3}),body('forexRateId').optional({nullable:true}).isInt({min:1}),body('amount').isFloat({min:0}),createTransaction);

router.delete('/:id',deleteTransaction);export default router;
