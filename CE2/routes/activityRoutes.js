import express from 'express';
import { getActivity, addActivity, clearActivity } from '../controllers/activityController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getActivity)
  .post(addActivity)
  .delete(clearActivity);

export default router;
