const { Incident, INCIDENT_CATEGORIES, INCIDENT_PRIORITIES, INCIDENT_STATUSES } = require('../models/Incident');
const { AuditLog } = require('../models/AuditLog');
const { buildIncidentScopeFilter } = require('./incidentService');

const getDashboardStats = async (user) => {
  const scopeFilter = buildIncidentScopeFilter(user);

  const [groupedCounts, assignedToMeCount, recentIncidents] = await Promise.all([
    Incident.aggregate([
      { $match: scopeFilter },
      {
        $group: {
          _id: null,
          totalIncidents: { $sum: 1 },
          openIncidents: {
            $sum: { $cond: [{ $eq: ['$status', 'Open'] }, 1, 0] }
          },
          inProgressIncidents: {
            $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] }
          },
          resolvedIncidents: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] }
          },
          closedIncidents: {
            $sum: { $cond: [{ $eq: ['$status', 'Closed'] }, 1, 0] }
          },
          criticalIncidents: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$priority', 'Critical'] },
                    { $in: ['$status', ['Open', 'In Progress']] }
                  ]
                },
                1,
                0
              ]
            }
          }
        }
      }
    ]),
    Incident.countDocuments({
      assignedTo: user._id,
      status: { $in: ['Open', 'In Progress'] }
    }),
    Incident.find(scopeFilter)
      .populate('reportedBy', 'name email')
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .limit(5)
  ]);

  const summary = groupedCounts[0] || {
    totalIncidents: 0,
    openIncidents: 0,
    inProgressIncidents: 0,
    resolvedIncidents: 0,
    closedIncidents: 0,
    criticalIncidents: 0
  };

  return {
    totalIncidents: summary.totalIncidents,
    openIncidents: summary.openIncidents,
    inProgressIncidents: summary.inProgressIncidents,
    resolvedIncidents: summary.resolvedIncidents,
    closedIncidents: summary.closedIncidents,
    criticalIncidents: summary.criticalIncidents,
    assignedToMe: assignedToMeCount,
    recentIncidents
  };
};

const getDashboardAnalytics = async (user) => {
  const scopeFilter = buildIncidentScopeFilter(user);

  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setUTCHours(0, 0, 0, 0);
  fourteenDaysAgo.setUTCDate(fourteenDaysAgo.getUTCDate() - 13);

  const [byPriorityRaw, byStatusRaw, byCategoryRaw, trendsRaw] = await Promise.all([
    Incident.aggregate([
      { $match: scopeFilter },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]),
    Incident.aggregate([
      { $match: scopeFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Incident.aggregate([
      { $match: scopeFilter },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]),
    Incident.aggregate([
      {
        $match: {
          ...scopeFilter,
          createdAt: { $gte: fourteenDaysAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          created: { $sum: 1 },
          resolved: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0]
            }
          }
        }
      },
      { $sort: { _id: 1 } }
    ])
  ]);

  const priorityMap = new Map(byPriorityRaw.map((item) => [item._id, item.count]));
  const statusMap = new Map(byStatusRaw.map((item) => [item._id, item.count]));
  const categoryMap = new Map(byCategoryRaw.map((item) => [item._id, item.count]));
  const trendMap = new Map(trendsRaw.map((item) => [item._id, item]));

  const byPriority = INCIDENT_PRIORITIES.map((name) => ({
    name,
    count: priorityMap.get(name) || 0
  }));

  const byStatus = INCIDENT_STATUSES.map((name) => ({
    name,
    count: statusMap.get(name) || 0
  }));

  const byCategory = INCIDENT_CATEGORIES.map((name) => ({
    name,
    count: categoryMap.get(name) || 0
  }));

  const trends = [];
  for (let i = 0; i < 14; i += 1) {
    const day = new Date(fourteenDaysAgo);
    day.setUTCDate(fourteenDaysAgo.getUTCDate() + i);
    const key = day.toISOString().slice(0, 10);
    const row = trendMap.get(key);
    trends.push({
      date: key,
      label: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
      created: row ? row.created : 0,
      resolved: row ? row.resolved : 0
    });
  }

  return {
    byPriority,
    byStatus,
    byCategory,
    trends
  };
};

const getRecentActivity = async (user, limit = 15) => {
  const filter = user.role === 'ADMIN' ? {} : { performedBy: user._id };

  return AuditLog.find(filter)
    .populate('performedBy', 'name email role')
    .populate('incidentId', 'incidentCode title status priority')
    .sort({ timestamp: -1 })
    .limit(Math.min(50, Math.max(1, Number(limit) || 15)));
};

module.exports = {
  getDashboardStats,
  getDashboardAnalytics,
  getRecentActivity
};
