const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const {
  getProfile,
  updateProfile,
  updateProfilePhoto,
  getAllUsers,
  toggleBlockUser,
} = require('../controllers/userController');

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.put('/profile-photo', updateProfilePhoto);

// Admin routes
router.get('/admin/all', adminOnly, getAllUsers);
router.put('/admin/:id/block', adminOnly, toggleBlockUser);

module.exports = router;

