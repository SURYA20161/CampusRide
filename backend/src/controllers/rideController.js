const Ride = require('../models/Ride');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { validationResult } = require('express-validator');

// @desc    Create a new ride
// @route   POST /api/rides
const createRide = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { source, destination, departureDate, departureTime, vehicleType, availableSeats, notes } = req.body;

    const ride = await Ride.create({
      driver: req.user._id,
      source,
      destination,
      departureDate,
      departureTime,
      vehicleType,
      availableSeats,
      notes,
    });

    const populatedRide = await Ride.findById(ride._id).populate('driver', 'fullName department year profilePhoto vehicleType vehicleNumber');

    res.status(201).json({ message: 'Ride created successfully', ride: populatedRide });
  } catch (error) {
    console.error('Create ride error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all active rides (excluding current user's own rides)
// @route   GET /api/rides/active
const getActiveRides = async (req, res) => {
  try {
    const now = new Date();
    // Build a date-time string for comparison
    const nowISO = now.toISOString();

    const rides = await Ride.find({
      driver: { $ne: req.user._id },
      status: 'ACTIVE',
      availableSeats: { $gt: 0 },
      $expr: {
        $gt: [
          {
            $dateFromString: {
              dateString: {
                $concat: [
                  { $dateToString: { format: '%Y-%m-%d', date: '$departureDate' } },
                  'T',
                  '$departureTime',
                  ':00'
                ]
              }
            }
          },
          now
        ]
      }
    })
      .populate('driver', 'fullName registerNumber department year profilePhoto vehicleType vehicleNumber driverRating driverRatingCount')
      .sort({ departureDate: 1, departureTime: 1 });

    res.json(rides);
  } catch (error) {
    console.error('Get active rides error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get user's current active ride
// @route   GET /api/rides/my-active
const getMyActiveRide = async (req, res) => {
  try {
    // Check if user is a driver with an active ride
    let ride = await Ride.findOne({
      driver: req.user._id,
      status: { $in: ['ACTIVE', 'STARTED', 'ONGOING', 'REACHED'] },
    }).populate('driver', 'fullName department year profilePhoto vehicleType vehicleNumber')
      .populate('passengers.user', 'fullName department year profilePhoto');

    if (!ride) {
      // Check if user is a passenger with accepted status
      ride = await Ride.findOne({
        'passengers': { $elemMatch: { user: req.user._id, status: 'accepted' } },
        status: { $in: ['ACTIVE', 'STARTED', 'ONGOING', 'REACHED'] },
      }).populate('driver', 'fullName department year profilePhoto vehicleType vehicleNumber')
        .populate('passengers.user', 'fullName department year profilePhoto');
    }

    res.json({ ride });
  } catch (error) {
    console.error('Get my active ride error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get ride by ID
// @route   GET /api/rides/:id
const getRideById = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id)
      .populate('driver', 'fullName department year profilePhoto vehicleType vehicleNumber phoneNumber')
      .populate('passengers.user', 'fullName department year profilePhoto phoneNumber');

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    res.json(ride);
  } catch (error) {
    console.error('Get ride error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Join a ride
// @route   POST /api/rides/:id/join
const joinRide = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride.driver.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot join your own ride' });
    }

    if (ride.status !== 'ACTIVE') {
      return res.status(400).json({ message: 'Ride is not accepting requests' });
    }

    const alreadyJoined = ride.passengers.find(
      (p) => p.user.toString() === req.user._id.toString()
    );

    if (alreadyJoined) {
      if (alreadyJoined.status === 'accepted') {
        return res.status(400).json({ message: 'You have already joined this ride' });
      }
      if (alreadyJoined.status === 'pending') {
        return res.status(400).json({ message: 'Request already sent. Please wait for driver response.' });
      }
      if (alreadyJoined.status === 'rejected') {
        return res.status(400).json({ message: 'Your request was rejected for this ride' });
      }
    }

    if (ride.availableSeats <= 0) {
      return res.status(400).json({ message: 'Ride is full' });
    }

    ride.passengers.push({
      user: req.user._id,
      status: 'pending',
    });
    await ride.save();

    // Notify driver
    await Notification.create({
      user: ride.driver,
      type: 'ride_request',
      message: `${req.user.fullName} wants to join your ride from ${ride.source} to ${ride.destination}`,
      ride: ride._id,
    });

    res.json({ message: 'Join request sent to driver' });
  } catch (error) {
    console.error('Join ride error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Respond to ride request
// @route   PUT /api/rides/:id/respond/:userId
const respondToRequest = async (req, res) => {
  try {
    const { action } = req.body; // 'accepted' or 'rejected'

    if (!action || !['accepted', 'rejected'].includes(action)) {
      console.error('Respond to request error: Invalid action', { action });
      return res.status(400).json({ message: 'Invalid action. Must be "accepted" or "rejected"' });
    }

    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      console.error('Respond to request error: Ride not found', { rideId: req.params.id });
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride.driver.toString() !== req.user._id.toString()) {
      console.error('Respond to request error: Unauthorized - user is not driver', {
        rideDriverId: ride.driver.toString(),
        userId: req.user._id.toString(),
      });
      return res.status(403).json({ message: 'Only driver can respond to requests' });
    }

    const passenger = ride.passengers.find(
      (p) => p.user.toString() === req.params.userId
    );

    if (!passenger) {
      console.error('Respond to request error: Passenger not found in ride', {
        rideId: req.params.id,
        userId: req.params.userId,
        allPassengers: ride.passengers.map(p => ({
          userId: p.user.toString(),
          status: p.status,
        })),
      });
      return res.status(404).json({ message: 'Passenger request not found in this ride' });
    }

    if (passenger.status !== 'pending') {
      console.error('Respond to request error: Request already processed', {
        userId: req.params.userId,
        currentStatus: passenger.status,
      });
      return res.status(400).json({ message: `Request already ${passenger.status}` });
    }

    if (action === 'accepted') {
      if (ride.availableSeats <= 0) {
        console.error('Respond to request error: Ride is full - no available seats', {
          rideId: req.params.id,
          availableSeats: ride.availableSeats,
        });
        return res.status(400).json({ message: 'Ride is full' });
      }

      passenger.status = 'accepted';
      ride.availableSeats -= 1;

      await Notification.create({
        user: req.params.userId,
        type: 'ride_accepted',
        message: `Your request to join ride from ${ride.source} to ${ride.destination} has been accepted`,
        ride: ride._id,
      });

      if (ride.availableSeats <= 0) {
        // Auto-reject remaining pending requests
        const autoRejectNotifications = [];
        for (const p of ride.passengers) {
          if (p.status === 'pending' && p.user.toString() !== req.params.userId) {
            p.status = 'rejected';
            autoRejectNotifications.push({
              user: p.user,
              type: 'ride_rejected',
              message: `Ride from ${ride.source} to ${ride.destination} is now full`,
              ride: ride._id,
            });
          }
        }
        if (autoRejectNotifications.length > 0) {
          await Notification.insertMany(autoRejectNotifications);
        }
      }
    } else if (action === 'rejected') {
      passenger.status = 'rejected';
      await Notification.create({
        user: req.params.userId,
        type: 'ride_rejected',
        message: `Your request to join ride from ${ride.source} to ${ride.destination} has been rejected`,
        ride: ride._id,
      });
    }

    await ride.save();

    // Return populated ride for frontend to use directly
    const populatedRide = await Ride.findById(ride._id)
      .populate('driver', 'fullName department year profilePhoto vehicleType vehicleNumber phoneNumber')
      .populate('passengers.user', 'fullName department year profilePhoto phoneNumber');

    console.log(`Respond to request success: ${action} for ride ${req.params.id}`);
    res.json({ message: `Request ${action} successfully`, ride: populatedRide });
  } catch (error) {
    console.error('Respond to request error:', {
      error: error.message,
      stack: error.stack,
      rideId: req.params.id,
      userId: req.params.userId,
      action: req.body?.action,
    });
    res.status(500).json({ message: 'Server error while processing request' });
  }
};

// @desc    Update ride status
// @route   PUT /api/rides/:id/status
const updateRideStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['STARTED', 'ONGOING', 'REACHED', 'COMPLETED', 'CANCELLED'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Only the first accepted passenger can update ride status (not the driver)
    const acceptedPassengers = ride.passengers.filter(p => p.status === 'accepted');
    const isAcceptedPassenger = acceptedPassengers.some(
      p => p.user.toString() === req.user._id.toString()
    );

    // Allow only accepted passenger to update status (for non-cancelled transitions)
    if (status !== 'CANCELLED' && !isAcceptedPassenger) {
      return res.status(403).json({ message: 'Only the accepted passenger can update ride status' });
    }

    // Driver can still cancel the ride
    if (status === 'CANCELLED') {
      if (ride.driver.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Only the driver can cancel the ride' });
      }
      if (['COMPLETED', 'CANCELLED'].includes(ride.status)) {
        return res.status(400).json({ message: 'Ride already ended' });
      }
      // Notify passengers about cancellation
      for (const p of ride.passengers) {
        if (p.status === 'accepted') {
          await Notification.create({
            user: p.user,
            type: 'ride_cancelled',
            message: `Ride from ${ride.source} to ${ride.destination} has been cancelled by the driver`,
            ride: ride._id,
          });
        }
      }
      ride.status = status;
      await ride.save();

      const populatedRide = await Ride.findById(ride._id)
        .populate('driver', 'fullName department year profilePhoto vehicleType vehicleNumber phoneNumber')
        .populate('passengers.user', 'fullName department year profilePhoto phoneNumber');
      return res.json({ message: 'Ride cancelled', ride: populatedRide });
    }

    // Validate status flow for passenger updates
    const statusFlow = ['ACTIVE', 'STARTED', 'ONGOING', 'REACHED', 'COMPLETED'];
    const currentIndex = statusFlow.indexOf(ride.status);
    const newIndex = statusFlow.indexOf(status);

    if (newIndex !== currentIndex + 1) {
      return res.status(400).json({ message: 'Status must be updated in sequence' });
    }

    ride.status = status;
    await ride.save();

    // Notify both driver and passenger about the status change
    const statusMessages = {
      STARTED: 'Ride has started. Enjoy your journey!',
      ONGOING: 'Ride is ongoing. Hang tight!',
      REACHED: 'Ride has reached the destination.',
      COMPLETED: 'Ride has been completed. Please rate your experience!',
    };

    const notificationTypeMap = {
      STARTED: 'ride_started',
      ONGOING: 'ride_ongoing',
      REACHED: 'ride_reached',
      COMPLETED: 'ride_completed',
    };

    const notificationMessage = statusMessages[status];

    // Notify driver
    if (status !== 'COMPLETED') {
      await Notification.create({
        user: ride.driver,
        type: notificationTypeMap[status],
        message: `Ride to ${ride.destination}: ${notificationMessage}`,
        ride: ride._id,
      });
    } else {
      await Notification.create({
        user: ride.driver,
        type: 'ride_completed',
        message: `Ride from ${ride.source} to ${ride.destination} has been completed. Please rate your passenger.`,
        ride: ride._id,
      });
    }

    // Notify accepted passenger (skip the one who made the update)
    for (const p of ride.passengers) {
      if (p.status === 'accepted') {
        if (p.user.toString() !== req.user._id.toString()) {
          await Notification.create({
            user: p.user,
            type: notificationTypeMap[status] || 'ride_completed',
            message: `Ride from ${ride.source} to ${ride.destination}: ${notificationMessage}`,
            ride: ride._id,
          });
        }
        // Update passenger stats on completion
        if (status === 'COMPLETED') {
          const user = await User.findById(p.user);
          if (user) {
            user.joinedRides += 1;
            await user.save();
          }
        }
      }
    }

    // Update driver stats on completion
    if (status === 'COMPLETED') {
      const driver = await User.findById(ride.driver);
      if (driver) {
        driver.completedRides += 1;
        await driver.save();
      }
    }

    const populatedRide = await Ride.findById(ride._id)
      .populate('driver', 'fullName department year profilePhoto vehicleType vehicleNumber phoneNumber')
      .populate('passengers.user', 'fullName department year profilePhoto phoneNumber');

    res.json({ message: 'Ride status updated', ride: populatedRide });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Cancel passenger from ride
// @route   PUT /api/rides/:id/cancel-passenger/:userId
const cancelPassenger = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only driver can cancel passengers' });
    }

    const passenger = ride.passengers.find(
      (p) => p.user.toString() === req.params.userId && p.status === 'accepted'
    );

    if (!passenger) {
      return res.status(404).json({ message: 'Active passenger not found' });
    }

    passenger.status = 'cancelled';
    await ride.save();

    await Notification.create({
      user: req.params.userId,
      type: 'ride_cancelled',
      message: `Your booking for ride from ${ride.source} to ${ride.destination} has been cancelled by the driver`,
      ride: ride._id,
    });

    res.json({ message: 'Passenger cancelled', ride });
  } catch (error) {
    console.error('Cancel passenger error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get ride history for current user
// @route   GET /api/rides/history
const getRideHistory = async (req, res) => {
  try {
    const userId = req.user._id;

    const driverRides = await Ride.find({ driver: userId })
      .populate('driver', 'fullName department year profilePhoto')
      .populate('passengers.user', 'fullName department year profilePhoto')
      .sort({ createdAt: -1 });

    const passengerRides = await Ride.find({
      'passengers': { $elemMatch: { user: userId, status: { $in: ['accepted', 'cancelled'] } } },
    })
      .populate('driver', 'fullName department year profilePhoto')
      .populate('passengers.user', 'fullName department year profilePhoto')
      .sort({ createdAt: -1 });

    res.json({ driverRides, passengerRides });
  } catch (error) {
    console.error('Get ride history error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get pending requests for driver's rides
// @route   GET /api/rides/pending-requests
const getPendingRequests = async (req, res) => {
  try {
    const rides = await Ride.find({
      driver: req.user._id,
      status: 'ACTIVE',
    }).populate('passengers.user', 'fullName department year profilePhoto phoneNumber');

    const pendingRequests = rides.filter(ride =>
      ride.passengers.some(p => p.status === 'pending')
    );

    res.json(pendingRequests);
  } catch (error) {
    console.error('Get pending requests error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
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
};

