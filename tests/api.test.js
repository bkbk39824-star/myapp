import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'school-life-test-'));
process.env.DATA_DIR = tmpDir;
delete process.env.DATA_FILE;

const { createApp } = await import('../server/app.js');

let server;
let base;

before(async () => {
  server = createApp().listen(0, '0.0.0.0');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    server.close();
    await once(server, 'close');
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function get(path) {
  const response = await fetch(`${base}${path}`);
  return { status: response.status, body: await response.json() };
}

async function send(method, path, body) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

test('فحص صحة الخادم', async () => {
  const { status, body } = await get('/api/health');
  assert.equal(status, 200);
  assert.equal(body.status, 'ok');
});

test('لوحة التحكم تعيد بيانات الطالب والإحصاءات', async () => {
  const { status, body } = await get('/api/overview');
  assert.equal(status, 200);
  assert.ok(body.student.name.length > 3);
  assert.ok(body.student.school.includes('مدرسة'));
  assert.equal(typeof body.stats.average, 'number');
  assert.equal(body.stats.attendanceTotal > 0, true);
  assert.ok(Array.isArray(body.today.lessons));
  assert.ok(Array.isArray(body.upcomingHomework));
  assert.ok(body.announcements.length > 0);
});

test('الجدول الدراسي يحتوي خمسة أيام وسبع حصص', async () => {
  const { status, body } = await get('/api/schedule');
  assert.equal(status, 200);
  assert.equal(body.days.length, 5);
  assert.equal(body.periods.length, 7);
  const lessons = body.days.flatMap((day) => day.lessons);
  assert.ok(lessons.length > 20);
  assert.ok(lessons.every((lesson) => lesson.subjectName && lesson.teacher));
});

test('إضافة واجب ثم تعليمه كمكتمل ثم حذفه', async () => {
  const subjects = await get('/api/subjects');
  const subjectId = subjects.body[0].id;

  const created = await send('POST', '/api/homework', {
    title: 'واجب اختبار آلي',
    subjectId,
    dueDate: '2026-12-01',
    description: 'وصف تجريبي',
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.done, false);
  assert.equal(created.body.subjectName, subjects.body[0].name);

  const toggled = await send('PATCH', `/api/homework/${created.body.id}`, { done: true });
  assert.equal(toggled.status, 200);
  assert.equal(toggled.body.done, true);

  const removed = await send('DELETE', `/api/homework/${created.body.id}`);
  assert.equal(removed.status, 200);

  const list = await get('/api/homework');
  assert.equal(list.body.some((item) => item.id === created.body.id), false);
});

test('رفض واجب بدون عنوان أو بتاريخ خاطئ', async () => {
  const subjects = await get('/api/subjects');
  const noTitle = await send('POST', '/api/homework', {
    title: '   ',
    subjectId: subjects.body[0].id,
    dueDate: '2026-12-01',
  });
  assert.equal(noTitle.status, 400);

  const badDate = await send('POST', '/api/homework', {
    title: 'واجب',
    subjectId: subjects.body[0].id,
    dueDate: '01/12/2026',
  });
  assert.equal(badDate.status, 400);
});

test('إضافة تقييم دراسي وتحديث المعدل', async () => {
  const subjects = await get('/api/subjects');
  const before = await get('/api/grades');
  const subjectId = subjects.body[0].id;

  const created = await send('POST', '/api/grades', {
    subjectId,
    title: 'تقييم آلي',
    score: 20,
    max: 20,
    date: '2026-11-29',
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.percent, 100);

  const after = await get('/api/grades');
  assert.equal(after.body.items.length, before.body.items.length + 1);
  assert.ok(after.body.overall >= before.body.overall);

  const removed = await send('DELETE', `/api/grades/${created.body.id}`);
  assert.equal(removed.status, 200);
});

test('رفض درجة تتجاوز الدرجة العظمى', async () => {
  const subjects = await get('/api/subjects');
  const result = await send('POST', '/api/grades', {
    subjectId: subjects.body[0].id,
    title: 'درجة خاطئة',
    score: 25,
    max: 20,
  });
  assert.equal(result.status, 400);
  assert.match(result.body.error, /الدرجة/);
});

test('تسجيل الحضور وتحديث نفس اليوم', async () => {
  const first = await send('POST', '/api/attendance', {
    date: '2026-11-28',
    status: 'present',
    note: '',
  });
  assert.equal(first.status, 201);

  const updated = await send('POST', '/api/attendance', {
    date: '2026-11-28',
    status: 'late',
    note: 'تأخر',
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.status, 'late');

  const invalid = await send('POST', '/api/attendance', { date: '2026-11-27', status: 'unknown' });
  assert.equal(invalid.status, 400);

  const list = await get('/api/attendance');
  assert.equal(list.body.records.filter((record) => record.date === '2026-11-28').length, 1);
  assert.ok(list.body.summary.rate > 0);
});

test('نشر إعلان مثبّت وحذفه', async () => {
  const created = await send('POST', '/api/announcements', {
    title: 'إعلان آلي',
    body: 'نص الإعلان التجريبي',
    author: 'اختبار',
    pinned: true,
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.pinned, true);

  const list = await get('/api/announcements');
  assert.equal(list.body[0].id, created.body.id);

  const empty = await send('POST', '/api/announcements', { title: 'بدون نص' });
  assert.equal(empty.status, 400);

  await send('DELETE', `/api/announcements/${created.body.id}`);
});

test('إضافة حدث ورفض تاريخ غير صحيح', async () => {
  const created = await send('POST', '/api/events', {
    title: 'حدث آلي',
    date: '2026-12-10',
    time: '09:00',
    place: 'قاعة الأنشطة',
    type: 'نشاط',
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.type, 'نشاط');

  const invalid = await send('POST', '/api/events', { title: 'حدث', date: 'غداً' });
  assert.equal(invalid.status, 400);

  await send('DELETE', `/api/events/${created.body.id}`);
});

test('الأندية التربوية: القائمة والانضمام والمغادرة والإنشاء والحذف', async () => {
  const list = await get('/api/clubs');
  assert.equal(list.status, 200);
  assert.ok(list.body.items.length >= 5);
  assert.equal(list.body.summary.total, list.body.items.length);
  assert.ok(list.body.items.every((club) => club.dayName && typeof club.fillRate === 'number'));

  const target = list.body.items.find((club) => !club.joined && club.spotsLeft > 0);
  assert.ok(target, 'يجب أن يوجد ناد متاح للانضمام');
  const before = target.members;

  const joined = await send('PATCH', `/api/clubs/${target.id}`, { joined: true });
  assert.equal(joined.status, 200);
  assert.equal(joined.body.joined, true);
  assert.equal(joined.body.members, before + 1);
  assert.equal(joined.body.spotsLeft, target.spotsLeft - 1);

  const left = await send('PATCH', `/api/clubs/${target.id}`, { joined: false });
  assert.equal(left.status, 200);
  assert.equal(left.body.joined, false);
  assert.equal(left.body.members, before);

  const full = list.body.items.find((club) => !club.joined && club.spotsLeft === 0);
  if (full) {
    const rejected = await send('PATCH', `/api/clubs/${full.id}`, { joined: true });
    assert.equal(rejected.status, 400);
    assert.equal(rejected.body.error, 'اكتمل العدد المسموح في هذا النادي');
  }

  const created = await send('POST', '/api/clubs', { name: 'نادي آلي', category: 'علمي', capacity: 12 });
  assert.equal(created.status, 201);
  assert.equal(created.body.members, 0);

  const noName = await send('POST', '/api/clubs', { name: '   ' });
  assert.equal(noName.status, 400);

  const removed = await send('DELETE', `/api/clubs/${created.body.id}`);
  assert.equal(removed.status, 200);
});

test('برنامج الأنشطة الموازية: التسجيل والإضافة ورفض تاريخ خاطئ', async () => {
  const list = await get('/api/activities');
  assert.equal(list.status, 200);
  assert.ok(list.body.items.length >= 5);
  assert.ok(list.body.items.every((item) => item.clubName && item.dayName));
  assert.equal(list.body.summary.total, list.body.items.length);

  const target = list.body.items.find((item) => !item.registered);
  const registered = await send('PATCH', `/api/activities/${target.id}`, { registered: true });
  assert.equal(registered.status, 200);
  assert.equal(registered.body.registered, true);
  await send('PATCH', `/api/activities/${target.id}`, { registered: false });

  const clubs = await get('/api/clubs');
  const created = await send('POST', '/api/activities', {
    title: 'نشاط آلي',
    date: '2026-12-20',
    time: '10:00',
    place: 'قاعة الأنشطة',
    clubId: clubs.body.items[0].id,
  });
  assert.equal(created.status, 201);

  const after = await get('/api/activities');
  const found = after.body.items.find((item) => item.id === created.body.id);
  assert.ok(found);
  assert.equal(found.clubName, clubs.body.items[0].name);

  const invalid = await send('POST', '/api/activities', { title: 'نشاط', date: 'غداً' });
  assert.equal(invalid.status, 400);

  const removed = await send('DELETE', `/api/activities/${created.body.id}`);
  assert.equal(removed.status, 200);
});

test('المسارات غير المعروفة تعيد 404 بصيغة JSON', async () => {
  const result = await get('/api/unknown');
  assert.equal(result.status, 404);
  assert.ok(result.body.error);
});
