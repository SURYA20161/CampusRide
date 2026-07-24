const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { createRating, getUserRatings, canRate } = require('../controllers/ratingController');

router.use(protect);

router.post('/', createRating);
router.get('/can-rate/:rideId', canRate);
router.get('/user/:userId', getUserRatings);

module.exports = router;

