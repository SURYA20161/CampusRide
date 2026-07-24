const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { createRideValidation } = require('../utils/validators');
const {
  createRide,
  getActiveRides,
  getMyActiveRide,
  getRideById,
  joinRide,
  respondToRequest,
  updateRideStatus,
  cancelPassenger,
  getRideHistory,
  getPendingRequests,
} = require('../controllers/rideController');

router.use(protect);

router.get('/active', getActiveRides);
router.get('/my-active', getMyActiveRide);
router.get('/history', getRideHistory);
router.get('/pending-requests', getPendingRequests);
router.get('/:id', getRideById);
router.post('/', createRideValidation, createRide);
router.post('/:id/join', joinRide);
router.put('/:id/respond/:userId', respondToRequest);
router.put('/:id/status', updateRideStatus);
router.put('/:id/cancel-passenger/:userId', cancelPassenger);

module.exports = router;

