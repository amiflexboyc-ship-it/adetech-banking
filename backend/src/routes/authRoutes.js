import express from 'express';
import authController from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/me', protect, authController.getMe);
router.post('/logout', protect, authController.logout);

export default router;
