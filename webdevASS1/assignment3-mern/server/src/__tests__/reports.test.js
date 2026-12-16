import request from 'supertest';
import { describe, it, expect, beforeEach } from '@jest/globals';
import app from '../app.js';
import { User } from '../models/User.js';
import { hashPassword } from '../utils/password.js';
import { signToken } from '../utils/jwt.js';

async function createUserAndToken(username, email, role, displayName) {
  const passwordHash = await hashPassword('Password123');
  const user = await User.create({ username, email, passwordHash, role, displayName });
  const token = signToken({ sub: user._id.toString(), email: user.email, role: user.role });
  return { user, token };
}

describe('Reports, Confirmations, History, Summary & Notices API', () => {
  let res1Token;
  let res2Token;
  let res3Token;
  let adminToken;

  beforeEach(async () => {
    ({ token: res1Token } = await createUserAndToken('resident1', 'r1@test.com', 'resident', 'Resident 1'));
    ({ token: res2Token } = await createUserAndToken('resident2', 'r2@test.com', 'resident', 'Resident 2'));
    ({ token: res3Token } = await createUserAndToken('resident3', 'r3@test.com', 'resident', 'Resident 3'));
    ({ token: adminToken } = await createUserAndToken('admin1', 'adm@test.com', 'admin', 'Admin User'));
  });

  const validPayload = (overrides = {}) => ({
    area: 'Block A',
    issue_type: 'no-water',
    description: 'Complete water outage across street 4 since morning.',
    contact: '03001234567',
    time_noticed: new Date(Date.now() - 600000).toISOString(),
    ...overrides,
  });

  it('rejects unauthenticated POST /api/reports with 401 and invalid input with 422', async () => {
    const unauth = await request(app).post('/api/reports').send(validPayload());
    expect(unauth.statusCode).toBe(401);

    const invalid = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${res1Token}`)
      .send({ area: 'Invalid Zone', issue_type: 'no-water', description: 'short', time_noticed: 'bad' });
    expect(invalid.statusCode).toBe(422);
    expect(invalid.body.fields).toHaveProperty('area');
    expect(invalid.body.fields).toHaveProperty('description');
  });

  it('creates a report with initial history and enforces 409 duplicate + merge/new', async () => {
    const create1 = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${res1Token}`)
      .send(validPayload());
    expect(create1.statusCode).toBe(201);
    expect(create1.body.report.history).toHaveLength(1);
    expect(create1.body.report.history[0].status).toBe('reported');

    const dup = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${res2Token}`)
      .send(validPayload());
    expect(dup.statusCode).toBe(409);
    expect(dup.body.duplicate.id).toBe(create1.body.report.id);

    const merged = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${res2Token}`)
      .send(validPayload({ onDuplicate: 'merge' }));
    expect(merged.statusCode).toBe(200);
    expect(merged.body.merged).toBe(true);
    expect(merged.body.report.report_count).toBe(2);

    const asNew = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${res2Token}`)
      .send(validPayload({ onDuplicate: 'new' }));
    expect(asNew.statusCode).toBe(201);
    expect(asNew.body.report.id).not.toBe(create1.body.report.id);
  });

  it('filters, searches safely (regex escaped), and computes /summary', async () => {
    await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${res1Token}`)
      .send(validPayload({ area: 'Block B', issue_type: 'low-pressure' }));

    const list = await request(app).get('/api/reports?area=Block+B&sort=newest');
    expect(list.statusCode).toBe(200);
    expect(list.body.reports).toHaveLength(1);

    const regexSearch = await request(app).get('/api/reports?q=.*%2B%3F%5B');
    expect(regexSearch.statusCode).toBe(200);
    expect(regexSearch.body.reports).toEqual([]);

    const summary = await request(app).get('/api/reports/summary');
    expect(summary.statusCode).toBe(200);
    expect(summary.body).toMatchObject({ total: 1, confirmed: 0, unverified: 1, resolved: 0, stale: 0 });
  });

  it('enforces ownership, contact privacy, and status transitions with history', async () => {
    const created = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${res1Token}`)
      .send(validPayload());
    const id = created.body.report.id;

    // Public GET hides contact
    const pub = await request(app).get(`/api/reports/${id}`);
    expect(pub.statusCode).toBe(200);
    expect(pub.body.contact).toBeUndefined();

    // Non-owner cannot edit or delete
    const otherEdit = await request(app)
      .put(`/api/reports/${id}`)
      .set('Authorization', `Bearer ${res2Token}`)
      .send({ description: 'Trying to hijack another resident report.' });
    expect(otherEdit.statusCode).toBe(403);

    const otherDel = await request(app)
      .delete(`/api/reports/${id}`)
      .set('Authorization', `Bearer ${res2Token}`);
    expect(otherDel.statusCode).toBe(403);

    // Owner can edit while reported
    const ownerEdit = await request(app)
      .put(`/api/reports/${id}`)
      .set('Authorization', `Bearer ${res1Token}`)
      .send({ description: 'Updated description by the original resident.' });
    expect(ownerEdit.statusCode).toBe(200);
    expect(ownerEdit.body.report.history.length).toBeGreaterThanOrEqual(2);

    // Resident cannot change status
    const resStatus = await request(app)
      .patch(`/api/reports/${id}`)
      .set('Authorization', `Bearer ${res1Token}`)
      .send({ status: 'verified' });
    expect(resStatus.statusCode).toBe(403);

    // Admin invalid transition (reported -> resolved directly) -> 409
    const badTrans = await request(app)
      .patch(`/api/reports/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'resolved' });
    expect(badTrans.statusCode).toBe(409);

    // Admin valid transition -> 200
    const okTrans = await request(app)
      .patch(`/api/reports/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'in-progress', reason: 'Crew dispatched' });
    expect(okTrans.statusCode).toBe(200);
    expect(okTrans.body.report.status).toBe('in-progress');

    // Resident can no longer delete once status !== 'reported'
    const lateDel = await request(app)
      .delete(`/api/reports/${id}`)
      .set('Authorization', `Bearer ${res1Token}`);
    expect(lateDel.statusCode).toBe(403);
  });

  it('auto-verifies at 3 confirmations and blocks double confirm with 409', async () => {
    const created = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${res1Token}`)
      .send(validPayload());
    const id = created.body.report.id;

    const c1 = await request(app)
      .post(`/api/reports/${id}/confirm`)
      .set('Authorization', `Bearer ${res2Token}`)
      .send({});
    expect(c1.statusCode).toBe(200);
    expect(c1.body.report_count).toBe(2);

    const dupC1 = await request(app)
      .post(`/api/reports/${id}/confirm`)
      .set('Authorization', `Bearer ${res2Token}`)
      .send({});
    expect(dupC1.statusCode).toBe(409);

    const c2 = await request(app)
      .post(`/api/reports/${id}/confirm`)
      .set('Authorization', `Bearer ${res3Token}`)
      .send({});
    expect(c2.statusCode).toBe(200);
    expect(c2.body.report_count).toBe(3);
    expect(c2.body.verified).toBe(true);
    expect(c2.body.status).toBe('verified');
  });

  it('enforces admin-only notices CRUD', async () => {
    const resPost = await request(app)
      .post('/api/notices')
      .set('Authorization', `Bearer ${res1Token}`)
      .send({ title: 'Test Notice', message: 'Should be forbidden for residents.' });
    expect(resPost.statusCode).toBe(403);

    const admPost = await request(app)
      .post('/api/notices')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Scheduled Maintenance', message: 'Water pressure reduced tonight.' });
    expect(admPost.statusCode).toBe(201);

    const list = await request(app).get('/api/notices');
    expect(list.statusCode).toBe(200);
    expect(list.body.notices).toHaveLength(1);

    const del = await request(app)
      .delete(`/api/notices/${admPost.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(del.statusCode).toBe(204);
  });
});
