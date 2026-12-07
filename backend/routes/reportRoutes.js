import { Router } from 'express';
import {
  getMonthlyReport,
  upsertMonthlyPayroll,
} from '../controllers/reportController.js';

const router = Router();

router.get('/monthly', getMonthlyReport);
router.post('/payroll', upsertMonthlyPayroll);

export default router;
