const asyncHandler = require('../middleware/asyncHandler');
const auditService = require('../services/auditService');
const { sendSuccess } = require('../utils/apiResponse');

const getIncidentAudit = asyncHandler(async (req, res) => {
  const auditLogs = await auditService.getIncidentAuditLogs(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Audit history fetched successfully',
    data: { auditLogs }
  });
});

module.exports = {
  getIncidentAudit
};
