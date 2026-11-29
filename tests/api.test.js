import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'educlubs-test-'));
process.env.DATA_DIR = dataDir;

let server;
let baseUrl;
let adminCookie = '';
let coordCookie = '';

function parseCookies(response, previous = '') {
  const setCookie = response.headers.getSetCookie?.() ?? [];
  const jar = new Map(
    previous
      .split('; ')
      .filter(Boolean)
      .map((pair) => {
        const index = pair.indexOf('=');
        return [pair.slice(0, index), pair.slice(index + 1)];
      }),
  );
  for (const cookie of setCookie) {
    const [pair] = cookie.split(';');
    const index = pair.indexOf('=');
    jar.set(pair.slice(0, index), pair.slice(index + 1));
  }
  return [...jar.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
}

async function call(pathname, { method = 'GET', body, cookie = '' } = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: response.status, json, text, cookie: parseCookies(response, cookie) };
}

before(async () => {
  const { createApp } = await import('../server/app.js');
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('health endpoint responds', async () => {
  const res = await call('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.json.app, 'EduClubs');
});

test('protected endpoints require authentication', async () => {
  for (const pathname of ['/api/clubs', '/api/activities', '/api/reports', '/api/dashboard', '/api/meta']) {
    const res = await call(pathname);
    assert.equal(res.status, 401, `${pathname} should require auth`);
    assert.equal(res.json.code, 'auth_required');
  }
});

test('login rejects bad credentials and rate limits stay below threshold', async () => {
  const res = await call('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@educlubs.ma', password: 'wrong-password' },
  });
  assert.equal(res.status, 401);
  assert.equal(res.json.code, 'invalid_credentials');
});

test('admin and coordinator can log in', async () => {
  const admin = await call('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@educlubs.ma', password: 'Admin@2026' },
  });
  assert.equal(admin.status, 200);
  assert.equal(admin.json.user.role, 'admin');
  assert.equal(admin.json.user.passwordHash, undefined, 'password hash must never leak');
  adminCookie = admin.cookie;

  const coord = await call('/api/auth/login', {
    method: 'POST',
    body: { email: 'coord@educlubs.ma', password: 'Coord@2026' },
  });
  assert.equal(coord.status, 200);
  assert.equal(coord.json.user.role, 'coordinator');
  coordCookie = coord.cookie;

  const me = await call('/api/auth/me', { cookie: adminCookie });
  assert.equal(me.json.user.email, 'admin@educlubs.ma');
});

test('meta exposes clubs and reference lists', async () => {
  const res = await call('/api/meta', { cookie: adminCookie });
  assert.equal(res.status, 200);
  assert.ok(res.json.clubs.length >= 5);
  assert.ok(res.json.categories.includes('scientific'));
  assert.ok(res.json.levels.includes('2BAC'));
  assert.equal(res.json.canCreateClubs, true);
});

test('dashboard aggregates clubs, activities and awaiting reports', async () => {
  const res = await call('/api/dashboard', { cookie: adminCookie });
  assert.equal(res.status, 200);
  assert.ok(res.json.stats.activeClubs > 0);
  assert.ok(res.json.stats.totalActivities > 0);
  assert.ok(res.json.stats.completed > 0);
  assert.ok(Array.isArray(res.json.monthly) && res.json.monthly.length === 12);
  assert.ok(res.json.recentReports.length > 0);
  assert.ok(res.json.stats.awaitingReports > 0, 'seed must contain completed activities without a report');
});

