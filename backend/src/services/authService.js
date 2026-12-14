const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { User } = require('../models/User');
const ApiError = require('../utils/ApiError');

const signToken = (user) => {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
};

const registerUser = async ({ name, email, password, department }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // Public registration always assigns DEVELOPER role to prevent privilege escalation
  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    role: 'DEVELOPER',
    department: department || 'Engineering'
  });

  const token = signToken(user);
  return { user: user.toJSON(), token };
};

const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signToken(user);
  return { user: user.toJSON(), token };
};

const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }
  return user;
};

const updateOwnProfile = async (userId, { name, department }) => {
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (department !== undefined) updates.department = department;

  const user = await User.findByIdAndUpdate(userId, updates, {
    new: true,
    runValidators: true
  });

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  return user;
};

const changeOwnPassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();
};

module.exports = {
  signToken,
  registerUser,
  loginUser,
  getCurrentUser,
  updateOwnProfile,
  changeOwnPassword
};
