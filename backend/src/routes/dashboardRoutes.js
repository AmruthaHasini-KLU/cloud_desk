const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/stats', dashboardController.getStats);
router.get('/analytics', dashboardController.getAnalytics);
router.get('/recent-activity', dashboardController.getRecentActivity);

module.exports = router;
