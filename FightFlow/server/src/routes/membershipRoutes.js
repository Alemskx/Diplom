const express = require('express');
const router = express.Router();
const authModule = require('../middleware/authMiddleware');
const {
  getPlans,
  getMyMembership,
  purchaseMembership
} = require('../controllers/membershipController');

const authMiddleware =
  typeof authModule === 'function'
    ? authModule
    : authModule.authMiddleware || authModule.protect || authModule.verifyToken;

if (typeof authMiddleware !== 'function') {
  throw new Error('authMiddleware должен быть функцией');
}

router.get('/plans', authMiddleware, getPlans);
router.get('/my', authMiddleware, getMyMembership);
router.post('/purchase', authMiddleware, purchaseMembership);

module.exports = router;