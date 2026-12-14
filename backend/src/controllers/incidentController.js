const asyncHandler = require('../middleware/asyncHandler');
const incidentService = require('../services/incidentService');
const { sendSuccess } = require('../utils/apiResponse');

const createIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.createIncident(req.body, req.user);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Incident created successfully',
    data: { incident }
  });
});

const getIncidents = asyncHandler(async (req, res) => {
  const result = await incidentService.listIncidents(req.query, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incidents fetched successfully',
    data: { incidents: result.incidents },
    meta: result.pagination
  });
});

const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await incidentService.getIncidentById(req.params.id, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incident fetched successfully',
    data: { incident }
  });
});

const updateIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.updateIncident(req.params.id, req.body, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incident updated successfully',
    data: { incident }
  });
});

const updateIncidentStatus = asyncHandler(async (req, res) => {
  const incident = await incidentService.updateIncidentStatus(
    req.params.id,
    { status: req.body.status, resolutionNotes: req.body.resolutionNotes },
    req.user
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incident status updated successfully',
    data: { incident }
  });
});

const assignIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.assignIncident(
    req.params.id,
    req.body.assignedTo || null,
    req.user
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incident assignment updated successfully',
    data: { incident }
  });
});

const deleteIncident = asyncHandler(async (req, res) => {
  const result = await incidentService.deleteIncident(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incident deleted successfully',
    data: result
  });
});

module.exports = {
  createIncident,
  getIncidents,
  getIncidentById,
  updateIncident,
  updateIncidentStatus,
  assignIncident,
  deleteIncident
};
