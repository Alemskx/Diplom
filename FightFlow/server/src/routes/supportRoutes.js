const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();
const { createTicket, getMyTickets } = require('../controllers/supportController');

let authMiddleware = null;
for (const candidate of [
  '../middleware/authMiddleware',
  '../middleware/auth',
  '../middleware/authenticateToken',
]) {
  try {
    const mod = require(candidate);
    const fn =
      typeof mod === 'function'
        ? mod
        : mod?.authMiddleware || mod?.authenticateToken || mod?.auth;
    if (typeof fn === 'function') {
      authMiddleware = fn;
      break;
    }
  } catch (_) {
  }
}

if (!authMiddleware) {
  authMiddleware = (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: 'Требуется авторизация' });
    }
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET || 'secret');
      return next();
    } catch (_) {
      return res.status(401).json({ error: 'Недействительный токен' });
    }
  };
}

router.post('/', authMiddleware, createTicket);
router.get('/my', authMiddleware, getMyTickets);

module.exports = router;