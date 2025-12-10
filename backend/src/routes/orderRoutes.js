import express from 'express';
import {
  createOrder,
  getUserOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus
} from '../controllers/orderController.js';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', authenticateToken, createOrder);
router.get('/my-orders', authenticateToken, getUserOrders);
router.get('/all', authenticateToken, requireRole('admin'), getAllOrders);
router.get('/:id', authenticateToken, getOrderById);
router.put('/:id/status', authenticateToken, requireRole('admin'), updateOrderStatus);

export default router;

