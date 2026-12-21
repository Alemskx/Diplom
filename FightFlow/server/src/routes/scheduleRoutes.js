const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/authMiddleware');
const {
  getSchedules,
  getMySessions,
  bookSession,
  cancelBooking,
} = require('../controllers/scheduleController');

router.get('/', authMiddleware, getSchedules);
router.get('/my', authMiddleware, getMySessions);
router.post('/book', authMiddleware, bookSession);
router.delete('/bookings/:sessionId', authMiddleware, cancelBooking);

module.exports = router;