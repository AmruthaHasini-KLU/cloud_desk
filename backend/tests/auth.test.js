const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { User } = require('../src/models/User');

describe('Authentication & Authorization API', () => {
  test('registers a new developer and never exposes password hash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Maya Patel',
      email: 'maya@clouddesk.dev',
      password: 'Password123!',
      role: 'ADMIN' // Attempted privilege escalation must be ignored
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('maya@clouddesk.dev');
    expect(res.body.data.user.role).toBe('DEVELOPER');
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('rejects duplicate email registration with 409', async () => {
    await User.create({
      name: 'Existing User',
      email: 'dup@clouddesk.dev',
      password: 'Password123!'
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate User',
      email: 'dup@clouddesk.dev',
      password: 'Password123!'
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('logs in with valid credentials and returns JWT token', async () => {
    await User.create({
      name: 'Admin Ops',
      email: 'admin@clouddesk.dev',
      password: 'Password123!',
      role: 'ADMIN'
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@clouddesk.dev',
      password: 'Password123!'
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe('ADMIN');
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('rejects invalid credentials with 401', async () => {
    await User.create({
      name: 'Admin Ops',
      email: 'admin@clouddesk.dev',
      password: 'Password123!',
      role: 'ADMIN'
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@clouddesk.dev',
      password: 'WrongPassword!'
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('protects routes against missing, invalid, and expired tokens', async () => {
    const missingRes = await request(app).get('/api/auth/me');
    expect(missingRes.statusCode).toBe(401);

    const invalidRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalidRes.statusCode).toBe(401);

    const user = await User.create({
      name: 'Expired User',
      email: 'expired@clouddesk.dev',
      password: 'Password123!'
    });

    const expiredToken = jwt.sign(
      { id: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '-10s' }
    );

    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredRes.statusCode).toBe(401);
    expect(expiredRes.body.message).toMatch(/expired/i);
  });

  test('enforces ADMIN role on user management endpoints', async () => {
    const devRes = await request(app).post('/api/auth/register').send({
      name: 'Dev One',
      email: 'dev1@clouddesk.dev',
      password: 'Password123!'
    });

    const forbiddenRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${devRes.body.data.token}`);

    expect(forbiddenRes.statusCode).toBe(403);
    expect(forbiddenRes.body.success).toBe(false);
  });
});
