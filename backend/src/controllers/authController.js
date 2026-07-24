const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { validationResult } = require('express-validator');
const { sendEmail } = require('../config/nodemailer');
const crypto = require('crypto');

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const validateCollegeEmail = (email) => {
  const domainsEnv = process.env.COLLEGE_EMAIL_DOMAINS || '';
  const domains = domainsEnv.split(',').filter(d => d.trim());
  if (domains.length === 0) return true; // skip validation if no domains configured
  const emailDomain = email.split('@')[1];
  return domains.includes(emailDomain);
};

// @desc    Register a new user
// @route   POST /api/auth/register
const registerUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      fullName,
      registerNumber,
      department,
      year,
      gender,
      collegeEmail,
      phoneNumber,
      password,
      vehicleType,
      vehicleNumber,
    } = req.body;

    if (!validateCollegeEmail(collegeEmail)) {
      return res.status(400).json({ message: 'Only college email addresses are allowed' });
    }

    const userExists = await User.findOne({
      $or: [{ collegeEmail }, { registerNumber }],
    });

    if (userExists) {
      return res.status(400).json({
        message:
          userExists.collegeEmail === collegeEmail
            ? 'Email already registered'
            : 'Register number already exists',
      });
    }

    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + parseInt(process.env.OTP_EXPIRES_MINUTES) * 60 * 1000);

    const user = await User.create({
      fullName,
      registerNumber,
      department,
      year,
      gender,
      collegeEmail,
      phoneNumber,
      password,
      vehicleType: vehicleType || 'None',
      vehicleNumber: vehicleNumber || '',
      otp,
      otpExpires,
    });

    const emailSent = await sendEmail(
      collegeEmail,
      'CampusRide - Verify Your Email',
      `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a56db;">Welcome to CampusRide!</h2>
        <p>Dear ${fullName},</p>
        <p>Thank you for registering. Your OTP for email verification is:</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 32px; font-weight: bold; color: #1a56db; letter-spacing: 8px; background: #f3f4f6; padding: 15px 30px; border-radius: 8px;">${otp}</span>
        </div>
        <p>This OTP will expire in ${process.env.OTP_EXPIRES_MINUTES} minutes.</p>
        <p>If you didn't request this, please ignore this email.</p>
        <p>Best regards,<br/>CampusRide Team</p>
      </div>`
    );

    if (!emailSent) {
      // Keep the user but send a warning about email failure
      await User.findByIdAndUpdate(user._id, { otpExpires: new Date(Date.now() + 30 * 60 * 1000) }); // extend OTP expiry
      console.warn(`Registration: Failed to send OTP email to ${collegeEmail} for user ${user._id}`);
      return res.status(201).json({
        message: 'Registration successful! However, we could not send the OTP email. Please use the Resend OTP option.',
        userId: user._id,
        emailFailed: true,
      });
    }

    res.status(201).json({
      message: 'Registration successful! Please check your email for OTP verification.',
      userId: user._id,
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

// @desc    Verify OTP
// @route   POST /api/auth/verify-otp
const verifyOTP = async (req, res) => {
  try {
    const { userId, otp } = req.body;

    if (!userId || !otp) {
      return res.status(400).json({ message: 'User ID and OTP are required' });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: 'Account already verified' });
    }

    if (user.otp !== otp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    if (new Date() > user.otpExpires) {
      return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
    }

    user.isVerified = true;
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    const token = generateToken(user._id);

    res.json({
      message: 'Email verified successfully!',
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        collegeEmail: user.collegeEmail,
        registerNumber: user.registerNumber,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('OTP verification error:', error);
    res.status(500).json({ message: 'Server error during verification' });
  }
};

// @desc    Resend OTP
// @route   POST /api/auth/resend-otp
const resendOTP = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: 'Account already verified' });
    }

    const otp = generateOTP();
    user.otp = otp;
    user.otpExpires = new Date(Date.now() + parseInt(process.env.OTP_EXPIRES_MINUTES) * 60 * 1000);
    await user.save();

    await sendEmail(
      user.collegeEmail,
      'CampusRide - Resend OTP Verification',
      `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a56db;">CampusRide OTP Resend</h2>
        <p>Dear ${user.fullName},</p>
        <p>Your new OTP for email verification is:</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 32px; font-weight: bold; color: #1a56db; letter-spacing: 8px; background: #f3f4f6; padding: 15px 30px; border-radius: 8px;">${otp}</span>
        </div>
        <p>This OTP will expire in ${process.env.OTP_EXPIRES_MINUTES} minutes.</p>
        <p>Best regards,<br/>CampusRide Team</p>
      </div>`
    );

    res.json({ message: 'OTP resent successfully!' });
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
const loginUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({ message: 'Identifier and password are required' });
    }

    // Try to find user by registerNumber or email
    const user = await User.findOne({
      $or: [
        { registerNumber: identifier.trim() },
        { collegeEmail: identifier.trim().toLowerCase() }
      ],
    }).select('+password');

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isVerified) {
      return res.status(401).json({ message: 'Please verify your email first', userId: user._id });
    }

    if (user.isBlocked) {
      return res.status(403).json({ message: 'Account is blocked. Contact admin.' });
    }

    // Check if user has a password set
    if (!user.password) {
      console.error(`User ${user._id} has no password set`);
      return res.status(500).json({ message: 'Account configuration error. Please contact support.' });
    }

    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    let token;
    try {
      token = generateToken(user._id);
    } catch (tokenError) {
      console.error('Token generation error:', tokenError.message);
      return res.status(500).json({ message: 'Authentication service error' });
    }

    res.json({
      message: 'Login successful',
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        collegeEmail: user.collegeEmail,
        registerNumber: user.registerNumber,
        role: user.role,
        department: user.department,
        year: user.year,
        profilePhoto: user.profilePhoto || '',
        vehicleType: user.vehicleType,
        completedRides: user.completedRides || 0,
        joinedRides: user.joinedRides || 0,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      message: 'Server error during login',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  try {
    const { collegeEmail } = req.body;

    if (!collegeEmail) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ collegeEmail: collegeEmail.toLowerCase() });

    if (!user) {
      return res.status(404).json({ message: 'User not found with this email' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await user.save();

    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

    await sendEmail(
      user.collegeEmail,
      'CampusRide - Password Reset Request',
      `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a56db;">Password Reset Request</h2>
        <p>Dear ${user.fullName},</p>
        <p>You requested to reset your password. Click the button below to reset it:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" style="background-color: #1a56db; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-size: 16px;">Reset Password</a>
        </div>
        <p>This link will expire in 1 hour.</p>
        <p>If you didn't request this, please ignore this email.</p>
        <p>Best regards,<br/>CampusRide Team</p>
      </div>`
    );

    res.json({ message: 'Password reset link sent to your email' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Reset password
// @route   POST /api/auth/reset-password/:token
const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    if (!password || !confirmPassword) {
      return res.status(400).json({ message: 'Password and confirm password are required' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password reset successful. You can now login.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  registerUser,
  verifyOTP,
  resendOTP,
  loginUser,
  forgotPassword,
  resetPassword,
};