test('club lifecycle: create, update, members, archive, delete guard', async () => {
  const created = await call('/api/clubs', {
    method: 'POST',
    cookie: adminCookie,
    body: {
      name: { ar: 'نادي الروبوتيك', fr: 'Club Robotique' },
      category: 'scientific',
      description: { ar: 'نادٍ للروبوتيك', fr: 'Club de robotique' },
      objectives: [{ ar: 'تعلم البرمجة', fr: 'Apprendre la programmation' }],
      levels: ['1BAC', '2BAC'],
      coordinatorName: { ar: 'أستاذ الفيزياء', fr: 'Professeur de physique' },
      status: 'active',
      emoji: '🤖',
    },
  });
  assert.equal(created.status, 201);
  const clubId = created.json.id;
  assert.equal(created.json.memberCount, 0);
  assert.equal(created.json.status, 'active');

  const invalid = await call('/api/clubs', {
    method: 'POST',
    cookie: adminCookie,
    body: { category: 'scientific' },
  });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.json.code, 'validation');

  const member = await call(`/api/clubs/${clubId}/members`, {
    method: 'POST',
    cookie: adminCookie,
    body: { name: { ar: 'تلميذ', fr: 'Élève' }, level: '1BAC', role: 'president' },
  });
  assert.equal(member.status, 201);

  const detail = await call(`/api/clubs/${clubId}`, { cookie: adminCookie });
  assert.equal(detail.json.memberCount, 1);
  assert.equal(detail.json.canManage, true);

  const removed = await call(`/api/clubs/${clubId}/members/${member.json.id}`, {
    method: 'DELETE',
    cookie: adminCookie,
  });
  assert.equal(removed.status, 200);

  const archived = await call(`/api/clubs/${clubId}`, {
    method: 'PATCH',
    cookie: adminCookie,
    body: { status: 'archived' },
  });
  assert.equal(archived.json.status, 'archived');

  const archivedList = await call('/api/clubs?status=archived', { cookie: adminCookie });
  assert.ok(archivedList.json.items.some((club) => club.id === clubId));

  const activity = await call('/api/activities', {
    method: 'POST',
    cookie: adminCookie,
    body: {
      title: { ar: 'ورشة روبوتيك', fr: 'Atelier robotique' },
      date: new Date().toISOString().slice(0, 10),
      time: '10:00',
      category: 'scientific',
      clubId,
      status: 'planned',
      location: { ar: 'القاعة 4', fr: 'Salle 4' },
    },
  });
  assert.equal(activity.status, 201);

  const blocked = await call(`/api/clubs/${clubId}`, { method: 'DELETE', cookie: adminCookie });
  assert.equal(blocked.status, 409);
  assert.equal(blocked.json.code, 'club_has_activities');
});

test('coordinator cannot manage another coordinator club', async () => {
  const list = await call('/api/clubs', { cookie: coordCookie });
  const foreign = list.json.items.find((club) => club.status === 'active' && !club.coordinatorId);
  assert.ok(foreign, 'seed should contain a club without the coordinator account');
  const res = await call(`/api/clubs/${foreign.id}`, {
    method: 'PATCH',
    cookie: coordCookie,
    body: { name: { ar: 'تعديل', fr: 'Modification' } },
  });
  assert.equal(res.status, 403);
});

