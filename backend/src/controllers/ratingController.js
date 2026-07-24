const Rating = require('../models/Rating');
const Ride = require('../models/Ride');
const User = require('../models/User');

// @desc    Rate a user after ride completion
// @route   POST /api/ratings
const createRating = async (req, res) => {
  try {
    const { rideId, toUserId, rating, review } = req.body;

    if (!rideId || !toUserId || !rating) {
      return res.status(400).json({ message: 'Ride ID, user ID, and rating are required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    if (req.user._id.toString() === toUserId.toString()) {
      return res.status(400).json({ message: 'You cannot rate yourself' });
    }

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride.status !== 'COMPLETED') {
      return res.status(400).json({ message: 'Can only rate after ride completion' });
    }

    // Determine rating type
    let type;
    const isDriver = ride.driver.toString() === req.user._id.toString();
    const isPassenger = ride.passengers.some(
      p => p.user.toString() === req.user._id.toString() && p.status === 'accepted'
    );

    if (!isDriver && !isPassenger) {
      return res.status(400).json({ message: 'You were not part of this ride' });
    }

    if (isDriver) {
      type = 'passenger';
      // Verify toUserId is an accepted passenger
      const isValidPassenger = ride.passengers.some(
        p => p.user.toString() === toUserId.toString() && p.status === 'accepted'
      );
      if (!isValidPassenger) {
        return res.status(400).json({ message: 'Invalid passenger' });
      }
    } else {
      type = 'driver';
      // Verify toUserId is the driver
      if (ride.driver.toString() !== toUserId.toString()) {
        return res.status(400).json({ message: 'You can only rate the driver' });
      }
    }

    // Check for duplicate
    const existingRating = await Rating.findOne({
      ride: rideId,
      fromUser: req.user._id,
      type,
    });

    if (existingRating) {
      return res.status(400).json({ message: 'You have already rated this ride' });
    }

    const newRating = await Rating.create({
      ride: rideId,
      fromUser: req.user._id,
      toUser: toUserId,
      rating,
      review,
      type,
    });

    // Update user's average rating
    const toUser = await User.findById(toUserId);
    if (type === 'driver') {
      toUser.driverRating += rating;
      toUser.driverRatingCount += 1;
    } else {
      toUser.passengerRating += rating;
      toUser.passengerRatingCount += 1;
    }
    await toUser.save();

    res.status(201).json({ message: 'Rating submitted successfully', rating: newRating });
  } catch (error) {
    console.error('Create rating error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get ratings for a user
// @route   GET /api/ratings/user/:userId
const getUserRatings = async (req, res) => {
  try {
    const ratings = await Rating.find({ toUser: req.params.userId })
      .populate('fromUser', 'fullName department year profilePhoto')
      .populate('ride', 'source destination')
      .sort({ createdAt: -1 });

    res.json(ratings);
  } catch (error) {
    console.error('Get user ratings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Check if user can rate
// @route   GET /api/ratings/can-rate/:rideId
const canRate = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.rideId);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride.status !== 'COMPLETED') {
      return res.json({ canRate: false, message: 'Ride not completed yet' });
    }

    const isDriver = ride.driver.toString() === req.user._id.toString();
    const isPassenger = ride.passengers.some(
      p => p.user.toString() === req.user._id.toString() && p.status === 'accepted'
    );

    if (!isDriver && !isPassenger) {
      return res.json({ canRate: false, message: 'You were not part of this ride' });
    }

    const type = isDriver ? 'passenger' : 'driver';
    const existingRating = await Rating.findOne({
      ride: req.params.rideId,
      fromUser: req.user._id,
      type,
    });

    res.json({
      canRate: !existingRating,
      alreadyRated: !!existingRating,
      type,
    });
  } catch (error) {
    console.error('Can rate error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { createRating, getUserRatings, canRate };
