import express from 'express';
import {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
} from '../controllers/categoryController.js';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getAllCategories);
router.get('/:id', getCategoryById);
router.post('/', authenticateToken, requireRole('admin'), createCategory);
router.put('/:id', authenticateToken, requireRole('admin'), updateCategory);
router.delete('/:id', authenticateToken, requireRole('admin'), deleteCategory);

export default router;

