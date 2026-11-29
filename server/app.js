import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { getDb, saveDb, uploadsDir } from './store.js';
import { schoolYear } from './seed.js';
import {
  cookieHeader,
  clearCookieHeader,
  createSession,
  destroySession,
  publicUser,
  readSessionToken,
  sessionUser,
  verifyPassword,
} from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '..', 'dist');

const CATEGORIES = ['cultural', 'scientific', 'environment', 'artistic', 'sport', 'citizenship'];
const ACTIVITY_STATUSES = ['planned', 'in_progress', 'completed', 'postponed', 'cancelled'];
const CLUB_STATUSES = ['active', 'archived'];
const LEVELS = ['1AC', '2AC', '3AC', 'TC', '1BAC', '2BAC'];
const MEETING_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const REPORT_STATUSES = ['draft', 'submitted'];
const ALLOWED_UPLOADS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'text/plain': 'txt',
};
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const FILE_PATTERN = /^[0-9a-f-]{36}\.(jpg|png|webp|gif|pdf|doc|docx|xls|xlsx|ppt|pptx|txt)$/;

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function cleanText(value, max = 2000) {
  return String(value ?? '').trim().slice(0, max);
}

function num(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function isDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? ''));
}

function isTime(value) {
  return /^\d{2}:\d{2}$/.test(String(value ?? ''));
}

/** نص قد يكون ثنائي اللغة {ar, fr} أو نصاً عادياً */
function localized(value, max = 2000) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return { ar: cleanText(value.ar, max), fr: cleanText(value.fr, max) };
  }
  return cleanText(value, max);
}

function localizedList(value, maxItems = 10, max = 400) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => localized(entry, max))
    .filter((entry) => (typeof entry === 'string' ? entry.length > 0 : entry.ar.length > 0 || entry.fr.length > 0))
    .slice(0, maxItems);
}

function hasText(value) {
  if (typeof value === 'string') return value.trim().length > 0;
  if (value && typeof value === 'object') return Boolean(cleanText(value.ar) || cleanText(value.fr));
  return false;
}

function textLength(value) {
  if (typeof value === 'string') return value.trim().length;
  if (value && typeof value === 'object') return Math.max(cleanText(value.ar).length, cleanText(value.fr).length);
  return 0;
}

function fail(res, status, code, message) {
  return res.status(status).json({ error: message, code });
}

function findClub(db, id) {
  return db.clubs.find((club) => club.id === id) ?? null;
}

function canManageClub(user, club) {
  if (!user || !club) return false;
  if (user.role === 'admin') return true;
  return Boolean(club.coordinatorId) && club.coordinatorId === user.id;
}

function canManageActivity(user, activity, db) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const club = findClub(db, activity?.clubId);
  return canManageClub(user, club);
}

function reportForActivity(db, activityId) {
  return db.reports.find((report) => report.activityId === activityId) ?? null;
}

function clubSummary(db, club) {
  const activities = db.activities.filter((activity) => activity.clubId === club.id);
  const activityIds = new Set(activities.map((activity) => activity.id));
  const reports = db.reports.filter((report) => activityIds.has(report.activityId));
  const today = todayISO();
  const upcoming = activities
    .filter((activity) => activity.date >= today && ['planned', 'in_progress', 'postponed'].includes(activity.status))
    .sort((a, b) => a.date.localeCompare(b.date));
  return {
    ...club,
    memberCount: club.members?.length ?? 0,
    activityCount: activities.length,
    completedCount: activities.filter((activity) => activity.status === 'completed').length,
    reportCount: reports.filter((report) => report.status === 'submitted').length,
    nextActivity: upcoming[0] ?? null,
  };
}

function enrichActivity(db, activity) {
  const club = findClub(db, activity.clubId);
  const report = reportForActivity(db, activity.id);
  return {
    ...activity,
    clubName: club?.name ?? null,
    clubColor: club?.color ?? '#2f6df0',
    clubEmoji: club?.emoji ?? '',
    reportId: report?.id ?? null,
    reportStatus: report?.status ?? null,
    awaitingReport: activity.status === 'completed' && report?.status !== 'submitted',
  };
}

function enrichReport(db, report) {
  const activity = db.activities.find((entry) => entry.id === report.activityId) ?? null;
  const club = activity ? findClub(db, activity.clubId) : null;
  return {
    ...report,
    activityTitle: activity?.title ?? null,
    activityDate: activity?.date ?? report.date,
    activityStatus: activity?.status ?? null,
    clubName: club?.name ?? null,
    clubColor: club?.color ?? '#2f6df0',
  };
}

