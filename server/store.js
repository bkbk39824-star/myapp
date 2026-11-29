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

function isValid(parsed) {
  return Boolean(
    parsed &&
      Array.isArray(parsed.users) &&
      Array.isArray(parsed.clubs) &&
      Array.isArray(parsed.activities) &&
      Array.isArray(parsed.reports) &&
      parsed.settings,
  );
}

function load() {
  if (db) return db;
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (!isValid(parsed)) throw new Error('invalid data file');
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

export function uploadsDir() {
  return process.env.UPLOAD_DIR || path.join(path.dirname(DATA_FILE), 'uploads');
}
