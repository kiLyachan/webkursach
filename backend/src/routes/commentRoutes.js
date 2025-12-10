import express from 'express';
import {
  createComment,
  getComponentComments,
  getBuildComments,
  getComponentRating,
  getBuildRating,
  updateComment,
  deleteComment
} from '../controllers/commentController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', authenticateToken, createComment);
router.get('/component/:componentId', getComponentComments);
router.get('/component/:componentId/rating', getComponentRating);
router.get('/build/:buildId', getBuildComments);
router.get('/build/:buildId/rating', getBuildRating);
router.put('/:id', authenticateToken, updateComment);
router.delete('/:id', authenticateToken, deleteComment);

export default router;