function schoolYearMonths(year) {
  const startYear = Number(String(year).split('/')[0]);
  const months = [];
  for (let index = 0; index < 12; index += 1) {
    const month = ((8 + index) % 12) + 1;
    const calendarYear = index < 4 ? startYear : startYear + 1;
    months.push(`${calendarYear}-${String(month).padStart(2, '0')}`);
  }
  return months;
}

function buildDashboard(db, year) {
  const today = todayISO();
  const months = schoolYearMonths(year);
  const activeClubs = db.clubs.filter((club) => club.status === 'active');
  const activities = db.activities;
  const completed = activities.filter((activity) => activity.status === 'completed');
  const awaiting = completed
    .filter((activity) => reportForActivity(db, activity.id)?.status !== 'submitted')
    .map((activity) => enrichActivity(db, activity))
    .sort((a, b) => b.date.localeCompare(a.date));
  const upcoming = activities
    .filter((activity) => activity.date >= today && ['planned', 'in_progress', 'postponed'].includes(activity.status))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((activity) => enrichActivity(db, activity));
  const submitted = db.reports.filter((report) => report.status === 'submitted');

  const monthly = months.map((key) => {
    const inMonth = activities.filter((activity) => String(activity.date).startsWith(key));
    return {
      month: key,
      total: inMonth.length,
      completed: inMonth.filter((activity) => activity.status === 'completed').length,
      planned: inMonth.filter((activity) => activity.status === 'planned').length,
    };
  });

  const statusBreakdown = ACTIVITY_STATUSES.map((status) => ({
    status,
    count: activities.filter((activity) => activity.status === status).length,
  }));

  const categoryBreakdown = CATEGORIES.map((category) => ({
    category,
    count: activities.filter((activity) => activity.category === category).length,
  })).filter((entry) => entry.count > 0);

  const clubStats = db.clubs
    .map((club) => {
      const clubActivities = activities.filter((activity) => activity.clubId === club.id);
      const clubReports = submitted.filter((report) =>
        clubActivities.some((activity) => activity.id === report.activityId),
      );
      return {
        id: club.id,
        name: club.name,
        color: club.color,
        emoji: club.emoji,
        status: club.status,
        activities: clubActivities.length,
        completed: clubActivities.filter((activity) => activity.status === 'completed').length,
        members: club.members?.length ?? 0,
        reports: clubReports.length,
      };
    })
    .sort((a, b) => b.activities - a.activities);

  const recentReports = [...db.reports]
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .slice(0, 5)
    .map((report) => enrichReport(db, report));

  return {
    year,
    today,
    settings: db.settings,
    stats: {
      activeClubs: activeClubs.length,
      archivedClubs: db.clubs.length - activeClubs.length,
      totalClubs: db.clubs.length,
      members: db.clubs.reduce((sum, club) => sum + (club.members?.length ?? 0), 0),
      totalActivities: activities.length,
      planned: activities.filter((activity) => activity.status === 'planned').length,
      inProgress: activities.filter((activity) => activity.status === 'in_progress').length,
      completed: completed.length,
      postponed: activities.filter((activity) => activity.status === 'postponed').length,
      cancelled: activities.filter((activity) => activity.status === 'cancelled').length,
      upcoming: upcoming.length,
      awaitingReports: awaiting.length,
      reportsSubmitted: submitted.length,
      reportsDraft: db.reports.filter((report) => report.status === 'draft').length,
      participants: submitted.reduce((sum, report) => sum + num(report.participants), 0),
      reportRate: completed.length ? Math.round((submitted.length / completed.length) * 100) : 0,
    },
    monthly,
    statusBreakdown,
    categoryBreakdown,
    clubStats,
    recentReports,
    awaiting,
    upcoming: upcoming.slice(0, 6),
  };
}

function decodeUpload(body) {
  const mime = cleanText(body?.mime, 120).toLowerCase();
  const extension = ALLOWED_UPLOADS[mime];
  if (!extension) return { error: 'unsupported_type' };
  let raw = cleanText(body?.data, 40 * 1024 * 1024);
  const commaIndex = raw.indexOf('base64,');
  if (commaIndex !== -1) raw = raw.slice(commaIndex + 7);
  if (!raw) return { error: 'empty_file' };
  let buffer;
  try {
    buffer = Buffer.from(raw, 'base64');
  } catch {
    return { error: 'invalid_base64' };
  }
  if (!buffer.length) return { error: 'empty_file' };
  if (buffer.length > MAX_UPLOAD_BYTES) return { error: 'file_too_large' };
  return { buffer, extension, mime };
}

