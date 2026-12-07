import { Router } from 'express';
import { uploadDesignPhoto } from '../config/upload.js';
import {
  createOrder,
  getOrders,
  updateOrder,
  updateOrderStatus,
} from '../controllers/orderController.js';

const router = Router();

router.get('/', getOrders);
router.post('/', uploadDesignPhoto.single('design_photo'), createOrder);
router.put('/:id', uploadDesignPhoto.single('design_photo'), updateOrder);
router.patch('/:id/status', updateOrderStatus);

export default router;
