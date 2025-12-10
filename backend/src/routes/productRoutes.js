import express from 'express';
import {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
} from '../controllers/productController.js';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getAllProducts);
router.get('/:id', getProductById);
router.post('/', authenticateToken, requireRole('admin'), createProduct);
router.put('/:id', authenticateToken, requireRole('admin'), updateProduct);
router.delete('/:id', authenticateToken, requireRole('admin'), deleteProduct);

export default router;

