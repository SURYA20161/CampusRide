const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const {
  createComplaint,
  getAllComplaints,
  updateComplaintStatus,
} = require('../controllers/complaintController');

router.use(protect);

router.post('/', createComplaint);
router.get('/', adminOnly, getAllComplaints);
router.put('/:id', adminOnly, updateComplaintStatus);

module.exports = router;

