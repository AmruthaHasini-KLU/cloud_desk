const { User } = require('../models/User');
const { Incident } = require('../models/Incident');
const ApiError = require('../utils/ApiError');

const listUsers = async ({ role, search, isActive } = {}) => {
  const filter = {};

  if (role) {
    filter.role = role;
  }

  if (isActive !== undefined && isActive !== '') {
    filter.isActive = isActive === 'true' || isActive === true;
  }

  if (search) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { department: regex }];
  }

  return User.find(filter).sort({ createdAt: -1 });
};

const getUserById = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }
  return user;
};

const updateUserById = async (userId, updates, actingAdminId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (
    actingAdminId &&
    user._id.equals(actingAdminId) &&
    (updates.isActive === false || (updates.role && updates.role !== 'ADMIN'))
  ) {
    throw new ApiError(400, 'Administrators cannot deactivate or demote their own account.');
  }

  const allowedFields = ['name', 'role', 'department', 'isActive'];
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      user[field] = updates[field];
    }
  }

  await user.save();
  return user;
};

const deleteUserById = async (userId, actingAdminId) => {
  if (actingAdminId && String(userId) === String(actingAdminId)) {
    throw new ApiError(400, 'Administrators cannot delete their own account.');
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  await Incident.updateMany({ assignedTo: user._id }, { $set: { assignedTo: null } });
  await User.deleteOne({ _id: user._id });

  return { id: user._id };
};

module.exports = {
  listUsers,
  getUserById,
  updateUserById,
  deleteUserById
};
