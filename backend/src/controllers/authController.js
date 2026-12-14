const asyncHandler = require('../middleware/asyncHandler');
const authService = require('../services/authService');
const { sendSuccess } = require('../utils/apiResponse');

const register = asyncHandler(async (req, res) => {
  const { name, email, password, department } = req.body;
  const result = await authService.registerUser({ name, email, password, department });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'User registered successfully',
    data: result
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.loginUser({ email, password });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged in successfully',
    data: result
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Current user fetched successfully',
    data: { user }
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, department } = req.body;
  const user = await authService.updateOwnProfile(req.user._id, { name, department });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile updated successfully',
    data: { user }
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await authService.changeOwnPassword(req.user._id, { currentPassword, newPassword });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Password updated successfully'
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword
};
