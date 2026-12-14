const Comment = require('../models/Comment');
const { Incident } = require('../models/Incident');
const ApiError = require('../utils/ApiError');
const { assertCanAccessIncident } = require('./incidentService');

const listComments = async (incidentId, user) => {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  assertCanAccessIncident(incident, user);

  return Comment.find({ incidentId })
    .populate('userId', 'name email role department')
    .sort({ createdAt: 1 });
};

const addComment = async (incidentId, message, user) => {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  assertCanAccessIncident(incident, user);

  const comment = await Comment.create({
    incidentId: incident._id,
    userId: user._id,
    message
  });

  return Comment.findById(comment._id).populate('userId', 'name email role department');
};

module.exports = {
  listComments,
  addComment
};
