const express = require('express');
const incidentController = require('../controllers/incidentController');
const commentController = require('../controllers/commentController');
const auditController = require('../controllers/auditController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const {
  incidentIdParamValidator,
  createIncidentValidator,
  updateIncidentValidator,
  updateStatusValidator,
  assignIncidentValidator,
  listIncidentsValidator
} = require('../validators/incidentValidator');
const { createCommentValidator } = require('../validators/commentValidator');

const router = express.Router();

router.use(protect);

router.post('/', createIncidentValidator, validateRequest, incidentController.createIncident);
router.get('/', listIncidentsValidator, validateRequest, incidentController.getIncidents);
router.get('/:id', incidentIdParamValidator, validateRequest, incidentController.getIncidentById);
router.put('/:id', updateIncidentValidator, validateRequest, incidentController.updateIncident);

router.patch(
  '/:id/status',
  updateStatusValidator,
  validateRequest,
  incidentController.updateIncidentStatus
);

router.patch(
  '/:id/assign',
  authorize('ADMIN'),
  assignIncidentValidator,
  validateRequest,
  incidentController.assignIncident
);

router.delete(
  '/:id',
  authorize('ADMIN'),
  incidentIdParamValidator,
  validateRequest,
  incidentController.deleteIncident
);

router.get(
  '/:id/comments',
  incidentIdParamValidator,
  validateRequest,
  commentController.getIncidentComments
);

router.post(
  '/:id/comments',
  createCommentValidator,
  validateRequest,
  commentController.createIncidentComment
);

router.get(
  '/:id/audit',
  authorize('ADMIN'),
  incidentIdParamValidator,
  validateRequest,
  auditController.getIncidentAudit
);

module.exports = router;
