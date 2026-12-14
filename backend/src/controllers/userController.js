const asyncHandler = require('../middleware/asyncHandler');
const userService = require('../services/userService');
const { sendSuccess } = require('../utils/apiResponse');

const getUsers = asyncHandler(async (req, res) => {
  const users = await userService.listUsers(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Users fetched successfully',
    data: { users }
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'User fetched successfully',
    data: { user }
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUserById(req.params.id, req.body, req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'User updated successfully',
    data: { user }
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const result = await userService.deleteUserById(req.params.id, req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'User deleted successfully',
    data: result
  });
});

module.exports = {
  getUsers,
  getUserById,
  updateUser,
  deleteUser
};
