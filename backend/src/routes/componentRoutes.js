import express from 'express';
import {
  getAllComponents,
  getComponentById,
  createComponent,
  updateComponent,
  deleteComponent,
  getOptimalComponents
} from '../controllers/componentController.js';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getAllComponents);
router.get('/optimal', getOptimalComponents);
router.get('/:id', getComponentById);
router.post('/', authenticateToken, requireRole('admin'), createComponent);
router.put('/:id', authenticateToken, requireRole('admin'), updateComponent);
router.delete('/:id', authenticateToken, requireRole('admin'), deleteComponent);

export default router;

