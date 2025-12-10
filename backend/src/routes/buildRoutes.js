import express from 'express';
import {
  createBuild,
  getBuildById,
  getUserBuilds,
  updateBuild,
  deleteBuild,
  addComponentToBuild,
  removeComponentFromBuild,
  calculateOptimalBuild,
  getFeaturedBuilds
} from '../controllers/buildController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/featured', getFeaturedBuilds);
router.post('/calculate-optimal', calculateOptimalBuild);

router.post('/', authenticateToken, createBuild);
router.get('/my-builds', authenticateToken, getUserBuilds);
router.get('/:id', authenticateToken, getBuildById);
router.put('/:id', authenticateToken, updateBuild);
router.delete('/:id', authenticateToken, deleteBuild);
router.post('/:id/components', authenticateToken, addComponentToBuild);
router.delete('/:id/components/:componentId', authenticateToken, removeComponentFromBuild);

export default router;

