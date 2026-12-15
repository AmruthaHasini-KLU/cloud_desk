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

  test('allows profile updates and password changes while rejecting invalid current password', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Profile Dev',
      email: 'profile@clouddesk.dev',
      password: 'Password123!'
    });
    const token = regRes.body.data.token;

    const profileRes = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Profile Updated', department: 'SRE' });

    expect(profileRes.statusCode).toBe(200);
    expect(profileRes.body.data.user.name).toBe('Profile Updated');
    expect(profileRes.body.data.user.department).toBe('SRE');

    const wrongPwRes = await request(app)
      .put('/api/auth/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'WrongPassword!', newPassword: 'NewPassword123!' });

    expect(wrongPwRes.statusCode).toBe(400);

    const changePwRes = await request(app)
      .put('/api/auth/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'Password123!', newPassword: 'NewPassword123!' });

    expect(changePwRes.statusCode).toBe(200);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'profile@clouddesk.dev',
      password: 'NewPassword123!'
    });
    expect(loginRes.statusCode).toBe(200);
  });

  test('blocks deactivated users on login and protected routes with 403', async () => {
    const user = await User.create({
      name: 'Inactive User',
      email: 'inactive@clouddesk.dev',
      password: 'Password123!',
      isActive: false
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'inactive@clouddesk.dev',
      password: 'Password123!'
    });
    expect(loginRes.statusCode).toBe(403);

    const token = jwt.sign(
      { id: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.statusCode).toBe(403);
  });

  test('returns 400 for malformed JSON payloads and 403 for disallowed CORS origins', async () => {
    const malformedRes = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "bad"');

    expect(malformedRes.statusCode).toBe(400);
    expect(malformedRes.body.success).toBe(false);
    expect(malformedRes.body.message).toMatch(/invalid json/i);

    const corsRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example.com');

    expect(corsRes.statusCode).toBe(403);
    expect(corsRes.body.success).toBe(false);
  });
});
