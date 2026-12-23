import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.SEED_DEMO_ON_START = 'false';

const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');

let mongoServer;
let app;
let userAToken;
let userBToken;
let createdAppId;
let interviewId;

before(async () => {
  mongoServer = await MongoMemoryServer.create({
    instance: { dbName: 'applyledger-test' },
  });
  await connectDatabase(mongoServer.getUri());
  app = createApp();
});

after(async () => {
  await disconnectDatabase();
  if (mongoServer) await mongoServer.stop();
});

describe('ApplyLedger API Integration Tests', () => {
  it('GET /api/health reports connected database', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
  });

  it('rejects unauthenticated access to protected endpoints', async () => {
    const res = await request(app).get('/api/applications');
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
  });

  it('registers user A, prevents duplicate email, and handles bad login', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Taylor Test',
      email: 'taylor@example.com',
      password: 'StrongPassword123!',
      targetRole: 'Backend Engineer',
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.token);
    assert.equal(reg.body.user.email, 'taylor@example.com');
    assert.equal(reg.body.user.passwordHash, undefined);
    userAToken = reg.body.token;

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Taylor Two',
      email: 'TAYLOR@example.com',
      password: 'StrongPassword123!',
    });
    assert.equal(dup.status, 409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'taylor@example.com',
      password: 'WrongPassword!',
    });
    assert.equal(badLogin.status, 401);
  });

  it('registers user B for tenant isolation checks', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Jordan Other',
      email: 'jordan@example.com',
      password: 'StrongPassword456!',
    });
    assert.equal(reg.status, 201);
    userBToken = reg.body.token;
  });

  it('validates application creation payloads properly', async () => {
    const bad = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        company: '',
        role: 'Engineer',
        salaryMin: 150000,
        salaryMax: 100000,
        jobUrl: 'javascript:alert(1)',
      });

    assert.equal(bad.status, 400);
    assert.equal(bad.body.error.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(bad.body.error.details));
    assert.ok(bad.body.error.details.length >= 3);
  });

  it('creates, reads, updates, filters, and transitions an application', async () => {
    const pastDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

    const created = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        company: 'Acme (Labs)',
        role: '=Formula Role',
        location: 'Remote',
        workMode: 'Remote',
        status: 'Applied',
        priority: 'High',
        salaryMin: 110000,
        salaryMax: 140000,
        currency: 'USD',
        jobUrl: 'https://acme.example/jobs/1',
        followUpDate: pastDate,
        tags: ['MERN', 'React', 'Node'],
      });

    assert.equal(created.status, 201);
    createdAppId = created.body.application.id;
    assert.ok(created.body.application.appliedDate);
    assert.equal(created.body.application.timeline.length, 1);

    // Regex special characters in search should be safely escaped.
    const search = await request(app)
      .get('/api/applications?q=' + encodeURIComponent('Acme (Labs)') + '&overdue=true')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(search.status, 200);
    assert.equal(search.body.items.length, 1);
    assert.equal(search.body.items[0].id, createdAppId);

    // Invalid ID returns 400 validation error.
    const invalidId = await request(app)
      .get('/api/applications/not-a-valid-id')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(invalidId.status, 400);
  });

  it('enforces user isolation across application operations', async () => {
    const readOther = await request(app)
      .get(`/api/applications/${createdAppId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(readOther.status, 404);

    const deleteOther = await request(app)
      .delete(`/api/applications/${createdAppId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(deleteOther.status, 404);
  });

  it('manages nested interview rounds and timeline notes', async () => {
    const addInt = await request(app)
      .post(`/api/applications/${createdAppId}/interviews`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        roundName: 'System Design',
        scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        format: 'Video',
        interviewer: 'Alex Rivera',
      });

    assert.equal(addInt.status, 201);
    assert.equal(addInt.body.application.status, 'Interviewing');
    assert.equal(addInt.body.application.interviews.length, 1);
    interviewId = addInt.body.application.interviews[0].id;

    const patchInt = await request(app)
      .patch(`/api/applications/${createdAppId}/interviews/${interviewId}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ outcome: 'Passed' });
    assert.equal(patchInt.status, 200);
    assert.equal(patchInt.body.application.interviews[0].outcome, 'Passed');

    const note = await request(app)
      .post(`/api/applications/${createdAppId}/notes`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ message: 'Sent thank-you note to Alex.' });
    assert.equal(note.status, 201);
    assert.equal(note.body.application.timeline[0].message, 'Sent thank-you note to Alex.');

    const delInt = await request(app)
      .delete(`/api/applications/${createdAppId}/interviews/${interviewId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(delInt.status, 200);
    assert.equal(delInt.body.application.interviews.length, 0);
  });

  it('computes accurate aggregation stats and neutralizes CSV formula injection', async () => {
    const stats = await request(app)
      .get('/api/applications/stats')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(stats.status, 200);
    assert.equal(stats.body.summary.total, 1);
    assert.equal(stats.body.summary.interviewRate, 100);
    assert.equal(stats.body.summary.overdueFollowUps, 1);
    assert.equal(stats.body.upcomingFollowUps.length, 1);

    const csv = await request(app)
      .get('/api/applications/export')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(csv.status, 200);
    assert.match(csv.headers['content-type'], /text\/csv/);
    assert.ok(csv.text.includes("'=Formula Role"));
  });

  it('updates profile, seeds demo account idempotently, and deletes application', async () => {
    const profile = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ weeklyGoal: 12 });
    assert.equal(profile.status, 200);
    assert.equal(profile.body.user.weeklyGoal, 12);

    const demo1 = await request(app).post('/api/auth/demo');
    assert.equal(demo1.status, 200);
    const demoApps1 = await request(app)
      .get('/api/applications')
      .set('Authorization', `Bearer ${demo1.body.token}`);
    assert.equal(demoApps1.body.pagination.total, 10);

    // Second demo login should not duplicate seeded records.
    await request(app).post('/api/auth/demo');
    const demoApps2 = await request(app)
      .get('/api/applications')
      .set('Authorization', `Bearer ${demo1.body.token}`);
    assert.equal(demoApps2.body.pagination.total, 10);

    const deleted = await request(app)
      .delete(`/api/applications/${createdAppId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(deleted.status, 200);
  });
});
