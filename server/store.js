import fs from 'node:fs';
import path from 'node:path';
import { createSeed } from './seed.js';

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const DATA_FILE = process.env.DATA_FILE || path.join(DATA_DIR, 'db.json');

let db = null;

function persist() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const tmp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DATA_FILE);
}

function load() {
  if (db) return db;
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.subjects)) throw new Error('invalid data file');
    // ترحيل الملفات المحفوظة قبل إضافة الأندية والأنشطة الموازية
    if (!Array.isArray(parsed.clubs) || !Array.isArray(parsed.activities)) {
      const seed = createSeed();
      if (!Array.isArray(parsed.clubs)) parsed.clubs = seed.clubs;
      if (!Array.isArray(parsed.activities)) parsed.activities = seed.activities;
      db = parsed;
      persist();
      return db;
    }
    db = parsed;
  } catch {
    db = createSeed();
    persist();
  }
  return db;
}

export function getDb() {
  return load();
}

export function saveDb() {
  if (!db) return;
  persist();
}

export function resetDb() {
  db = createSeed();
  persist();
  return db;
}

export function dataFilePath() {
  return DATA_FILE;
}
