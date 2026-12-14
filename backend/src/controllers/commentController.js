const asyncHandler = require('../middleware/asyncHandler');
const commentService = require('../services/commentService');
const { sendSuccess } = require('../utils/apiResponse');

const getIncidentComments = asyncHandler(async (req, res) => {
  const comments = await commentService.listComments(req.params.id, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Comments fetched successfully',
    data: { comments }
  });
});

const createIncidentComment = asyncHandler(async (req, res) => {
  const comment = await commentService.addComment(req.params.id, req.body.message, req.user);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Comment added successfully',
    data: { comment }
  });
});

module.exports = {
  getIncidentComments,
  createIncidentComment
};