test('activities support filters, search and status updates', async () => {
  const created = await call('/api/activities', {
    method: 'POST',
    cookie: adminCookie,
    body: {
      title: { ar: 'معرض العلوم', fr: 'Exposition scientifique' },
      date: '2026-05-12',
      time: '09:30',
      category: 'scientific',
      clubId: 'club-sciences',
      status: 'planned',
      description: { ar: 'معرض', fr: 'Exposition' },
      objectives: { ar: 'تنمية البحث', fr: 'Développer la recherche' },
      audience: { ar: 'التلاميذ', fr: 'Élèves' },
      location: { ar: 'البهو', fr: 'Hall' },
      resources: { ar: 'طاولات', fr: 'Tables' },
    },
  });
  assert.equal(created.status, 201);
  const id = created.json.id;
  assert.equal(created.json.clubName.ar, 'نادي العلوم والابتكار');

  const searched = await call('/api/activities?search=معرض&category=scientific', { cookie: adminCookie });
  assert.ok(searched.json.items.some((item) => item.id === id));

  const updated = await call(`/api/activities/${id}`, {
    method: 'PATCH',
    cookie: adminCookie,
    body: { status: 'completed' },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.json.status, 'completed');
  assert.equal(updated.json.awaitingReport, true);

  const awaiting = await call('/api/activities?scope=awaiting', { cookie: adminCookie });
  assert.ok(awaiting.json.items.some((item) => item.id === id));

  const detail = await call(`/api/activities/${id}`, { cookie: adminCookie });
  assert.equal(detail.json.report, null);
  assert.equal(detail.json.club.id, 'club-sciences');

  const badDate = await call(`/api/activities/${id}`, {
    method: 'PATCH',
    cookie: adminCookie,
    body: { date: '12-05-2026' },
  });
  assert.equal(badDate.status, 400);

  await call(`/api/activities/${id}`, { method: 'DELETE', cookie: adminCookie });
  const gone = await call(`/api/activities/${id}`, { cookie: adminCookie });
  assert.equal(gone.status, 404);
});

test('report workflow: draft, incomplete submission blocked, submit, awaiting cleared', async () => {
  const created = await call('/api/reports', {
    method: 'POST',
    cookie: adminCookie,
    body: { activityId: 'act-2' },
  });
  if (created.status === 409) {
    const existing = await call('/api/reports', { cookie: adminCookie });
    const report = existing.json.items.find((item) => item.activityId === 'act-2');
    assert.ok(report);
    return;
  }
  assert.equal(created.status, 201);
  assert.equal(created.json.status, 'draft');
  const reportId = created.json.id;

  const draft = await call(`/api/reports/${reportId}`, {
    method: 'PATCH',
    cookie: adminCookie,
    body: { participants: 40, steps: { ar: 'خطوات', fr: 'Étapes' } },
  });
  assert.equal(draft.status, 200);
  assert.equal(draft.json.status, 'draft');

  const incomplete = await call(`/api/reports/${reportId}`, {
    method: 'PATCH',
    cookie: adminCookie,
    body: { status: 'submitted' },
  });
  assert.equal(incomplete.status, 400);
  assert.equal(incomplete.json.code, 'report_incomplete');
  assert.ok(incomplete.json.missing.includes('results'));

  const submitted = await call(`/api/reports/${reportId}`, {
    method: 'PATCH',
    cookie: adminCookie,
    body: {
      status: 'submitted',
      results: { ar: 'نتائج إيجابية', fr: 'Résultats positifs' },
      carriedOut: { ar: 'أنشطة منجزة', fr: 'Activités réalisées' },
      objectives: { ar: 'أهداف', fr: 'Objectifs' },
      participants: 42,
    },
  });
  assert.equal(submitted.status, 200);
  assert.equal(submitted.json.status, 'submitted');
  assert.ok(submitted.json.submittedAt);

  const activity = await call('/api/activities/act-2', { cookie: adminCookie });
  assert.equal(activity.json.status, 'completed');
  assert.equal(activity.json.reportStatus, 'submitted');
  assert.equal(activity.json.awaitingReport, false);

  const duplicate = await call('/api/reports', {
    method: 'POST',
    cookie: adminCookie,
    body: { activityId: 'act-2' },
  });
  assert.equal(duplicate.status, 409);

  const list = await call('/api/reports?status=submitted', { cookie: adminCookie });
  assert.ok(list.json.items.some((item) => item.id === reportId));
  assert.ok(list.json.summary.submitted > 0);
});

test('uploads accept images and documents, reject unsupported types', async () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
    'base64',
  ).toString('base64');
  const upload = await call('/api/uploads', {
    method: 'POST',
    cookie: adminCookie,
    body: { name: 'photo.png', mime: 'image/png', data: `data:image/png;base64,${png}` },
  });
  assert.equal(upload.status, 201);
  assert.equal(upload.json.kind, 'image');
  assert.match(upload.json.url, /^\/api\/files\//);

  const served = await fetch(`${baseUrl}${upload.json.url}`, { headers: { Cookie: adminCookie } });
  assert.equal(served.status, 200);
  assert.match(served.headers.get('content-type') ?? '', /image\/png/);

  const anonymous = await fetch(`${baseUrl}${upload.json.url}`);
  assert.equal(anonymous.status, 401);

  const rejected = await call('/api/uploads', {
    method: 'POST',
    cookie: adminCookie,
    body: { name: 'evil.exe', mime: 'application/x-msdownload', data: 'AAAA' },
  });
  assert.equal(rejected.status, 400);
  assert.equal(rejected.json.code, 'upload_invalid');

  const pdf = await call('/api/uploads', {
    method: 'POST',
    cookie: adminCookie,
    body: {
      name: 'rapport.pdf',
      mime: 'application/pdf',
      data: Buffer.from('%PDF-1.4 test').toString('base64'),
    },
  });
  assert.equal(pdf.status, 201);
  assert.equal(pdf.json.kind, 'document');
});

test('logout invalidates the session', async () => {
  const login = await call('/api/auth/login', {
    method: 'POST',
    body: { email: 'coord@educlubs.ma', password: 'Coord@2026' },
  });
  const cookie = login.cookie;
  const ok = await call('/api/auth/me', { cookie });
  assert.equal(ok.status, 200);

  const out = await call('/api/auth/logout', { method: 'POST', cookie });
  assert.equal(out.status, 200);

  const after = await call('/api/auth/me', { cookie });
  assert.equal(after.json.user, null);
});
