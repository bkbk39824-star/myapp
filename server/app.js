import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { getDb, saveDb } from './store.js';
import { DAY_NAMES, PERIODS, toISODate } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '..', 'dist');

const ATTENDANCE_STATUSES = ['present', 'absent', 'late', 'excused'];

function todayISO() {
  return toISODate(new Date());
}

function num(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function cleanText(value, max = 500) {
  return String(value ?? '').trim().slice(0, max);
}

function subjectMap(db) {
  return new Map(db.subjects.map((subject) => [subject.id, subject]));
}

function withSubject(item, subjects) {
  const subject = subjects.get(item.subjectId);
  return {
    ...item,
    subjectName: subject?.name ?? 'مادة غير معروفة',
    teacher: subject?.teacher ?? '',
    color: subject?.color ?? '#64748b',
    room: subject?.room ?? '',
  };
}

function homeworkWithSubject(db, item) {
  return withSubject(item, subjectMap(db));
}

function gradePercent(score, max) {
  if (!max) return 0;
  return Math.round((score / max) * 1000) / 10;
}

function buildOverview(db) {
  const subjects = subjectMap(db);
  const today = new Date();
  const dayIndex = today.getDay();
  const todayLessons = db.schedule
    .filter((lesson) => lesson.day === dayIndex)
    .sort((a, b) => a.period - b.period)
    .map((lesson) => ({
      ...lesson,
      ...withSubject(lesson, subjects),
      start: PERIODS.find((p) => p.period === lesson.period)?.start ?? '',
      end: PERIODS.find((p) => p.period === lesson.period)?.end ?? '',
    }));

  const totalScore = db.grades.reduce((sum, grade) => sum + num(grade.score), 0);
  const totalMax = db.grades.reduce((sum, grade) => sum + num(grade.max), 0);
  const average = totalMax ? Math.round((totalScore / totalMax) * 1000) / 10 : 0;

  const attendanceTotal = db.attendance.length;
  const present = db.attendance.filter((a) => a.status === 'present').length;
  const late = db.attendance.filter((a) => a.status === 'late').length;
  const absent = db.attendance.filter((a) => a.status === 'absent').length;
  const excused = db.attendance.filter((a) => a.status === 'excused').length;
  const attendanceRate = attendanceTotal
    ? Math.round(((present + late) / attendanceTotal) * 1000) / 10
    : 0;

  const pendingHomework = db.homework
    .filter((item) => !item.done)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map((item) => homeworkWithSubject(db, item));

  const upcomingEvents = db.events
    .filter((event) => event.date >= todayISO())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);

  const announcements = [...db.announcements]
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return String(b.createdAt).localeCompare(String(a.createdAt));
    })
    .slice(0, 3);

  return {
    student: db.student,
    today: {
      date: todayISO(),
      dayName: DAY_NAMES[dayIndex] ?? '',
      lessons: todayLessons,
    },
    stats: {
      subjects: db.subjects.length,
      homeworkPending: db.homework.filter((item) => !item.done).length,
      homeworkDone: db.homework.filter((item) => item.done).length,
      average,
      attendanceRate,
      present,
      late,
      absent,
      excused,
      attendanceTotal,
      eventsUpcoming: db.events.filter((event) => event.date >= todayISO()).length,
      clubsTotal: db.clubs.length,
      clubsJoined: db.clubs.filter((club) => club.joined).length,
      activitiesUpcoming: db.activities.filter((activity) => activity.date >= todayISO()).length,
      activitiesRegistered: db.activities.filter((activity) => activity.registered).length,
    },
    upcomingHomework: pendingHomework.slice(0, 4),
    upcomingEvents,
    announcements,
  };
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', app: 'الحياة المدرسية', time: new Date().toISOString() });
  });

  app.get('/api/overview', (req, res) => {
    res.json(buildOverview(getDb()));
  });

  app.get('/api/subjects', (req, res) => {
    res.json(getDb().subjects);
  });

  app.get('/api/schedule', (req, res) => {
    const db = getDb();
    const subjects = subjectMap(db);
    const days = [0, 1, 2, 3, 4].map((index) => ({
      index,
      name: DAY_NAMES[index],
      lessons: db.schedule
        .filter((lesson) => lesson.day === index)
        .sort((a, b) => a.period - b.period)
        .map((lesson) => ({ ...lesson, ...withSubject(lesson, subjects) })),
    }));
    res.json({ periods: PERIODS, days, todayIndex: new Date().getDay() });
  });

  app.get('/api/homework', (req, res) => {
    const db = getDb();
    const items = [...db.homework]
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .map((item) => homeworkWithSubject(db, item));
    res.json(items);
  });

  app.post('/api/homework', (req, res) => {
    const db = getDb();
    const title = cleanText(req.body?.title, 200);
    const subjectId = cleanText(req.body?.subjectId, 100);
    const dueDate = cleanText(req.body?.dueDate, 20);
    if (!title) return res.status(400).json({ error: 'عنوان الواجب مطلوب' });
    if (!db.subjects.some((subject) => subject.id === subjectId)) {
      return res.status(400).json({ error: 'المادة الدراسية غير صحيحة' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      return res.status(400).json({ error: 'تاريخ التسليم مطلوب بصيغة صحيحة' });
    }
    const item = {
      id: randomUUID(),
      subjectId,
      title,
      description: cleanText(req.body?.description, 800),
      dueDate,
      done: false,
      createdAt: new Date().toISOString(),
    };
    db.homework.push(item);
    saveDb();
    res.status(201).json(homeworkWithSubject(db, item));
  });

  app.patch('/api/homework/:id', (req, res) => {
    const db = getDb();
    const item = db.homework.find((entry) => entry.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'الواجب غير موجود' });
    if (typeof req.body?.done === 'boolean') item.done = req.body.done;
    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      item.title = cleanText(req.body.title, 200);
    }
    saveDb();
    res.json(homeworkWithSubject(db, item));
  });

  app.delete('/api/homework/:id', (req, res) => {
    const db = getDb();
    const index = db.homework.findIndex((entry) => entry.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'الواجب غير موجود' });
    db.homework.splice(index, 1);
    saveDb();
    res.json({ ok: true });
  });

  app.get('/api/grades', (req, res) => {
    const db = getDb();
    const subjects = subjectMap(db);
    const items = [...db.grades]
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .map((grade) => ({ ...withSubject(grade, subjects), percent: gradePercent(num(grade.score), num(grade.max)) }));

    const bySubject = db.subjects
      .map((subject) => {
        const subjectGrades = items.filter((grade) => grade.subjectId === subject.id);
        const score = subjectGrades.reduce((sum, grade) => sum + num(grade.score), 0);
        const max = subjectGrades.reduce((sum, grade) => sum + num(grade.max), 0);
        return {
          subjectId: subject.id,
          subjectName: subject.name,
          teacher: subject.teacher,
          color: subject.color,
          count: subjectGrades.length,
          average: max ? Math.round((score / max) * 1000) / 10 : 0,
        };
      })
      .filter((entry) => entry.count > 0)
      .sort((a, b) => b.average - a.average);

    const totalScore = db.grades.reduce((sum, grade) => sum + num(grade.score), 0);
    const totalMax = db.grades.reduce((sum, grade) => sum + num(grade.max), 0);

    res.json({
      items,
      bySubject,
      overall: totalMax ? Math.round((totalScore / totalMax) * 1000) / 10 : 0,
      totalScore: Math.round(totalScore * 10) / 10,
      totalMax: Math.round(totalMax * 10) / 10,
    });
  });

  app.post('/api/grades', (req, res) => {
    const db = getDb();
    const subjectId = cleanText(req.body?.subjectId, 100);
    const title = cleanText(req.body?.title, 200);
    const score = Number(req.body?.score);
    const max = Number(req.body?.max);
    const date = cleanText(req.body?.date, 20) || todayISO();
    if (!db.subjects.some((subject) => subject.id === subjectId)) {
      return res.status(400).json({ error: 'المادة الدراسية غير صحيحة' });
    }
    if (!title) return res.status(400).json({ error: 'اسم التقييم مطلوب' });
    if (!Number.isFinite(score) || score < 0) return res.status(400).json({ error: 'الدرجة غير صحيحة' });
    if (!Number.isFinite(max) || max <= 0) return res.status(400).json({ error: 'الدرجة العظمى غير صحيحة' });
    if (score > max) return res.status(400).json({ error: 'الدرجة لا يمكن أن تتجاوز الدرجة العظمى' });
    const grade = { id: randomUUID(), subjectId, title, score, max, date };
    db.grades.push(grade);
    saveDb();
    res.status(201).json({ ...grade, percent: gradePercent(score, max) });
  });

  app.delete('/api/grades/:id', (req, res) => {
    const db = getDb();
    const index = db.grades.findIndex((entry) => entry.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'التقييم غير موجود' });
    db.grades.splice(index, 1);
    saveDb();
    res.json({ ok: true });
  });

  app.get('/api/attendance', (req, res) => {
    const db = getDb();
    const records = [...db.attendance].sort((a, b) => b.date.localeCompare(a.date));
    const count = (status) => records.filter((record) => record.status === status).length;
    const present = count('present');
    const late = count('late');
    const absent = count('absent');
    const excused = count('excused');
    const total = records.length;
    res.json({
      records,
      summary: {
        total,
        present,
        late,
        absent,
        excused,
        rate: total ? Math.round(((present + late) / total) * 1000) / 10 : 0,
      },
      statuses: ATTENDANCE_STATUSES,
    });
  });

  app.post('/api/attendance', (req, res) => {
    const db = getDb();
    const date = cleanText(req.body?.date, 20) || todayISO();
    const status = cleanText(req.body?.status, 20);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'التاريخ غير صحيح' });
    }
    if (!ATTENDANCE_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'حالة الحضور غير صحيحة' });
    }
    const existing = db.attendance.find((record) => record.date === date);
    if (existing) {
      existing.status = status;
      existing.note = cleanText(req.body?.note, 300);
      saveDb();
      return res.json(existing);
    }
    const record = { id: randomUUID(), date, status, note: cleanText(req.body?.note, 300) };
    db.attendance.push(record);
    saveDb();
    res.status(201).json(record);
  });

  app.delete('/api/attendance/:id', (req, res) => {
    const db = getDb();
    const index = db.attendance.findIndex((entry) => entry.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'السجل غير موجود' });
    db.attendance.splice(index, 1);
    saveDb();
    res.json({ ok: true });
  });

  app.get('/api/announcements', (req, res) => {
    const items = [...getDb().announcements].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
    res.json(items);
  });

  app.post('/api/announcements', (req, res) => {
    const db = getDb();
    const title = cleanText(req.body?.title, 200);
    const body = cleanText(req.body?.body, 2000);
    if (!title) return res.status(400).json({ error: 'عنوان الإعلان مطلوب' });
    if (!body) return res.status(400).json({ error: 'نص الإعلان مطلوب' });
    const announcement = {
      id: randomUUID(),
      title,
      body,
      author: cleanText(req.body?.author, 120) || db.student?.school || 'إدارة المدرسة',
      pinned: Boolean(req.body?.pinned),
      createdAt: new Date().toISOString(),
    };
    db.announcements.unshift(announcement);
    saveDb();
    res.status(201).json(announcement);
  });

  app.delete('/api/announcements/:id', (req, res) => {
    const db = getDb();
    const index = db.announcements.findIndex((entry) => entry.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'الإعلان غير موجود' });
    db.announcements.splice(index, 1);
    saveDb();
    res.json({ ok: true });
  });

  app.get('/api/events', (req, res) => {
    const items = [...getDb().events].sort((a, b) => a.date.localeCompare(b.date));
    res.json(items);
  });

  app.post('/api/events', (req, res) => {
    const db = getDb();
    const title = cleanText(req.body?.title, 200);
    const date = cleanText(req.body?.date, 20);
    if (!title) return res.status(400).json({ error: 'عنوان الحدث مطلوب' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'تاريخ الحدث مطلوب بصيغة صحيحة' });
    }
    const event = {
      id: randomUUID(),
      title,
      date,
      time: cleanText(req.body?.time, 10) || '08:00',
      place: cleanText(req.body?.place, 120),
      type: cleanText(req.body?.type, 40) || 'نشاط',
    };
    db.events.push(event);
    saveDb();
    res.status(201).json(event);
  });

  app.delete('/api/events/:id', (req, res) => {
    const db = getDb();
    const index = db.events.findIndex((entry) => entry.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'الحدث غير موجود' });
    db.events.splice(index, 1);
    saveDb();
    res.json({ ok: true });
  });

  app.get('/api/clubs', (req, res) => {
    const db = getDb();
    const items = [...db.clubs]
      .sort((a, b) => Number(Boolean(b.joined)) - Number(Boolean(a.joined)) || String(a.name).localeCompare(String(b.name), 'ar'))
      .map((club) => ({
        ...club,
        spotsLeft: Math.max(0, num(club.capacity) - num(club.members)),
        fillRate: num(club.capacity) ? Math.round((num(club.members) / num(club.capacity)) * 100) : 0,
        dayName: DAY_NAMES[num(club.day)] ?? '',
      }));
    res.json({
      items,
      summary: {
        total: db.clubs.length,
        joined: db.clubs.filter((club) => club.joined).length,
        members: db.clubs.reduce((sum, club) => sum + num(club.members), 0),
        categories: [...new Set(db.clubs.map((club) => club.category))],
      },
    });
  });

  app.post('/api/clubs', (req, res) => {
    const db = getDb();
    const name = cleanText(req.body?.name, 120);
    if (!name) return res.status(400).json({ error: 'اسم النادي مطلوب' });
    const capacity = Math.round(num(req.body?.capacity, 30));
    if (!Number.isFinite(capacity) || capacity <= 0) {
      return res.status(400).json({ error: 'عدد المقاعد غير صحيح' });
    }
    const club = {
      id: randomUUID(),
      name,
      category: cleanText(req.body?.category, 40) || 'عام',
      supervisor: cleanText(req.body?.supervisor, 120) || db.student?.advisor || 'مشرف النادي',
      description: cleanText(req.body?.description, 800),
      day: Math.min(6, Math.max(0, Math.round(num(req.body?.day, 1)))),
      time: cleanText(req.body?.time, 10) || '12:15',
      room: cleanText(req.body?.room, 120),
      members: 0,
      capacity,
      joined: Boolean(req.body?.joined),
      color: cleanText(req.body?.color, 20) || '#4f6df5',
    };
    db.clubs.push(club);
    saveDb();
    res.status(201).json(club);
  });

  app.patch('/api/clubs/:id', (req, res) => {
    const db = getDb();
    const club = db.clubs.find((entry) => entry.id === req.params.id);
    if (!club) return res.status(404).json({ error: 'النادي غير موجود' });
    if (typeof req.body?.joined === 'boolean' && req.body.joined !== club.joined) {
      if (req.body.joined && num(club.members) >= num(club.capacity)) {
        return res.status(400).json({ error: 'اكتمل العدد المسموح في هذا النادي' });
      }
      club.joined = req.body.joined;
      club.members = Math.max(0, num(club.members) + (club.joined ? 1 : -1));
    }
    saveDb();
    res.json({
      ...club,
      spotsLeft: Math.max(0, num(club.capacity) - num(club.members)),
      fillRate: num(club.capacity) ? Math.round((num(club.members) / num(club.capacity)) * 100) : 0,
      dayName: DAY_NAMES[num(club.day)] ?? '',
    });
  });

  app.delete('/api/clubs/:id', (req, res) => {
    const db = getDb();
    const index = db.clubs.findIndex((entry) => entry.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'النادي غير موجود' });
    db.clubs.splice(index, 1);
    db.activities.forEach((activity) => {
      if (activity.clubId === req.params.id) activity.clubId = null;
    });
    saveDb();
    res.json({ ok: true });
  });

  app.get('/api/activities', (req, res) => {
    const db = getDb();
    const clubs = new Map(db.clubs.map((club) => [club.id, club]));
    const items = [...db.activities]
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .map((activity) => {
        const club = clubs.get(activity.clubId);
        return {
          ...activity,
          clubName: club?.name ?? 'نشاط مدرسي',
          color: club?.color ?? '#4f6df5',
          dayName: DAY_NAMES[new Date(`${activity.date}T12:00:00`).getDay()] ?? '',
        };
      });
    const today = todayISO();
    res.json({
      items,
      summary: {
        total: items.length,
        registered: items.filter((item) => item.registered).length,
        upcoming: items.filter((item) => item.date >= today).length,
        clubs: new Set(items.map((item) => item.clubId).filter(Boolean)).size,
      },
    });
  });

  app.post('/api/activities', (req, res) => {
    const db = getDb();
    const title = cleanText(req.body?.title, 200);
    const date = cleanText(req.body?.date, 20);
    if (!title) return res.status(400).json({ error: 'عنوان النشاط مطلوب' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'تاريخ النشاط مطلوب بصيغة صحيحة' });
    }
    const clubId = cleanText(req.body?.clubId, 100);
    if (clubId && !db.clubs.some((club) => club.id === clubId)) {
      return res.status(400).json({ error: 'النادي غير موجود' });
    }
    const activity = {
      id: randomUUID(),
      title,
      clubId: clubId || null,
      category: cleanText(req.body?.category, 40) || 'نشاط',
      description: cleanText(req.body?.description, 800),
      date,
      time: cleanText(req.body?.time, 10) || '08:00',
      place: cleanText(req.body?.place, 120),
      audience: cleanText(req.body?.audience, 120) || 'جميع الطلاب',
      registered: Boolean(req.body?.registered),
    };
    db.activities.push(activity);
    saveDb();
    res.status(201).json(activity);
  });

  app.patch('/api/activities/:id', (req, res) => {
    const db = getDb();
    const activity = db.activities.find((entry) => entry.id === req.params.id);
    if (!activity) return res.status(404).json({ error: 'النشاط غير موجود' });
    if (typeof req.body?.registered === 'boolean') activity.registered = req.body.registered;
    saveDb();
    res.json(activity);
  });

  app.delete('/api/activities/:id', (req, res) => {
    const db = getDb();
    const index = db.activities.findIndex((entry) => entry.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'النشاط غير موجود' });
    db.activities.splice(index, 1);
    saveDb();
    res.json({ ok: true });
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'المسار غير موجود' });
  });

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error('خطأ في الخادم:', err.message);
    res.status(500).json({ error: 'حدث خطأ غير متوقع في الخادم' });
  });

  return app;
}
