const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();
const { getSummary, getTickets, updateTicketStatus } = require('../controllers/adminController');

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
    // пробуем следующий путь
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

function requireAdmin(req, res, next) {
  const role = String(req.user?.role || '').toLowerCase();
  if (role !== 'admin') {
    return res.status(403).json({ error: 'Доступ разрешён только администратору' });
  }
  return next();
}

router.get('/summary', authMiddleware, requireAdmin, getSummary);
router.get('/tickets', authMiddleware, requireAdmin, getTickets);
router.patch('/tickets/:ticketId/status', authMiddleware, requireAdmin, updateTicketStatus);

module.exports = router;