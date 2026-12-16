import request from 'supertest';
import { describe, it, expect } from '@jest/globals';
import app from '../app.js';

describe('Health & Auth API', () => {
  it('GET /api/health returns 200 ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/ returns 404 for unmatched root API path', async () => {
    const res = await request(app).get('/api/');
    expect(res.statusCode).toBe(404);
  });

  it('POST /api/auth/register creates a resident user and returns JWT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'resident@test.com',
        password: 'Password123',
        display_name: 'Resident User',
      });
    expect(res.statusCode).toBe(201);
    expect(res.body.user).toMatchObject({
      email: 'resident@test.com',
      display_name: 'Resident User',
      role: 'resident',
    });
    expect(res.body.token).toBeTruthy();
  });

  it('POST /api/auth/register rejects invalid payload with 422', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'not-an-email',
        password: '123',
        display_name: 'A',
      });
    expect(res.statusCode).toBe(422);
    expect(res.body.fields).toBeDefined();
  });

  it('POST /api/auth/register rejects duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send({
      email: 'dup@test.com',
      password: 'Password123',
      display_name: 'First User',
    });
    const res = await request(app).post('/api/auth/register').send({
      email: 'dup@test.com',
      password: 'Password123',
      display_name: 'Second User',
    });
    expect(res.statusCode).toBe(409);
  });

  it('POST /api/auth/login authenticates valid user and rejects wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      email: 'login@test.com',
      password: 'Password123',
      display_name: 'Login User',
    });

    const bad = await request(app).post('/api/auth/login').send({
      email: 'login@test.com',
      password: 'WrongPassword',
    });
    expect(bad.statusCode).toBe(401);

    const ok = await request(app).post('/api/auth/login').send({
      email: 'login@test.com',
      password: 'Password123',
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.body.token).toBeTruthy();
  });

  it('GET /api/auth/me returns user with valid Bearer token and 401 without', async () => {
    const noTok = await request(app).get('/api/auth/me');
    expect(noTok.statusCode).toBe(401);

    const reg = await request(app).post('/api/auth/register').send({
      email: 'me@test.com',
      password: 'Password123',
      display_name: 'Me User',
    });
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.user.email).toBe('me@test.com');
  });
});
