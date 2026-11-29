export const AR_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export const ATTENDANCE_LABELS = {
  present: 'حاضر',
  absent: 'غائب',
  late: 'متأخر',
  excused: 'بعذر',
};

export function todayISO() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function formatDate(iso) {
  if (!iso) return '';
  const [year, month, day] = String(iso).slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return String(iso);
  return `${day} ${AR_MONTHS[month - 1]} ${year}`;
}

export function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const pad = (v) => String(v).padStart(2, '0');
  return `${formatDate(`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`)} · ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function dayNameOf(iso) {
  const date = new Date(`${String(iso).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  return DAY_NAMES[date.getDay()];
}

export function dueLabel(iso) {
  const due = new Date(`${String(iso).slice(0, 10)}T12:00:00`);
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  if (Number.isNaN(due.getTime())) return { text: formatDate(iso), tone: 'neutral' };
  const diff = Math.round((due - today) / 86400000);
  if (diff < 0) return { text: `متأخر ${Math.abs(diff)} يوم`, tone: 'danger' };
  if (diff === 0) return { text: 'يُسلَّم اليوم', tone: 'danger' };
  if (diff === 1) return { text: 'غداً', tone: 'warn' };
  if (diff < 7) return { text: `بعد ${diff} أيام`, tone: 'warn' };
  return { text: formatDate(iso), tone: 'neutral' };
}

export function percentTone(percent) {
  if (percent >= 90) return 'excellent';
  if (percent >= 75) return 'good';
  if (percent >= 60) return 'fair';
  return 'weak';
}

export function gradeLabel(percent) {
  if (percent >= 90) return 'ممتاز';
  if (percent >= 80) return 'جيد جداً';
  if (percent >= 70) return 'جيد';
  if (percent >= 60) return 'مقبول';
  return 'يحتاج تحسين';
}
