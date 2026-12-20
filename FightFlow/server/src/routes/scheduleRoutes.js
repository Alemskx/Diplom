const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/authMiddleware');
const {
  getSchedules,
  getMySessions,
  bookSession,
} = require('../controllers/scheduleController');

router.get('/', authMiddleware, getSchedules);
router.get('/my', authMiddleware, getMySessions);
router.post('/book', authMiddleware, bookSession);

module.exports = router;