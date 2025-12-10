import express from 'express';
import {
  getDashboardStats,
  getSalesReport,
  getPopularComponents,
  getOrdersByStatus,
  getCategoriesStats,
  getMonthlyRevenue
} from '../controllers/statsController.js';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/dashboard', authenticateToken, requireRole('admin'), getDashboardStats);
router.get('/sales', authenticateToken, requireRole('admin'), getSalesReport);
router.get('/popular-components', getPopularComponents);
router.get('/orders-status', authenticateToken, requireRole('admin'), getOrdersByStatus);
router.get('/categories', authenticateToken, requireRole('admin'), getCategoriesStats);
router.get('/monthly-revenue', authenticateToken, requireRole('admin'), getMonthlyRevenue);

export default router;

