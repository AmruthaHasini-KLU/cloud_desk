const request = require('supertest');
const app = require('../src/app');
const { User } = require('../src/models/User');
const authService = require('../src/services/authService');

const createUserWithToken = async ({ name, email, role = 'DEVELOPER' }) => {
  const user = await User.create({
    name,
    email,
    password: 'Password123!',
    role
  });
  const token = authService.signToken(user);
  return { user, token };
};

describe('Incidents, Comments & Audit API', () => {
  test('creates, retrieves, updates, transitions, comments on, and audits an incident', async () => {
    const admin = await createUserWithToken({
      name: 'Admin User',
      email: 'admin@clouddesk.dev',
      role: 'ADMIN'
    });
    const devA = await createUserWithToken({
      name: 'Dev Alpha',
      email: 'deva@clouddesk.dev',
      role: 'DEVELOPER'
    });
    const devB = await createUserWithToken({
      name: 'Dev Beta',
      email: 'devb@clouddesk.dev',
      role: 'DEVELOPER'
    });

    // Create incident as admin
    const createRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        title: 'API gateway latency spike',
        description: 'Response p99 jumped above 2500ms after traffic shift.',
        category: 'Infrastructure',
        priority: 'High',
        affectedService: 'edge-gateway',
        environment: 'Production',
        assignedTo: devA.user._id.toString()
      });

    expect(createRes.statusCode).toBe(201);
    const incidentId = createRes.body.data.incident._id;
    expect(createRes.body.data.incident.status).toBe('Open');
    expect(createRes.body.data.incident.assignedTo._id).toBe(devA.user._id.toString());

    // Dev A can retrieve assigned incident; Dev B cannot (403)
    const devAGet = await request(app)
      .get(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${devA.token}`);
    expect(devAGet.statusCode).toBe(200);

    const devBGet = await request(app)
      .get(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${devB.token}`);
    expect(devBGet.statusCode).toBe(403);

    // Dev A updates permitted field
    const updateRes = await request(app)
      .put(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${devA.token}`)
      .send({ affectedService: 'edge-gateway-v2' });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.data.incident.affectedService).toBe('edge-gateway-v2');

    // Invalid status transition Open -> Closed must be rejected
    const invalidTransition = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ status: 'Closed' });
    expect(invalidTransition.statusCode).toBe(400);
    expect(invalidTransition.body.success).toBe(false);

    // Valid transitions: Open -> In Progress -> Resolved (by assigned Dev A) -> Closed (by Admin)
    const inProgressRes = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${devA.token}`)
      .send({ status: 'In Progress' });
    expect(inProgressRes.statusCode).toBe(200);
    expect(inProgressRes.body.data.incident.status).toBe('In Progress');

    const resolvedRes = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${devA.token}`)
      .send({ status: 'Resolved', resolutionNotes: 'Scaled gateway replicas' });
    expect(resolvedRes.statusCode).toBe(200);
    expect(resolvedRes.body.data.incident.status).toBe('Resolved');
    expect(resolvedRes.body.data.incident.resolvedAt).toBeTruthy();

    // Developer cannot close resolved incident
    const devCloseAttempt = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${devA.token}`)
      .send({ status: 'Closed' });
    expect(devCloseAttempt.statusCode).toBe(403);

    // Admin closes resolved incident
    const closeRes = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ status: 'Closed' });
    expect(closeRes.statusCode).toBe(200);
    expect(closeRes.body.data.incident.status).toBe('Closed');
    expect(closeRes.body.data.incident.closedAt).toBeTruthy();

    // Comments: Dev A can comment, empty comment rejected, Dev B blocked
    const emptyComment = await request(app)
      .post(`/api/incidents/${incidentId}/comments`)
      .set('Authorization', `Bearer ${devA.token}`)
      .send({ message: '   ' });
    expect(emptyComment.statusCode).toBe(400);

    const validComment = await request(app)
      .post(`/api/incidents/${incidentId}/comments`)
      .set('Authorization', `Bearer ${devA.token}`)
      .send({ message: 'Verified latency normalized after scaling.' });
    expect(validComment.statusCode).toBe(201);
    expect(validComment.body.data.comment.userId.name).toBe('Dev Alpha');

    const devBComment = await request(app)
      .post(`/api/incidents/${incidentId}/comments`)
      .set('Authorization', `Bearer ${devB.token}`)
      .send({ message: 'Unauthorized comment' });
    expect(devBComment.statusCode).toBe(403);

    // Audit history accessible to Admin, forbidden to Developer
    const devAudit = await request(app)
      .get(`/api/incidents/${incidentId}/audit`)
      .set('Authorization', `Bearer ${devA.token}`);
    expect(devAudit.statusCode).toBe(403);

    const adminAudit = await request(app)
      .get(`/api/incidents/${incidentId}/audit`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminAudit.statusCode).toBe(200);
    expect(adminAudit.body.data.auditLogs.length).toBeGreaterThanOrEqual(5);
  });

  test('returns 400 on invalid MongoDB ObjectId', async () => {
    const admin = await createUserWithToken({
      name: 'Admin User',
      email: 'admin2@clouddesk.dev',
      role: 'ADMIN'
    });

    const res = await request(app)
      .get('/api/incidents/not-a-valid-object-id')
      .set('Authorization', `Bearer ${admin.token}`);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('supports search, filtering, sorting, and pagination', async () => {
    const admin = await createUserWithToken({
      name: 'Admin Filter',
      email: 'admin-filter@clouddesk.dev',
      role: 'ADMIN'
    });

    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        title: 'Redis cache timeout',
        description: 'Session cache nodes timing out in eu-west.',
        category: 'Database',
        priority: 'Low',
        affectedService: 'redis-cluster',
        environment: 'Staging'
      });

    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        title: 'Auth database outage',
        description: 'Primary MongoDB shard unreachable for auth service.',
        category: 'Database',
        priority: 'Critical',
        affectedService: 'auth-db',
        environment: 'Production'
      });

    const filtered = await request(app)
      .get('/api/incidents?category=Database&priority=Critical&sortBy=priority&sortOrder=desc&page=1&limit=5')
      .set('Authorization', `Bearer ${admin.token}`);

    expect(filtered.statusCode).toBe(200);
    expect(filtered.body.data.incidents).toHaveLength(1);
    expect(filtered.body.data.incidents[0].title).toBe('Auth database outage');
    expect(filtered.body.meta.total).toBe(1);

    const unassigned = await request(app)
      .get('/api/incidents?assignedTo=unassigned')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(unassigned.statusCode).toBe(200);
    expect(unassigned.body.data.incidents).toHaveLength(2);
  });

  test('enforces role boundaries on creation assignment, priority edits, closed edits, and cascading delete', async () => {
    const admin = await createUserWithToken({
      name: 'Admin Ops',
      email: 'admin-ops@clouddesk.dev',
      role: 'ADMIN'
    });
    const dev = await createUserWithToken({
      name: 'Dev Reporter',
      email: 'dev-reporter@clouddesk.dev',
      role: 'DEVELOPER'
    });

    const devAssignCreate = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${dev.token}`)
      .send({
        title: 'Unauthorized assignment on create',
        description: 'Developer should not be able to assign during creation.',
        category: 'Application',
        priority: 'Medium',
        affectedService: 'billing-api',
        assignedTo: dev.user._id.toString()
      });
    expect(devAssignCreate.statusCode).toBe(403);

    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${dev.token}`)
      .send({
        title: 'Queue worker stalled',
        description: 'Background job worker stopped consuming SQS messages.',
        category: 'Application',
        priority: 'Medium',
        affectedService: 'job-worker'
      });
    expect(created.statusCode).toBe(201);
    const incidentId = created.body.data.incident._id;

    const devPriorityEdit = await request(app)
      .put(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ priority: 'Critical' });
    expect(devPriorityEdit.statusCode).toBe(403);

    await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ status: 'In Progress' });
    await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ status: 'Resolved' });
    await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ status: 'Closed' });

    const devEditClosed = await request(app)
      .put(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ title: 'Should fail on closed' });
    expect(devEditClosed.statusCode).toBe(403);

    const devReopenClosed = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ status: 'In Progress' });
    expect(devReopenClosed.statusCode).toBe(403);

    const adminReopen = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ status: 'In Progress' });
    expect(adminReopen.statusCode).toBe(200);
    expect(adminReopen.body.data.incident.closedAt).toBeNull();

    await request(app)
      .post(`/api/incidents/${incidentId}/comments`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ message: 'Comment before delete' });

    const devDelete = await request(app)
      .delete(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${dev.token}`);
    expect(devDelete.statusCode).toBe(403);

    const adminDelete = await request(app)
      .delete(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminDelete.statusCode).toBe(200);

    const afterDelete = await request(app)
      .get(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(afterDelete.statusCode).toBe(404);
  });
});
