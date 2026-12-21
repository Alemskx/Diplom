const express = require('express');
const router = express.Router();
const trainerController = require('../controllers/trainerController');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

router.get(
  '/sessions',
  authMiddleware,
  requireRole('trainer', 'admin'),
  trainerController.getTrainerSessions
);

router.patch(
  '/sessions/:sessionId/grade',
  authMiddleware,
  requireRole('trainer', 'admin'),
  trainerController.gradeSession
);

module.exports = router;