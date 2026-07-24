const Complaint = require('../models/Complaint');
const Ride = require('../models/Ride');

// @desc    Create a complaint
// @route   POST /api/complaints
const createComplaint = async (req, res) => {
  try {
    const { rideId, reportedUserId, reason, description } = req.body;

    if (!rideId || !reportedUserId || !reason || !description) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Verify reporter was part of the ride
    const isDriver = ride.driver.toString() === req.user._id.toString();
    const isPassenger = ride.passengers.some(
      p => p.user.toString() === req.user._id.toString() && p.status === 'accepted'
    );

    if (!isDriver && !isPassenger) {
      return res.status(400).json({ message: 'You were not part of this ride' });
    }

    // Verify reported user was part of the ride
    const isReportedDriver = ride.driver.toString() === reportedUserId;
    const isReportedPassenger = ride.passengers.some(
      p => p.user.toString() === reportedUserId && p.status === 'accepted'
    );

    if (!isReportedDriver && !isReportedPassenger) {
      return res.status(400).json({ message: 'Reported user was not part of this ride' });
    }

    if (req.user._id.toString() === reportedUserId) {
      return res.status(400).json({ message: 'You cannot report yourself' });
    }

    const complaint = await Complaint.create({
      ride: rideId,
      reportedBy: req.user._id,
      reportedUser: reportedUserId,
      reason,
      description,
    });

    res.status(201).json({ message: 'Complaint submitted successfully', complaint });
  } catch (error) {
    console.error('Create complaint error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all complaints (admin only)
// @route   GET /api/complaints
const getAllComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find()
      .populate('reportedBy', 'fullName registerNumber collegeEmail')
      .populate('reportedUser', 'fullName registerNumber collegeEmail')
      .populate('ride', 'source destination departureDate')
      .sort({ createdAt: -1 });

    res.json(complaints);
  } catch (error) {
    console.error('Get complaints error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update complaint status (admin only)
// @route   PUT /api/complaints/:id
const updateComplaintStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!['resolved', 'dismissed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    res.json({ message: 'Complaint updated', complaint });
  } catch (error) {
    console.error('Update complaint error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { createComplaint, getAllComplaints, updateComplaintStatus };
