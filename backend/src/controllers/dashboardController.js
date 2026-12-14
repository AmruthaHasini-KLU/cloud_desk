const asyncHandler = require('../middleware/asyncHandler');
const dashboardService = require('../services/dashboardService');
const { sendSuccess } = require('../utils/apiResponse');

const getStats = asyncHandler(async (req, res) => {
  const stats = await dashboardService.getDashboardStats(req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dashboard statistics fetched successfully',
    data: stats
  });
});

const getAnalytics = asyncHandler(async (req, res) => {
  const analytics = await dashboardService.getDashboardAnalytics(req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dashboard analytics fetched successfully',
    data: analytics
  });
});

const getRecentActivity = asyncHandler(async (req, res) => {
  const activities = await dashboardService.getRecentActivity(req.user, req.query.limit);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Recent activity fetched successfully',
    data: { activities }
  });
});

module.exports = {
  getStats,
  getAnalytics,
  getRecentActivity
};
