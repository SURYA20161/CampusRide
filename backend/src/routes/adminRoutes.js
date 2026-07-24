const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const { getDashboardStats } = require('../controllers/adminController');

router.use(protect);
router.use(adminOnly);

router.get('/dashboard', getDashboardStats);

module.exports = router;

