const User = require('../models/User');
const Rating = require('../models/Rating');
const Ride = require('../models/Ride');

// @desc    Get user profile
// @route   GET /api/users/profile
const getProfile = async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const user = await User.findById(req.user._id).select('-password -otp -otpExpires -resetPasswordToken -resetPasswordExpires');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const ratings = await Rating.find({ toUser: req.user._id })
      .populate('fromUser', 'fullName department year profilePhoto')
      .populate('ride', 'source destination')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      user,
      ratings,
      driverRatingAvg: user.getAverageDriverRating ? user.getAverageDriverRating() : '0.0',
      passengerRatingAvg: user.getAveragePassengerRating ? user.getAveragePassengerRating() : '0.0',
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ 
      message: 'Server error while fetching profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
const updateProfile = async (req, res) => {
  try {
    const { fullName, phoneNumber, vehicleType, vehicleNumber, emergencyContact } = req.body;

    const user = await User.findById(req.user._id);

    if (fullName) user.fullName = fullName;
    if (phoneNumber) user.phoneNumber = phoneNumber;
    if (vehicleType) user.vehicleType = vehicleType;
    if (vehicleNumber !== undefined) user.vehicleNumber = vehicleNumber;
    if (emergencyContact !== undefined) user.emergencyContact = emergencyContact;

    await user.save();

    res.json({ message: 'Profile updated successfully', user });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Upload profile photo
// @route   PUT /api/users/profile-photo
const updateProfilePhoto = async (req, res) => {
  try {
    const { profilePhoto } = req.body;

    if (!profilePhoto) {
      return res.status(400).json({ message: 'Profile photo URL is required' });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { profilePhoto },
      { new: true }
    );

    res.json({ message: 'Profile photo updated', user });
  } catch (error) {
    console.error('Update photo error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin: Get all users
// @route   GET /api/users/admin/all
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password -otp -otpExpires -resetPasswordToken -resetPasswordExpires').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Admin: Block/Unblock user
// @route   PUT /api/users/admin/:id/block
const toggleBlockUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Cannot block admin' });
    }

    user.isBlocked = !user.isBlocked;
    await user.save();

    res.json({
      message: `User ${user.isBlocked ? 'blocked' : 'unblocked'} successfully`,
      user,
    });
  } catch (error) {
    console.error('Toggle block error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  updateProfilePhoto,
  getAllUsers,
  toggleBlockUser,
};
