export function cn(...values) {
  return values.filter(Boolean).join(' ');
}

export function todayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60 * 1000).toISOString().slice(0, 10);
}

export function currentSchoolYear(date = new Date()) {
  const year = date.getFullYear();
  const startYear = date.getMonth() + 1 >= 9 ? year : year - 1;
  return `${startYear}/${startYear + 1}`;
}

/** أشهر الموسم الدراسي من شتنبر إلى غشت: ['2026-09', …] */
export function schoolYearMonths(year) {
  const startYear = Number(String(year || currentSchoolYear()).split('/')[0]);
  const months = [];
  for (let index = 0; index < 12; index += 1) {
    const month = ((8 + index) % 12) + 1;
    const calendarYear = index < 4 ? startYear : startYear + 1;
    months.push(`${calendarYear}-${String(month).padStart(2, '0')}`);
  }
  return months;
}

export function addMonths(monthKey, delta) {
  const [year, month] = String(monthKey).split('-').map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function currentMonthKey() {
  return todayISO().slice(0, 7);
}

/** قراءة قيمة محتوى ثنائي اللغة */
export function contentOf(value, lang = 'ar') {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  return value[lang] ?? value.fr ?? value.ar ?? '';
}

/** تعديل نسخة واحدة من محتوى ثنائي اللغة مع الحفاظ على الأخرى */
export function withContent(value, lang, text) {
  const base = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return { ar: base.ar ?? '', fr: base.fr ?? '', [lang]: text };
}

export function contentIsEmpty(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  return !String(value.ar ?? '').trim() && !String(value.fr ?? '').trim();
}

export function formatBytes(bytes) {
  const size = Number(bytes) || 0;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('read_failed'));
    reader.readAsDataURL(file);
  });
}

export const STATUS_TONES = {
  planned: 'info',
  in_progress: 'violet',
  completed: 'success',
  postponed: 'warning',
  cancelled: 'danger',
  active: 'success',
  archived: 'muted',
  draft: 'warning',
  submitted: 'success',
  awaiting: 'warning',
};

export function splitLines(text) {
  return String(text ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function parseValidation(error) {
  if (!error || error.code !== 'validation') return {};
  try {
    const parsed = JSON.parse(error.message);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function isoWeekday(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  const day = date.getDay();
  return day === 0 ? 6 : day - 1;
}

export function monthDays(monthKey) {
  const [year, month] = String(monthKey).split('-').map(Number);
  const total = new Date(year, month, 0).getDate();
  const firstWeekday = isoWeekday(`${monthKey}-01`);
  return { total, firstWeekday };
}
