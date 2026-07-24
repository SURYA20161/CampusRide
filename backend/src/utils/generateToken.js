const jwt = require('jsonwebtoken');

const generateToken = (id) => {
  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  if (!secret) {
    console.error('FATAL: JWT_SECRET is not defined in environment variables');
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign({ id }, secret, {
    expiresIn: expiresIn,
  });
};

module.exports = generateToken;

