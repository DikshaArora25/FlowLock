import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import dotenv from 'dotenv';
dotenv.config();

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/flowlock_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'flowlock_test_secret_min_32_chars_key';

import app from '../app.js';
import connectDB, { disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Task from '../models/Task.js';
import Activity from '../models/Activity.js';

let server;
let baseUrl;
let tokenA = '';
let tokenB = '';
let userAId = '';
let userBId = '';

const USER_A = {
  name: 'Workspace Owner A',
  email: `task-test-a-${Date.now()}@flowlock.test`,
  password: 'Password123!',
  role: 'Software Engineer'
};

const USER_B = {
  name: 'Workspace Owner B',
  email: `task-test-b-${Date.now()}@flowlock.test`,
  password: 'Password123!',
  role: 'Backend Engineer'
};

const authHeaders = (token) => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${token}`
});

describe('FlowLock Express Backend API Tests', () => {
  before(async () => {
    await connectDB();

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://localhost:${port}`;
        console.log(`[Test Suite] Test server running on ${baseUrl}`);
        resolve();
      });
    });

    const signupA = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(USER_A)
    });
    assert.equal(signupA.status, 201);
    const bodyA = await signupA.json();
    tokenA = bodyA.token;
    userAId = bodyA.user.id;

    const signupB = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(USER_B)
    });
    assert.equal(signupB.status, 201);
    const bodyB = await signupB.json();
    tokenB = bodyB.token;
    userBId = bodyB.user.id;
  });

  after(async () => {
    const userIds = [userAId, userBId].filter(Boolean);
    if (userIds.length > 0) {
      await Task.deleteMany({ userId: { $in: userIds } });
      await Activity.deleteMany({ userId: { $in: userIds } });
      await User.deleteMany({ _id: { $in: userIds } });
    }

    if (server) {
      await new Promise(resolve => server.close(resolve));
    }
    await disconnectDB();
  });

  test('1. Health Endpoint Check (GET /api/health)', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);

    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.status, 'OK');
    assert.equal(body.database.connected, true);
  });

  test('1b. Unauthenticated Task & Activity Requests Are Rejected (401)', async () => {
    const tasksRes = await fetch(`${baseUrl}/api/tasks`);
    assert.equal(tasksRes.status, 401);

    const activityRes = await fetch(`${baseUrl}/api/activity`);
    assert.equal(activityRes.status, 401);
  });

  test('2. Newly Registered User Receives Independent Seeded Tasks (GET /api/tasks)', async () => {
    const res = await fetch(`${baseUrl}/api/tasks`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.equal(res.status, 200);

    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.tasks));
    assert.ok(body.tasks.length >= 10, 'Expected at least 10 demo tasks');

    const task7 = body.tasks.find(t => t.id === 'task-7');
    assert.ok(task7, 'task-7 should exist');
    assert.equal(task7.locked, true, 'task-7 should be locked');
  });

  test('3. Fetch Single Task By ID (GET /api/tasks/:id)', async () => {
    const res = await fetch(`${baseUrl}/api/tasks/task-1`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.equal(res.status, 200);

    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.id, 'task-1');
    assert.equal(body.data.title, 'Project Requirements & Planning');
  });

  test('4. Fetch Non-Existent Task Returns 404 (GET /api/tasks/:id)', async () => {
    const res = await fetch(`${baseUrl}/api/tasks/non-existent-task-9999`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.equal(res.status, 404);

    const body = await res.json();
    assert.equal(body.success, false);
    assert.ok(body.message.includes('not found'));
  });

  test('5. Reject Task Creation With Missing Title (POST /api/tasks)', async () => {
    const res = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: authHeaders(tokenA),
      body: JSON.stringify({ title: '', status: 'Todo' })
    });
    assert.equal(res.status, 400);

    const body = await res.json();
    assert.equal(body.success, false);
    assert.ok(body.message.includes('title is required'));
  });

  test('6. Reject Task Creation With Invalid Dependency Reference (POST /api/tasks)', async () => {
    const res = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: authHeaders(tokenA),
      body: JSON.stringify({
        title: 'Task with ghost dependency',
        status: 'Todo',
        dependsOn: ['fake-non-existent-id']
      })
    });
    assert.equal(res.status, 400);

    const body = await res.json();
    assert.equal(body.success, false);
    assert.ok(body.message.includes('Invalid dependency reference'));
  });

  test('7. Successfully Create a Valid Task (POST /api/tasks)', async () => {
    const testTaskId = `task-test-${Date.now()}`;
    const res = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: authHeaders(tokenA),
      body: JSON.stringify({
        id: testTaskId,
        title: 'Automated Integration Test Task',
        description: 'Verifying end-to-end task creation via API',
        status: 'Todo',
        priority: 'High',
        assignee: 'Tester',
        dependsOn: ['task-1']
      })
    });
    assert.equal(res.status, 201);

    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.id, testTaskId);
    assert.equal(body.data.locked, false);
  });

  test('8. Anti-Cheat: Reject Moving Locked Task to In Progress (PATCH /api/tasks/:id)', async () => {
    const res = await fetch(`${baseUrl}/api/tasks/task-7`, {
      method: 'PATCH',
      headers: authHeaders(tokenA),
      body: JSON.stringify({ status: 'In Progress' })
    });
    assert.equal(res.status, 400);

    const body = await res.json();
    assert.equal(body.success, false);
    assert.ok(body.message.includes('is locked') || body.message.includes('blocking dependencies'));
  });

  test('9. Circular Dependency: Reject Self-Dependency (PATCH /api/tasks/:id)', async () => {
    const res = await fetch(`${baseUrl}/api/tasks/task-2`, {
      method: 'PATCH',
      headers: authHeaders(tokenA),
      body: JSON.stringify({ dependsOn: ['task-2'] })
    });
    assert.equal(res.status, 400);

    const body = await res.json();
    assert.equal(body.success, false);
    assert.ok(body.message.includes('cannot depend on itself'));
  });

  test('10. Circular Dependency: Reject Cycle Chain (PATCH /api/tasks/:id)', async () => {
    const res = await fetch(`${baseUrl}/api/tasks/task-1`, {
      method: 'PATCH',
      headers: authHeaders(tokenA),
      body: JSON.stringify({ dependsOn: ['task-2'] })
    });
    assert.equal(res.status, 400);

    const body = await res.json();
    assert.equal(body.success, false);
    assert.ok(body.message.includes('Circular dependency detected'));
  });

  test('11. Delete Guard: Require Confirmation When Deleting Dependency (DELETE /api/tasks/:id)', async () => {
    const deleteRes = await fetch(`${baseUrl}/api/tasks/task-1`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.equal(deleteRes.status, 409);

    const body = await deleteRes.json();
    assert.equal(body.success, false);
    assert.equal(body.requiresConfirmation, true);
    assert.ok(body.dependentCount > 0);
  });

  test('12. Force Delete Task & Clean Up References (DELETE /api/tasks/:id?force=true)', async () => {
    const parentId = `task-del-parent-${Date.now()}`;
    const childId = `task-del-child-${Date.now()}`;

    await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: authHeaders(tokenA),
      body: JSON.stringify({ id: parentId, title: 'Temporary Parent' })
    });

    await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: authHeaders(tokenA),
      body: JSON.stringify({ id: childId, title: 'Temporary Child', dependsOn: [parentId] })
    });

    const delRes = await fetch(`${baseUrl}/api/tasks/${parentId}?force=true`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.equal(delRes.status, 200);

    const childRes = await fetch(`${baseUrl}/api/tasks/${childId}`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    const childBody = await childRes.json();
    assert.ok(!childBody.data.dependsOn.includes(parentId));

    await fetch(`${baseUrl}/api/tasks/${childId}?force=true`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` }
    });
  });

  test('13. Activity Log Tracking (GET /api/activity)', async () => {
    const res = await fetch(`${baseUrl}/api/activity`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.equal(res.status, 200);

    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.activities));
    assert.ok(body.activities.length > 0, 'Activity log should contain recorded events');
  });

  test('14. Reject Adding Incomplete Dependency To Task Already In Progress Or Done', async () => {
    // task-5 is In Progress; task-6 is Todo (incomplete). Adding task-6 as dependency of task-5 must fail.
    const res = await fetch(`${baseUrl}/api/tasks/task-5`, {
      method: 'PATCH',
      headers: authHeaders(tokenA),
      body: JSON.stringify({ dependsOn: ['task-4', 'task-6'] })
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.ok(body.message.includes('locked') || body.message.includes('incomplete'));
  });

  test('15. Failed Import Leaves Existing User Tasks Unchanged', async () => {
    const beforeRes = await fetch(`${baseUrl}/api/tasks`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    const beforeCount = (await beforeRes.json()).tasks.length;

    // Import containing a cycle: imp-1 <-> imp-2
    const badImportRes = await fetch(`${baseUrl}/api/tasks/import`, {
      method: 'POST',
      headers: authHeaders(tokenA),
      body: JSON.stringify({
        tasks: [
          { id: 'imp-1', title: 'Cycle A', status: 'Todo', dependsOn: ['imp-2'] },
          { id: 'imp-2', title: 'Cycle B', status: 'Todo', dependsOn: ['imp-1'] }
        ]
      })
    });
    assert.equal(badImportRes.status, 400);
    const badBody = await badImportRes.json();
    assert.equal(badBody.success, false);
    assert.ok(badBody.message.includes('Circular dependency'));

    const afterRes = await fetch(`${baseUrl}/api/tasks`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    const afterCount = (await afterRes.json()).tasks.length;
    assert.equal(afterCount, beforeCount);
  });

  test('16. Multi-User Workspace & Activity Isolation', async () => {
    const secretTaskId = `usera-secret-${Date.now()}`;
    const createRes = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: authHeaders(tokenA),
      body: JSON.stringify({
        id: secretTaskId,
        title: 'User A Confidential Task',
        status: 'Todo',
        priority: 'High'
      })
    });
    assert.equal(createRes.status, 201);
    const createdTask = (await createRes.json()).data;

    // User B lists tasks -> sees their own seeded tasks, NOT User A's secret task
    const listB = await fetch(`${baseUrl}/api/tasks`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    assert.equal(listB.status, 200);
    const tasksB = (await listB.json()).tasks;
    assert.ok(tasksB.length >= 10, 'User B should have independent seeded demo tasks');
    assert.equal(tasksB.some(t => t.id === secretTaskId), false);

    // User B cannot fetch, update, or delete User A's task by custom id or Mongo _id
    const getByCustomId = await fetch(`${baseUrl}/api/tasks/${secretTaskId}`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    assert.equal(getByCustomId.status, 404);

    const getByObjectId = await fetch(`${baseUrl}/api/tasks/${createdTask._id}`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    assert.equal(getByObjectId.status, 404);

    const patchOther = await fetch(`${baseUrl}/api/tasks/${secretTaskId}`, {
      method: 'PATCH',
      headers: authHeaders(tokenB),
      body: JSON.stringify({ title: 'Hijacked' })
    });
    assert.equal(patchOther.status, 404);

    const deleteOther = await fetch(`${baseUrl}/api/tasks/${secretTaskId}?force=true`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    assert.equal(deleteOther.status, 404);

    // User B cannot depend on User A's task ID
    const crossDep = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: authHeaders(tokenB),
      body: JSON.stringify({
        title: 'Cross-tenant dep attempt',
        dependsOn: [secretTaskId]
      })
    });
    assert.equal(crossDep.status, 400);

    // User B's activity log does not show User A's task creation event, and clearing B's log preserves A's
    const actB = await fetch(`${baseUrl}/api/activity`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    const actBBody = await actB.json();
    assert.equal(actBBody.activities.some(a => a.text.includes('User A Confidential Task')), false);

    await fetch(`${baseUrl}/api/activity`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenB}` }
    });

    // User B resetting demo does not remove User A's secret task
    await fetch(`${baseUrl}/api/tasks/reset-demo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenB}` }
    });

    const verifyA = await fetch(`${baseUrl}/api/tasks/${secretTaskId}`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.equal(verifyA.status, 200);
    assert.equal((await verifyA.json()).data.title, 'User A Confidential Task');

    const verifyActA = await fetch(`${baseUrl}/api/activity`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.ok((await verifyActA.json()).activities.some(a => a.text.includes('User A Confidential Task')));
  });
});
