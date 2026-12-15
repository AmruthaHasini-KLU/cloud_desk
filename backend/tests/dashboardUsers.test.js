const request = require('supertest');
const app = require('../src/app');
const { User } = require('../src/models/User');
const authService = require('../src/services/authService');

describe('Dashboard Analytics & User Management API', () => {
  test('computes real MongoDB dashboard stats and analytics', async () => {
    const admin = await User.create({
      name: 'Admin Lead',
      email: 'lead@clouddesk.dev',
      password: 'Password123!',
      role: 'ADMIN'
    });
    const dev = await User.create({
      name: 'Assigned Dev',
      email: 'assigned@clouddesk.dev',
      password: 'Password123!',
      role: 'DEVELOPER'
    });

    const adminToken = authService.signToken(admin);

    const inc1 = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Critical firewall alert',
        description: 'Unexpected outbound traffic spike on perimeter firewall.',
        category: 'Security',
        priority: 'Critical',
        affectedService: 'waf-edge',
        environment: 'Production',
        assignedTo: dev._id.toString()
      });

    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Staging build slow',
        description: 'Vite bundler takes longer than normal on build agent.',
        category: 'Deployment',
        priority: 'Low',
        affectedService: 'ci-runner',
        environment: 'Staging'
      });

    const statsRes = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.data.totalIncidents).toBe(2);
    expect(statsRes.body.data.openIncidents).toBe(2);
    expect(statsRes.body.data.criticalIncidents).toBe(1);

    const analyticsRes = await request(app)
      .get('/api/dashboard/analytics')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(analyticsRes.statusCode).toBe(200);
    expect(analyticsRes.body.data.byPriority).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Critical', count: 1 }),
        expect.objectContaining({ name: 'Low', count: 1 })
      ])
    );
    expect(analyticsRes.body.data.trends).toHaveLength(14);

    const activityRes = await request(app)
      .get('/api/dashboard/recent-activity')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(activityRes.statusCode).toBe(200);
    expect(activityRes.body.data.activities.length).toBeGreaterThanOrEqual(2);

    // Health check endpoint
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.statusCode).toBe(200);
    expect(healthRes.body.data.database).toBe('connected');

    // Admin can update user role and list users
    const listUsersRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listUsersRes.statusCode).toBe(200);
    expect(listUsersRes.body.data.users).toHaveLength(2);

    const updateUserRes = await request(app)
      .put(`/api/users/${dev._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ department: 'Cloud Security' });
    expect(updateUserRes.statusCode).toBe(200);
    expect(updateUserRes.body.data.user.department).toBe('Cloud Security');

    // Assign incident works
    const assignRes = await request(app)
      .patch(`/api/incidents/${inc1.body.data.incident._id}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: null });
    expect(assignRes.statusCode).toBe(200);
    expect(assignRes.body.data.incident.assignedTo).toBeNull();
  });

  test('scopes developer dashboard data and protects admin self-modification or deletion', async () => {
    const admin = await User.create({
      name: 'Root Admin',
      email: 'root@clouddesk.dev',
      password: 'Password123!',
      role: 'ADMIN'
    });
    const devA = await User.create({
      name: 'Dev Scope A',
      email: 'deva-scope@clouddesk.dev',
      password: 'Password123!',
      role: 'DEVELOPER'
    });
    const devB = await User.create({
      name: 'Dev Scope B',
      email: 'devb-scope@clouddesk.dev',
      password: 'Password123!',
      role: 'DEVELOPER'
    });

    const adminToken = authService.signToken(admin);
    const devAToken = authService.signToken(devA);

    const incA = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Assigned to Dev A',
        description: 'Service alert assigned exclusively to Dev A.',
        category: 'Network',
        priority: 'High',
        affectedService: 'vpn-gw',
        assignedTo: devA._id.toString()
      });

    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Assigned to Dev B',
        description: 'Service alert assigned exclusively to Dev B.',
        category: 'Database',
        priority: 'Critical',
        affectedService: 'orders-db',
        assignedTo: devB._id.toString()
      });

    const devStats = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${devAToken}`);
    expect(devStats.statusCode).toBe(200);
    expect(devStats.body.data.totalIncidents).toBe(1);
    expect(devStats.body.data.assignedToMe).toBe(1);

    const selfDemote = await request(app)
      .put(`/api/users/${admin._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'DEVELOPER' });
    expect(selfDemote.statusCode).toBe(400);

    const selfDelete = await request(app)
      .delete(`/api/users/${admin._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(selfDelete.statusCode).toBe(400);

    const deleteDevA = await request(app)
      .delete(`/api/users/${devA._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteDevA.statusCode).toBe(200);

    const incAfterUserDelete = await request(app)
      .get(`/api/incidents/${incA.body.data.incident._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(incAfterUserDelete.statusCode).toBe(200);
    expect(incAfterUserDelete.body.data.incident.assignedTo).toBeNull();
  });
});
