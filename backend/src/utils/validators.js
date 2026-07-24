const { body } = require('express-validator');

const registerValidation = [
  body('fullName').trim().notEmpty().withMessage('Full name is required'),
  body('registerNumber').trim().notEmpty().withMessage('Register number is required'),
  body('department').trim().notEmpty().withMessage('Department is required'),
  body('year').trim().notEmpty().withMessage('Year is required'),
  body('gender').isIn(['Male', 'Female', 'Other']).withMessage('Invalid gender'),
  body('collegeEmail')
    .isEmail()
    .withMessage('Valid college email is required')
    .custom((value) => {
      try {
        const domainsEnv = process.env.COLLEGE_EMAIL_DOMAINS || '';
        const domains = domainsEnv.split(',').filter(d => d.trim());
        if (domains.length === 0) {
          return true; // skip validation if no domains configured
        }
        const emailDomain = value.split('@')[1];
        if (!domains.includes(emailDomain)) {
          throw new Error('Only college email addresses are allowed');
        }
        return true;
      } catch (error) {
        if (error.message === 'Only college email addresses are allowed') {
          throw error;
        }
        throw new Error('Email validation error');
      }
    }),
  body('phoneNumber').trim().notEmpty().withMessage('Phone number is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error('Passwords do not match');
    }
    return true;
  }),
  body('vehicleType')
    .optional({ values: 'falsy' })
    .isIn(['Bicycle', 'Motorcycle', 'Car', 'None'])
    .withMessage('Invalid vehicle type'),
];

const loginValidation = [
  body('identifier').trim().notEmpty().withMessage('Register number or email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

const createRideValidation = [
  body('source').trim().notEmpty().withMessage('Source is required'),
  body('destination').trim().notEmpty().withMessage('Destination is required'),
  body('departureDate').isISO8601().withMessage('Valid departure date is required'),
  body('departureTime').notEmpty().withMessage('Departure time is required'),
  body('vehicleType').isIn(['Bicycle', 'Motorcycle', 'Car']).withMessage('Invalid vehicle type'),
  body('availableSeats').isInt({ min: 1 }).withMessage('Available seats must be at least 1'),
];

module.exports = { registerValidation, loginValidation, createRideValidation };

