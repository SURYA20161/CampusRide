const User = require('../models/User');
const Ride = require('../models/Ride');
const Complaint = require('../models/Complaint');

// @desc    Get admin dashboard statistics
// @route   GET /api/admin/dashboard
const getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'student' });
    const verifiedUsers = await User.countDocuments({ isVerified: true, role: 'student' });
    const blockedUsers = await User.countDocuments({ isBlocked: true, role: 'student' });
    const totalRides = await Ride.countDocuments();
    const activeRides = await Ride.countDocuments({ status: 'ACTIVE' });
    const completedRides = await Ride.countDocuments({ status: 'COMPLETED' });
    const cancelledRides = await Ride.countDocuments({ status: 'CANCELLED' });
    const pendingComplaints = await Complaint.countDocuments({ status: 'pending' });
    const totalComplaints = await Complaint.countDocuments();

    res.json({
      totalUsers,
      verifiedUsers,
      blockedUsers,
      totalRides,
      activeRides,
      completedRides,
      cancelledRides,
      pendingComplaints,
      totalComplaints,
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getDashboardStats };
