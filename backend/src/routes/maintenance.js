import express from 'express';
import { body, param } from 'express-validator';
import { authMiddleware } from '../middleware/auth.js';
import { categories, listValues, createValue, updateValue } from '../controllers/maintenanceController.js';
const router = express.Router();
router.use(authMiddleware);
router.use('/:category', param('category').isIn(categories));
router.get('/:category', listValues);
router.post('/:category', body('code').trim().notEmpty().isLength({max:50}), body('name').trim().notEmpty().isLength({max:255}),
  body('type').if((value,{req})=>req.params.category==='GL_ACCOUNT').isIn(['Asset','Liability','Equity','Revenue','Expense']), createValue);
router.put('/:category/:id', body('code').trim().notEmpty().isLength({max:50}), body('name').trim().notEmpty().isLength({max:255}),
  body('type').if((value,{req})=>req.params.category==='GL_ACCOUNT').isIn(['Asset','Liability','Equity','Revenue','Expense']), body('active').isBoolean(), updateValue);
export default router;