const loginAttempts = new Map();

function tooManyAttempts(key) {
  const entry = loginAttempts.get(key);
  if (!entry) return false;
  if (entry.resetAt < Date.now()) {
    loginAttempts.delete(key);
    return false;
  }
  return entry.count >= 10;
}

function registerFailure(key) {
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt < Date.now()) {
    loginAttempts.set(key, { count: 1, resetAt: Date.now() + 10 * 60 * 1000 });
    return;
  }
  entry.count += 1;
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16mb' }));

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
      const origin = req.headers.origin;
      if (origin) {
        try {
          if (new URL(origin).host !== req.headers.host) {
            return fail(res, 403, 'forbidden', 'Origin not allowed');
          }
        } catch {
          return fail(res, 403, 'forbidden', 'Origin not allowed');
        }
      }
    }
    next();
  });

  app.use((req, res, next) => {
    const db = getDb();
    req.user = sessionUser(req, db.users);
    req.db = db;
    next();
  });

  const requireAuth = (req, res, next) => {
    if (!req.user) return fail(res, 401, 'auth_required', 'Authentication required');
    next();
  };

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', app: 'EduClubs', time: new Date().toISOString() });
  });

  app.post('/api/auth/login', (req, res) => {
    const db = req.db;
    const email = cleanText(req.body?.email, 160).toLowerCase();
    const password = String(req.body?.password ?? '');
    const key = `${req.ip}:${email}`;
    if (tooManyAttempts(key)) {
      return fail(res, 429, 'too_many_attempts', 'Too many attempts, try again later');
    }
    const user = db.users.find((entry) => String(entry.email).toLowerCase() === email);
    const passwordHash = user?.passwordHash ?? user?.hash;
    if (!user || !verifyPassword(password, user.salt, passwordHash)) {
      registerFailure(key);
      return fail(res, 401, 'invalid_credentials', 'Invalid email or password');
    }
    loginAttempts.delete(key);
    const token = createSession(user.id);
    res.setHeader('Set-Cookie', cookieHeader(token));
    res.json({ user: publicUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    destroySession(readSessionToken(req));
    res.setHeader('Set-Cookie', clearCookieHeader());
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    res.json({ user: publicUser(req.user) });
  });

  app.get('/api/meta', requireAuth, (req, res) => {
    const db = req.db;
    res.json({
      settings: db.settings,
      user: publicUser(req.user),
      categories: CATEGORIES,
      activityStatuses: ACTIVITY_STATUSES,
      clubStatuses: CLUB_STATUSES,
      reportStatuses: REPORT_STATUSES,
      levels: LEVELS,
      meetingDays: MEETING_DAYS,
      years: [db.settings.year, schoolYear()].filter((value, index, list) => list.indexOf(value) === index),
      clubs: db.clubs.map((club) => ({ id: club.id, name: club.name, status: club.status, color: club.color })),
      canCreateClubs: req.user.role === 'admin',
    });
  });

  app.get('/api/dashboard', requireAuth, (req, res) => {
    const year = cleanText(req.query.year, 12) || req.db.settings.year;
    res.json(buildDashboard(req.db, year));
  });

  /* ------------------------------ Clubs ------------------------------ */

  app.get('/api/clubs', requireAuth, (req, res) => {
    const db = req.db;
    const status = cleanText(req.query.status, 20) || 'all';
    const category = cleanText(req.query.category, 40);
    const search = cleanText(req.query.search, 120).toLowerCase();
    const matches = (value) => {
      if (!search) return true;
      if (!value) return false;
      if (typeof value === 'string') return value.toLowerCase().includes(search);
      return `${value.ar ?? ''} ${value.fr ?? ''}`.toLowerCase().includes(search);
    };
    const items = db.clubs
      .filter((club) => (status === 'all' ? true : club.status === status))
      .filter((club) => (category ? club.category === category : true))
      .filter((club) => matches(club.name) || matches(club.description) || matches(club.coordinatorName))
      .map((club) => clubSummary(db, club))
      .sort((a, b) => Number(b.status === 'active') - Number(a.status === 'active') || b.activityCount - a.activityCount);

    res.json({
      items,
      summary: {
        total: db.clubs.length,
        active: db.clubs.filter((club) => club.status === 'active').length,
        archived: db.clubs.filter((club) => club.status === 'archived').length,
        members: db.clubs.reduce((sum, club) => sum + (club.members?.length ?? 0), 0),
        activities: db.activities.length,
      },
    });
  });

  app.get('/api/clubs/:id', requireAuth, (req, res) => {
    const db = req.db;
    const club = findClub(db, req.params.id);
    if (!club) return fail(res, 404, 'not_found', 'Club not found');
    const activities = db.activities
      .filter((activity) => activity.clubId === club.id)
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((activity) => enrichActivity(db, activity));
    const activityIds = new Set(activities.map((activity) => activity.id));
    const reports = db.reports
      .filter((report) => activityIds.has(report.activityId))
      .map((report) => enrichReport(db, report))
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    res.json({
      ...clubSummary(db, club),
      activities,
      reports,
      canManage: canManageClub(req.user, club),
    });
  });

  function validateClubInput(body, { partial = false } = {}) {
    const errors = {};
    const data = {};
    if (!partial || body.name !== undefined) {
      if (!hasText(body.name)) errors.name = 'required';
      else data.name = localized(body.name, 160);
    }
    if (!partial || body.category !== undefined) {
      if (!CATEGORIES.includes(body.category)) errors.category = 'invalid';
      else data.category = body.category;
    }
    if (!partial || body.description !== undefined) data.description = localized(body.description, 2000);
    if (!partial || body.objectives !== undefined) data.objectives = localizedList(body.objectives, 8);
    if (!partial || body.levels !== undefined) {
      const levels = Array.isArray(body.levels) ? body.levels.filter((level) => LEVELS.includes(level)) : [];
      data.levels = levels;
    }
    if (!partial || body.coordinatorName !== undefined) data.coordinatorName = localized(body.coordinatorName, 160);
    if (!partial || body.coordinatorId !== undefined) {
      data.coordinatorId = body.coordinatorId ? cleanText(body.coordinatorId, 60) : null;
    }
    if (!partial || body.emoji !== undefined) data.emoji = cleanText(body.emoji, 8) || '📘';
    if (!partial || body.image !== undefined) data.image = cleanText(body.image, 300);
    if (!partial || body.color !== undefined) {
      const color = cleanText(body.color, 20);
      data.color = /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#2f6df0';
    }
    if (!partial || body.status !== undefined) {
      if (!CLUB_STATUSES.includes(body.status)) errors.status = 'invalid';
      else data.status = body.status;
    }
    if (!partial || body.meetingDay !== undefined) {
      data.meetingDay = MEETING_DAYS.includes(body.meetingDay) ? body.meetingDay : '';
    }
    if (!partial || body.meetingTime !== undefined) {
      data.meetingTime = isTime(body.meetingTime) ? body.meetingTime : '';
    }
    if (!partial || body.room !== undefined) data.room = localized(body.room, 160);
    return { data, errors };
  }

  app.post('/api/clubs', requireAuth, (req, res) => {
    const db = req.db;
    const { data, errors } = validateClubInput(req.body ?? {});
    if (Object.keys(errors).length) return fail(res, 400, 'validation', JSON.stringify(errors));
    const coordinatorId = req.user.role === 'coordinator' ? req.user.id : data.coordinatorId;
    const club = {
      id: `club-${randomUUID()}`,
      ...data,
      coordinatorId: coordinatorId || null,
      members: [],
      createdAt: new Date().toISOString(),
    };
    db.clubs.push(club);
    saveDb();
    res.status(201).json(clubSummary(db, club));
  });

  app.patch('/api/clubs/:id', requireAuth, (req, res) => {
    const db = req.db;
    const club = findClub(db, req.params.id);
    if (!club) return fail(res, 404, 'not_found', 'Club not found');
    if (!canManageClub(req.user, club)) return fail(res, 403, 'forbidden', 'Not allowed to manage this club');
    const { data, errors } = validateClubInput(req.body ?? {}, { partial: true });
    if (Object.keys(errors).length) return fail(res, 400, 'validation', JSON.stringify(errors));
    if (req.user.role !== 'admin') delete data.coordinatorId;
    Object.assign(club, data, { updatedAt: new Date().toISOString() });
    saveDb();
    res.json(clubSummary(db, club));
  });

  app.delete('/api/clubs/:id', requireAuth, (req, res) => {
    const db = req.db;
    const club = findClub(db, req.params.id);
    if (!club) return fail(res, 404, 'not_found', 'Club not found');
    if (req.user.role !== 'admin') return fail(res, 403, 'forbidden', 'Only the administrator can delete a club');
    if (db.activities.some((activity) => activity.clubId === club.id)) {
      return fail(res, 409, 'club_has_activities', 'Archive the club instead of deleting it');
    }
    db.clubs = db.clubs.filter((entry) => entry.id !== club.id);
    saveDb();
    res.json({ ok: true });
  });

  app.post('/api/clubs/:id/members', requireAuth, (req, res) => {
    const db = req.db;
    const club = findClub(db, req.params.id);
    if (!club) return fail(res, 404, 'not_found', 'Club not found');
    if (!canManageClub(req.user, club)) return fail(res, 403, 'forbidden', 'Not allowed to manage this club');
    const name = localized(req.body?.name, 120);
    if (!hasText(name)) return fail(res, 400, 'validation', 'Member name is required');
    const level = LEVELS.includes(req.body?.level) ? req.body.level : LEVELS[0];
    const role = ['member', 'president', 'secretary', 'treasurer'].includes(req.body?.role)
      ? req.body.role
      : 'member';
    club.members = Array.isArray(club.members) ? club.members : [];
    const member = { id: randomUUID(), name, level, role };
    club.members.push(member);
    saveDb();
    res.status(201).json(member);
  });

  app.delete('/api/clubs/:id/members/:memberId', requireAuth, (req, res) => {
    const db = req.db;
    const club = findClub(db, req.params.id);
    if (!club) return fail(res, 404, 'not_found', 'Club not found');
    if (!canManageClub(req.user, club)) return fail(res, 403, 'forbidden', 'Not allowed to manage this club');
    const before = club.members?.length ?? 0;
    club.members = (club.members ?? []).filter((member) => member.id !== req.params.memberId);
    if (club.members.length === before) return fail(res, 404, 'not_found', 'Member not found');
    saveDb();
    res.json({ ok: true });
  });

  /* --------------------------- Activities --------------------------- */

  app.get('/api/activities', requireAuth, (req, res) => {
    const db = req.db;
    const year = cleanText(req.query.year, 12);
    const month = cleanText(req.query.month, 7);
    const clubId = cleanText(req.query.clubId, 60);
    const status = cleanText(req.query.status, 20);
    const category = cleanText(req.query.category, 40);
    const scope = cleanText(req.query.scope, 20);
    const search = cleanText(req.query.search, 120).toLowerCase();
    const today = todayISO();

    const items = db.activities
      .filter((activity) => (year ? String(activity.year) === year : true))
      .filter((activity) => (month ? String(activity.date).startsWith(month) : true))
      .filter((activity) => (clubId ? activity.clubId === clubId : true))
      .filter((activity) => (status ? activity.status === status : true))
      .filter((activity) => (category ? activity.category === category : true))
      .filter((activity) => {
        if (scope === 'upcoming') return activity.date >= today;
        if (scope === 'past') return activity.date < today;
        if (scope === 'awaiting') {
          return activity.status === 'completed' && reportForActivity(db, activity.id)?.status !== 'submitted';
        }
        return true;
      })
      .filter((activity) => {
        if (!search) return true;
        const haystack = [
          activity.title?.ar,
          activity.title?.fr,
          typeof activity.title === 'string' ? activity.title : '',
          activity.description?.ar,
          activity.description?.fr,
          activity.location?.ar,
          activity.location?.fr,
          activity.coordinatorName?.ar,
          activity.coordinatorName?.fr,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(search);
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
      .map((activity) => enrichActivity(db, activity));

    res.json({
      items,
      summary: {
        total: items.length,
        planned: items.filter((item) => item.status === 'planned').length,
        inProgress: items.filter((item) => item.status === 'in_progress').length,
        completed: items.filter((item) => item.status === 'completed').length,
        postponed: items.filter((item) => item.status === 'postponed').length,
        cancelled: items.filter((item) => item.status === 'cancelled').length,
        upcoming: items.filter((item) => item.date >= today && item.status !== 'cancelled').length,
        awaitingReports: items.filter((item) => item.awaitingReport).length,
      },
      years: [...new Set(db.activities.map((activity) => activity.year))].sort(),
    });
  });

  app.get('/api/activities/:id', requireAuth, (req, res) => {
    const db = req.db;
    const activity = db.activities.find((entry) => entry.id === req.params.id);
    if (!activity) return fail(res, 404, 'not_found', 'Activity not found');
    const club = findClub(db, activity.clubId);
    const report = reportForActivity(db, activity.id);
    res.json({
      ...enrichActivity(db, activity),
      club: club ? clubSummary(db, club) : null,
      report: report ? enrichReport(db, report) : null,
      canManage: canManageActivity(req.user, activity, db),
    });
  });

  function validateActivityInput(body, { partial = false } = {}) {
    const errors = {};
    const data = {};
    if (!partial || body.title !== undefined) {
      if (!hasText(body.title)) errors.title = 'required';
      else data.title = localized(body.title, 200);
    }
    if (!partial || body.date !== undefined) {
      if (!isDate(body.date)) errors.date = 'invalid';
      else data.date = body.date;
    }
    if (!partial || body.time !== undefined) data.time = isTime(body.time) ? body.time : '08:00';
    if (!partial || body.category !== undefined) {
      if (!CATEGORIES.includes(body.category)) errors.category = 'invalid';
      else data.category = body.category;
    }
    if (!partial || body.clubId !== undefined) {
      data.clubId = cleanText(body.clubId, 60) || null;
    }
    if (!partial || body.status !== undefined) {
      if (!ACTIVITY_STATUSES.includes(body.status)) errors.status = 'invalid';
      else data.status = body.status;
    }
    if (!partial || body.description !== undefined) data.description = localized(body.description, 3000);
    if (!partial || body.objectives !== undefined) data.objectives = localized(body.objectives, 2000);
    if (!partial || body.audience !== undefined) data.audience = localized(body.audience, 200);
    if (!partial || body.location !== undefined) data.location = localized(body.location, 200);
    if (!partial || body.resources !== undefined) data.resources = localized(body.resources, 1000);
    if (!partial || body.coordinatorName !== undefined) {
      data.coordinatorName = localized(body.coordinatorName, 160);
    }
    return { data, errors };
  }

  app.post('/api/activities', requireAuth, (req, res) => {
    const db = req.db;
    const { data, errors } = validateActivityInput(req.body ?? {});
    if (Object.keys(errors).length) return fail(res, 400, 'validation', JSON.stringify(errors));
    if (data.clubId && !findClub(db, data.clubId)) return fail(res, 400, 'club_required', 'Club not found');
    if (!data.clubId) return fail(res, 400, 'club_required', 'A club is required');
    const club = findClub(db, data.clubId);
    if (!canManageClub(req.user, club)) return fail(res, 403, 'forbidden', 'Not allowed to plan for this club');
    const activity = {
      id: `act-${randomUUID()}`,
      ...data,
      coordinatorName: hasText(data.coordinatorName) ? data.coordinatorName : club.coordinatorName,
      year: schoolYear(new Date(`${data.date}T12:00:00`)),
      createdAt: new Date().toISOString(),
    };
    db.activities.push(activity);
    saveDb();
    res.status(201).json(enrichActivity(db, activity));
  });

  app.patch('/api/activities/:id', requireAuth, (req, res) => {
    const db = req.db;
    const activity = db.activities.find((entry) => entry.id === req.params.id);
    if (!activity) return fail(res, 404, 'not_found', 'Activity not found');
    if (!canManageActivity(req.user, activity, db)) return fail(res, 403, 'forbidden', 'Not allowed to edit');
    const { data, errors } = validateActivityInput(req.body ?? {}, { partial: true });
    if (Object.keys(errors).length) return fail(res, 400, 'validation', JSON.stringify(errors));
    if (data.clubId) {
      const club = findClub(db, data.clubId);
      if (!club) return fail(res, 400, 'club_required', 'Club not found');
      if (!canManageClub(req.user, club)) return fail(res, 403, 'forbidden', 'Not allowed to plan for this club');
    }
    Object.assign(activity, data, { updatedAt: new Date().toISOString() });
    if (data.date) activity.year = schoolYear(new Date(`${data.date}T12:00:00`));
    saveDb();
    res.json(enrichActivity(db, activity));
  });

  app.delete('/api/activities/:id', requireAuth, (req, res) => {
    const db = req.db;
    const activity = db.activities.find((entry) => entry.id === req.params.id);
    if (!activity) return fail(res, 404, 'not_found', 'Activity not found');
    if (!canManageActivity(req.user, activity, db)) return fail(res, 403, 'forbidden', 'Not allowed to delete');
    db.activities = db.activities.filter((entry) => entry.id !== activity.id);
    db.reports = db.reports.filter((report) => report.activityId !== activity.id);
    saveDb();
    res.json({ ok: true });
  });

  /* ---------------------------- Reports ---------------------------- */

  app.get('/api/reports', requireAuth, (req, res) => {
    const db = req.db;
    const status = cleanText(req.query.status, 20);
    const clubId = cleanText(req.query.clubId, 60);
    const search = cleanText(req.query.search, 120).toLowerCase();
    const items = db.reports
      .filter((report) => (status ? report.status === status : true))
      .map((report) => enrichReport(db, report))
      .filter((report) => {
        if (!clubId) return true;
        const activity = db.activities.find((entry) => entry.id === report.activityId);
        return activity?.clubId === clubId;
      })
      .filter((report) => {
        if (!search) return true;
        return [report.activityTitle?.ar, report.activityTitle?.fr, report.clubName?.ar, report.clubName?.fr]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(search);
      })
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));

    res.json({
      items,
      summary: {
        total: items.length,
        submitted: items.filter((item) => item.status === 'submitted').length,
        drafts: items.filter((item) => item.status === 'draft').length,
        participants: items
          .filter((item) => item.status === 'submitted')
          .reduce((sum, item) => sum + num(item.participants), 0),
      },
    });
  });

  app.get('/api/reports/:id', requireAuth, (req, res) => {
    const db = req.db;
    const report = db.reports.find((entry) => entry.id === req.params.id);
    if (!report) return fail(res, 404, 'not_found', 'Report not found');
    const activity = db.activities.find((entry) => entry.id === report.activityId) ?? null;
    const club = activity ? findClub(db, activity.clubId) : null;
    res.json({
      ...enrichReport(db, report),
      activity: activity ? enrichActivity(db, activity) : null,
      club,
      canManage: activity ? canManageActivity(req.user, activity, db) : req.user.role === 'admin',
    });
  });

  function validateReportInput(body, { partial = false } = {}) {
    const errors = {};
    const data = {};
    const textFields = ['objectives', 'steps', 'carriedOut', 'results', 'difficulties', 'recommendations', 'location'];
    for (const field of textFields) {
      if (!partial || body[field] !== undefined) data[field] = localized(body[field], 4000);
    }
    if (!partial || body.date !== undefined) {
      if (!isDate(body.date)) errors.date = 'invalid';
      else data.date = body.date;
    }
    if (!partial || body.participants !== undefined) {
      const participants = Math.round(num(body.participants, -1));
      if (participants < 0) errors.participants = 'invalid';
      else data.participants = participants;
    }
    if (!partial || body.photos !== undefined) {
      data.photos = Array.isArray(body.photos)
        ? body.photos
            .filter((photo) => photo && typeof photo.url === 'string')
            .map((photo) => ({
              id: cleanText(photo.id, 60) || randomUUID(),
              url: cleanText(photo.url, 300),
              caption: localized(photo.caption, 200),
            }))
            .slice(0, 12)
        : [];
    }
    if (!partial || body.documents !== undefined) {
      data.documents = Array.isArray(body.documents)
        ? body.documents
            .filter((document) => document && typeof document.url === 'string')
            .map((document) => ({
              id: cleanText(document.id, 60) || randomUUID(),
              url: cleanText(document.url, 300),
              name: cleanText(document.name, 200) || 'document',
              size: num(document.size, 0),
            }))
            .slice(0, 10)
        : [];
    }
    if (body.status !== undefined) {
      if (!REPORT_STATUSES.includes(body.status)) errors.status = 'invalid';
      else data.status = body.status;
    }
    return { data, errors };
  }

  function reportCompletion(report) {
    const required = ['objectives', 'steps', 'carriedOut', 'results'];
    const missing = required.filter((field) => textLength(report[field]) < 3);
    if (num(report.participants) <= 0) missing.push('participants');
    return missing;
  }

  app.post('/api/reports', requireAuth, (req, res) => {
    const db = req.db;
    const activity = db.activities.find((entry) => entry.id === cleanText(req.body?.activityId, 60));
    if (!activity) return fail(res, 400, 'activity_required', 'Activity not found');
    if (!canManageActivity(req.user, activity, db)) return fail(res, 403, 'forbidden', 'Not allowed to report on this activity');
    if (reportForActivity(db, activity.id)) {
      return fail(res, 409, 'duplicate_report', 'A report already exists for this activity');
    }
    const { data, errors } = validateReportInput(req.body ?? {});
    if (Object.keys(errors).length) return fail(res, 400, 'validation', JSON.stringify(errors));
    const now = new Date().toISOString();
    const report = {
      id: `report-${randomUUID()}`,
      activityId: activity.id,
      status: 'draft',
      date: data.date ?? activity.date,
      location: data.location ?? activity.location ?? '',
      objectives: data.objectives ?? activity.objectives ?? '',
      steps: data.steps ?? '',
      participants: data.participants ?? 0,
      carriedOut: data.carriedOut ?? '',
      results: data.results ?? '',
      difficulties: data.difficulties ?? '',
      recommendations: data.recommendations ?? '',
      photos: data.photos ?? [],
      documents: data.documents ?? [],
      submittedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    db.reports.push(report);
    saveDb();
    res.status(201).json(enrichReport(db, report));
  });

  app.patch('/api/reports/:id', requireAuth, (req, res) => {
    const db = req.db;
    const report = db.reports.find((entry) => entry.id === req.params.id);
    if (!report) return fail(res, 404, 'not_found', 'Report not found');
    const activity = db.activities.find((entry) => entry.id === report.activityId);
    if (!activity || !canManageActivity(req.user, activity, db)) {
      return fail(res, 403, 'forbidden', 'Not allowed to edit this report');
    }
    const { data, errors } = validateReportInput(req.body ?? {}, { partial: true });
    if (Object.keys(errors).length) return fail(res, 400, 'validation', JSON.stringify(errors));
    const wantsSubmit = data.status === 'submitted';
    const next = { ...report, ...data, updatedAt: new Date().toISOString() };
    if (wantsSubmit) {
      const missing = reportCompletion(next);
      if (missing.length) {
        return res.status(400).json({
          error: 'Report is incomplete',
          code: 'report_incomplete',
          missing,
        });
      }
      next.submittedAt = new Date().toISOString();
      if (activity.status !== 'completed') activity.status = 'completed';
    }
    if (data.status === 'draft') {
      next.status = 'draft';
      next.submittedAt = null;
    }
    Object.assign(report, next);
    saveDb();
    res.json(enrichReport(db, report));
  });

  app.delete('/api/reports/:id', requireAuth, (req, res) => {
    const db = req.db;
    const report = db.reports.find((entry) => entry.id === req.params.id);
    if (!report) return fail(res, 404, 'not_found', 'Report not found');
    const activity = db.activities.find((entry) => entry.id === report.activityId);
    if (!activity || !canManageActivity(req.user, activity, db)) {
      return fail(res, 403, 'forbidden', 'Not allowed to delete this report');
    }
    db.reports = db.reports.filter((entry) => entry.id !== report.id);
    saveDb();
    res.json({ ok: true });
  });

  /* ---------------------------- Uploads ---------------------------- */

  app.post('/api/uploads', requireAuth, (req, res) => {
    const decoded = decodeUpload(req.body ?? {});
    if (decoded.error) {
      return fail(res, 400, 'upload_invalid', `Upload rejected: ${decoded.error}`);
    }
    const fileName = `${randomUUID()}.${decoded.extension}`;
    const directory = uploadsDir();
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, fileName), decoded.buffer);
    res.status(201).json({
      url: `/api/files/${fileName}`,
      name: cleanText(req.body?.name, 200) || fileName,
      size: decoded.buffer.length,
      mime: decoded.mime,
      kind: decoded.mime.startsWith('image/') ? 'image' : 'document',
    });
  });

  app.get('/api/files/:name', requireAuth, (req, res) => {
    const name = path.basename(req.params.name);
    if (!FILE_PATTERN.test(name)) return fail(res, 404, 'not_found', 'File not found');
    const filePath = path.join(uploadsDir(), name);
    if (!fs.existsSync(filePath)) return fail(res, 404, 'not_found', 'File not found');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.sendFile(filePath);
  });

  app.use('/api', (req, res) => {
    fail(res, 404, 'not_found', 'Endpoint not found');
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
    console.error('Server error:', err.message);
    if (res.headersSent) return;
    res.status(500).json({ error: 'Unexpected server error', code: 'server_error' });
  });

  return app;
}
