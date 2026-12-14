const config = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const { User } = require('../models/User');
const { Incident } = require('../models/Incident');
const Comment = require('../models/Comment');
const { AuditLog } = require('../models/AuditLog');

const daysAgo = (days) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d;
};

const seedDatabase = async () => {
  if (config.nodeEnv === 'production') {
    console.error('Refusing to run seed script in production environment.');
    process.exit(1);
  }

  await connectDB();
  console.log('Connected to MongoDB for seeding...');

  await Promise.all([
    AuditLog.deleteMany({}),
    Comment.deleteMany({}),
    Incident.deleteMany({}),
    User.deleteMany({})
  ]);

  const users = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'admin@clouddesk.dev',
      password: 'Password123!',
      role: 'ADMIN',
      department: 'Site Reliability Engineering'
    },
    {
      name: 'Priya Nair',
      email: 'priya@clouddesk.dev',
      password: 'Password123!',
      role: 'DEVELOPER',
      department: 'Platform Infrastructure'
    },
    {
      name: 'Rohan Sharma',
      email: 'rohan@clouddesk.dev',
      password: 'Password123!',
      role: 'DEVELOPER',
      department: 'Backend Services'
    },
    {
      name: 'Elena Vance',
      email: 'elena@clouddesk.dev',
      password: 'Password123!',
      role: 'DEVELOPER',
      department: 'Security Operations'
    }
  ]);

  const [admin, priya, rohan, elena] = users;

  const incidentSpecs = [
    {
      incidentCode: 'INC-1001',
      title: 'Production Kubernetes ingress gateway 502 spike',
      description:
        'Upstream health probes are timing out across ap-south-1 worker nodes after the ingress controller config reload.',
      category: 'Infrastructure',
      priority: 'Critical',
      status: 'In Progress',
      affectedService: 'edge-ingress-gateway',
      environment: 'Production',
      reportedBy: priya._id,
      assignedTo: priya._id,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(0)
    },
    {
      incidentCode: 'INC-1002',
      title: 'PostgreSQL read replica replication lag exceeds 45s',
      description:
        'Analytics queries on reporting cluster are causing WAL replay bottlenecks on replica-02.',
      category: 'Database',
      priority: 'High',
      status: 'Open',
      affectedService: 'analytics-db-replica',
      environment: 'Production',
      reportedBy: admin._id,
      assignedTo: rohan._id,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1)
    },
    {
      incidentCode: 'INC-1003',
      title: 'JWT token refresh race condition on concurrent tabs',
      description:
        'Users opening multiple tabs simultaneously trigger refresh token rotation conflicts causing premature logouts.',
      category: 'Application',
      priority: 'High',
      status: 'Resolved',
      affectedService: 'auth-session-service',
      environment: 'Production',
      resolutionNotes: 'Added distributed Redis lock around refresh rotation and grace window.',
      reportedBy: rohan._id,
      assignedTo: rohan._id,
      resolvedAt: daysAgo(1),
      createdAt: daysAgo(5),
      updatedAt: daysAgo(1)
    },
    {
      incidentCode: 'INC-1004',
      title: 'TLS certificate expiry warning on staging webhook endpoint',
      description:
        'Automated cert-manager renewal failed due to DNS-01 TXT propagation delay on staging zone.',
      category: 'Security',
      priority: 'Medium',
      status: 'Closed',
      affectedService: 'webhook-dispatcher',
      environment: 'Staging',
      resolutionNotes: 'Updated IAM route53 policy and verified automated certificate issuance.',
      reportedBy: elena._id,
      assignedTo: elena._id,
      resolvedAt: daysAgo(6),
      closedAt: daysAgo(5),
      createdAt: daysAgo(9),
      updatedAt: daysAgo(5)
    },
    {
      incidentCode: 'INC-1005',
      title: 'CI/CD deployment pipeline fails on Docker layer cache push',
      description:
        'Build runners intermittently receive 403 unauthorized from container registry during parallel matrix builds.',
      category: 'Deployment',
      priority: 'Medium',
      status: 'Open',
      affectedService: 'github-actions-runner',
      environment: 'Development',
      reportedBy: admin._id,
      assignedTo: null,
      createdAt: daysAgo(3),
      updatedAt: daysAgo(3)
    },
    {
      incidentCode: 'INC-1006',
      title: 'VPC peering packet loss between eu-west and us-east',
      description:
        'Inter-region gRPC telemetry streams report 4.2% packet drop during peak backup window.',
      category: 'Network',
      priority: 'Critical',
      status: 'Open',
      affectedService: 'telemetry-mesh-vpn',
      environment: 'Production',
      reportedBy: admin._id,
      assignedTo: priya._id,
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0)
    },
    {
      incidentCode: 'INC-1007',
      title: 'Memory leak in PDF invoice worker pods',
      description:
        'Worker RSS grows steadily after 500 rendered documents, triggering OOMKill restarts every 4 hours.',
      category: 'Application',
      priority: 'High',
      status: 'In Progress',
      affectedService: 'billing-invoice-worker',
      environment: 'Production',
      reportedBy: rohan._id,
      assignedTo: rohan._id,
      createdAt: daysAgo(4),
      updatedAt: daysAgo(2)
    },
    {
      incidentCode: 'INC-1008',
      title: 'S3 audit bucket lifecycle policy misconfiguration',
      description:
        'QA log archive bucket retained temporary debug traces beyond 30-day compliance window.',
      category: 'Security',
      priority: 'Low',
      status: 'Resolved',
      affectedService: 'compliance-archive-storage',
      environment: 'QA',
      resolutionNotes: 'Applied 30-day expiration lifecycle rule and purged stale QA prefixes.',
      reportedBy: elena._id,
      assignedTo: elena._id,
      resolvedAt: daysAgo(3),
      createdAt: daysAgo(7),
      updatedAt: daysAgo(3)
    },
    {
      incidentCode: 'INC-1009',
      title: 'MongoDB connection pool exhaustion during flash sale load test',
      description:
        'Staging API pods exhausted maxPoolSize=50 under 2k RPS spike test.',
      category: 'Database',
      priority: 'Medium',
      status: 'Closed',
      affectedService: 'checkout-api',
      environment: 'Staging',
      resolutionNotes: 'Tuned pool size to 100 and enabled connection idle pruning.',
      reportedBy: priya._id,
      assignedTo: rohan._id,
      resolvedAt: daysAgo(8),
      closedAt: daysAgo(7),
      createdAt: daysAgo(11),
      updatedAt: daysAgo(7)
    },
    {
      incidentCode: 'INC-1010',
      title: 'Prometheus scrape target down for notification-worker',
      description:
        'Metrics endpoint /metrics returns connection refused after port refactor in Helm chart.',
      category: 'Other',
      priority: 'Low',
      status: 'Open',
      affectedService: 'monitoring-prometheus',
      environment: 'Staging',
      reportedBy: priya._id,
      assignedTo: priya._id,
      createdAt: daysAgo(6),
      updatedAt: daysAgo(6)
    }
  ];

  const createdIncidents = await Incident.insertMany(
    incidentSpecs.map((item) => ({
      ...item,
      priorityWeight: { Critical: 4, High: 3, Medium: 2, Low: 1 }[item.priority]
    }))
  );

  await Comment.insertMany([
    {
      incidentId: createdIncidents[0]._id,
      userId: priya._id,
      message: 'Confirmed elevated 502s started right after ingress-nginx configmap update at 14:10 UTC.'
    },
    {
      incidentId: createdIncidents[0]._id,
      userId: admin._id,
      message: 'Approved emergency rollback of proxy-read-timeout tuning while we capture heap profiles.'
    },
    {
      incidentId: createdIncidents[2]._id,
      userId: rohan._id,
      message: 'Deployed Redis mutex fix to production canary; zero refresh collisions observed in 24h.'
    },
    {
      incidentId: createdIncidents[6]._id,
      userId: rohan._id,
      message: 'Heap snapshot points to unclosed Chromium page handles in batch export mode.'
    }
  ]);

  const auditEntries = createdIncidents.flatMap((inc) => {
    const entries = [
      {
        action: 'INCIDENT_CREATED',
        performedBy: inc.reportedBy,
        incidentId: inc._id,
        previousValue: null,
        newValue: { title: inc.title, priority: inc.priority, status: 'Open' },
        summary: `Incident ${inc.incidentCode} created`,
        timestamp: inc.createdAt
      }
    ];

    if (inc.assignedTo) {
      entries.push({
        action: 'INCIDENT_ASSIGNED',
        performedBy: admin._id,
        incidentId: inc._id,
        previousValue: 'Unassigned',
        newValue: 'Assigned developer',
        summary: `Assigned ${inc.incidentCode} to developer`,
        timestamp: inc.createdAt
      });
    }

    if (inc.status === 'In Progress') {
      entries.push({
        action: 'STATUS_CHANGED',
        performedBy: inc.assignedTo || admin._id,
        incidentId: inc._id,
        previousValue: 'Open',
        newValue: 'In Progress',
        summary: 'Status changed from Open to In Progress',
        timestamp: inc.updatedAt
      });
    }

    if (inc.status === 'Resolved' || inc.status === 'Closed') {
      entries.push({
        action: 'INCIDENT_RESOLVED',
        performedBy: inc.assignedTo || admin._id,
        incidentId: inc._id,
        previousValue: 'In Progress',
        newValue: 'Resolved',
        summary: 'Status changed from In Progress to Resolved',
        timestamp: inc.resolvedAt || inc.updatedAt
      });
    }

    if (inc.status === 'Closed') {
      entries.push({
        action: 'INCIDENT_CLOSED',
        performedBy: admin._id,
        incidentId: inc._id,
        previousValue: 'Resolved',
        newValue: 'Closed',
        summary: 'Status changed from Resolved to Closed',
        timestamp: inc.closedAt || inc.updatedAt
      });
    }

    return entries;
  });

  await AuditLog.insertMany(auditEntries);

  console.log('Seed completed successfully!');
  console.log('Demo Accounts (password for all: Password123!):');
  console.log('  ADMIN:     admin@clouddesk.dev');
  console.log('  DEVELOPER: priya@clouddesk.dev');
  console.log('  DEVELOPER: rohan@clouddesk.dev');
  console.log('  DEVELOPER: elena@clouddesk.dev');

  await disconnectDB();
};

seedDatabase().catch(async (error) => {
  console.error('Seed failed:', error);
  await disconnectDB();
  process.exit(1);
});
