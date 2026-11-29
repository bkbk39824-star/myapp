import { randomUUID } from 'node:crypto';

export const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export const PERIODS = [
  { period: 1, start: '07:30', end: '08:15', label: 'الحصة الأولى' },
  { period: 2, start: '08:20', end: '09:05', label: 'الحصة الثانية' },
  { period: 3, start: '09:10', end: '09:55', label: 'الحصة الثالثة' },
  { period: 4, start: '10:00', end: '10:25', label: 'الفسحة', isBreak: true },
  { period: 5, start: '10:30', end: '11:15', label: 'الحصة الرابعة' },
  { period: 6, start: '11:20', end: '12:05', label: 'الحصة الخامسة' },
  { period: 7, start: '12:10', end: '12:55', label: 'الحصة السادسة' },
];

const SUBJECT_SEED = [
  { name: 'الرياضيات', teacher: 'أ. سارة العتيبي', room: 'قاعة ١٠١', color: '#4f6df5' },
  { name: 'اللغة العربية', teacher: 'أ. خالد الحربي', room: 'قاعة ١٠٢', color: '#e0699b' },
  { name: 'العلوم', teacher: 'أ. منى القحطاني', room: 'مختبر العلوم', color: '#12a594' },
  { name: 'اللغة الإنجليزية', teacher: 'أ. يوسف الشمري', room: 'قاعة ٢٠٣', color: '#f2994a' },
  { name: 'الحاسب الآلي', teacher: 'أ. ريم الدوسري', room: 'معمل الحاسب', color: '#8b5cf6' },
  { name: 'الدراسات الاجتماعية', teacher: 'أ. فهد المطيري', room: 'قاعة ١٠٥', color: '#0ea5e9' },
  { name: 'التربية الإسلامية', teacher: 'أ. عبدالله الزهراني', room: 'قاعة ١٠٦', color: '#16a34a' },
  { name: 'التربية البدنية', teacher: 'أ. ماجد السبيعي', room: 'الملعب', color: '#ef4444' },
];

const HOMEWORK_SEED = [
  { subject: 'الرياضيات', title: 'حل تمارين المعادلات التربيعية', description: 'التمارين من ١ إلى ١٢ في صفحة ٤٥ من كتاب الطالب.', dueInDays: 1, done: false },
  { subject: 'اللغة العربية', title: 'تلخيص نص «الوطن والانتماء»', description: 'تلخيص في حدود ١٥٠ كلمة مع ذكر الأفكار الرئيسية.', dueInDays: 2, done: false },
  { subject: 'العلوم', title: 'تقرير تجربة الانقسام الخلوي', description: 'تقرير مخبري يشمل الخطوات والملاحظات والنتيجة.', dueInDays: 4, done: false },
  { subject: 'اللغة الإنجليزية', title: 'Writing: My Future Career', description: 'Paragraph of 120 words about your dream job.', dueInDays: -1, done: false },
  { subject: 'الحاسب الآلي', title: 'بناء صفحة ويب بسيطة', description: 'استخدم HTML وCSS لبناء صفحة تعريفية عن نفسك.', dueInDays: 6, done: false },
  { subject: 'التربية الإسلامية', title: 'حفظ سورة الملك (١–١٠)', description: 'التسميع أمام المعلم في الحصة القادمة.', dueInDays: -3, done: true },
  { subject: 'الدراسات الاجتماعية', title: 'خريطة تضاريس المملكة', description: 'رسم خريطة توضح أهم التضاريس والمدن.', dueInDays: -5, done: true },
];

const ANNOUNCEMENT_SEED = [
  {
    title: 'اختبارات منتصف الفصل الدراسي',
    body: 'تبدأ اختبارات منتصف الفصل الأسبوع القادم بمشيئة الله. يُرجى مراجعة جدول الاختبارات المعلّق في لوحة الإعلانات والالتزام بالحضور قبل موعد الاختبار بنصف ساعة.',
    author: 'إدارة المدرسة',
    pinned: true,
    hoursAgo: 5,
  },
  {
    title: 'رحلة علمية إلى مركز العلوم',
    body: 'تنظم المدرسة رحلة علمية لطلاب الصف الثالث المتوسط يوم الخميس القادم. على الراغبين في المشاركة تسليم نموذج الموافقة إلى المرشد الطلابي.',
    author: 'النشاط الطلابي',
    pinned: false,
    hoursAgo: 30,
  },
  {
    title: 'تفعيل النادي العلمي',
    body: 'يبدأ النادي العلمي نشاطه الأسبوعي كل يوم اثنين في مختبر العلوم بعد الحصة السادسة. التسجيل مفتوح لجميع الصفوف.',
    author: 'قسم العلوم',
    pinned: false,
    hoursAgo: 74,
  },
  {
    title: 'حملة «مدرستي نظيفة»',
    body: 'تنطلق حملة النظافة المدرسية يوم الأحد. نرجو من جميع الطلاب المشاركة في تنظيف الفصول والمرافق.',
    author: 'المجلس الطلابي',
    pinned: false,
    hoursAgo: 120,
  },
];

const EVENT_SEED = [
  { title: 'اختبار الرياضيات الدوري', type: 'اختبار', place: 'قاعة ١٠١', daysFromNow: 2, time: '07:30' },
  { title: 'اجتماع مجلس الطلاب', type: 'اجتماع', place: 'قاعة الأنشطة', daysFromNow: 3, time: '11:00' },
  { title: 'يوم المهنة المدرسي', type: 'نشاط', place: 'الساحة الرئيسية', daysFromNow: 6, time: '09:00' },
  { title: 'مباراة كرة القدم النهائية', type: 'رياضة', place: 'الملعب', daysFromNow: 9, time: '10:00' },
  { title: 'معرض المشاريع العلمية', type: 'معرض', place: 'المعرض المدرسي', daysFromNow: 14, time: '08:30' },
];

const GRADE_SEED = [
  { subject: 'الرياضيات', title: 'اختبار الوحدة الأولى', score: 18, max: 20, daysAgo: 21 },
  { subject: 'الرياضيات', title: 'الواجب التقييمي', score: 9, max: 10, daysAgo: 9 },
  { subject: 'اللغة العربية', title: 'اختبار النحو', score: 17, max: 20, daysAgo: 18 },
  { subject: 'اللغة العربية', title: 'التعبير الكتابي', score: 9.5, max: 10, daysAgo: 6 },
  { subject: 'العلوم', title: 'اختبار الوحدة الثانية', score: 16, max: 20, daysAgo: 14 },
  { subject: 'اللغة الإنجليزية', title: 'Quiz 1', score: 14, max: 15, daysAgo: 12 },
  { subject: 'الحاسب الآلي', title: 'مشروع الجداول', score: 10, max: 10, daysAgo: 7 },
  { subject: 'الدراسات الاجتماعية', title: 'اختبار قصير', score: 18, max: 20, daysAgo: 11 },
  { subject: 'التربية الإسلامية', title: 'تسميع سورة الملك', score: 20, max: 20, daysAgo: 4 },
  { subject: 'التربية البدنية', title: 'اختبار اللياقة', score: 19, max: 20, daysAgo: 5 },
];

function pad(n) {
  return String(n).padStart(2, '0');
}

export function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function shiftDate(days) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}

export function createSeed() {
  const subjects = SUBJECT_SEED.map((s) => ({ id: randomUUID(), ...s }));
  const byName = new Map(subjects.map((s) => [s.name, s]));

  const schedule = [];
  for (let day = 0; day <= 4; day += 1) {
    const periods = [1, 2, 3, 5, 6, 7];
    periods.forEach((period, index) => {
      const subject = subjects[(day * 3 + index * 2) % subjects.length];
      schedule.push({
        id: randomUUID(),
        day,
        period,
        subjectId: subject.id,
      });
    });
  }

  const homework = HOMEWORK_SEED.map((item) => ({
    id: randomUUID(),
    subjectId: byName.get(item.subject)?.id ?? subjects[0].id,
    title: item.title,
    description: item.description,
    dueDate: toISODate(shiftDate(item.dueInDays)),
    done: item.done,
    createdAt: shiftDate(item.dueInDays - 7).toISOString(),
  }));

  const announcements = ANNOUNCEMENT_SEED.map((item) => ({
    id: randomUUID(),
    title: item.title,
    body: item.body,
    author: item.author,
    pinned: item.pinned,
    createdAt: shiftDate(-Math.round(item.hoursAgo / 24)).toISOString(),
  }));

  const events = EVENT_SEED.map((item) => ({
    id: randomUUID(),
    title: item.title,
    type: item.type,
    place: item.place,
    time: item.time,
    date: toISODate(shiftDate(item.daysFromNow)),
  }));

  const grades = GRADE_SEED.map((item) => ({
    id: randomUUID(),
    subjectId: byName.get(item.subject)?.id ?? subjects[0].id,
    title: item.title,
    score: item.score,
    max: item.max,
    date: toISODate(shiftDate(-item.daysAgo)),
  }));

  const attendance = [];
  for (let offset = 29; offset >= 0; offset -= 1) {
    const day = shiftDate(-offset);
    const weekday = day.getDay();
    if (weekday === 5 || weekday === 6) continue;
    let status = 'present';
    if (offset === 3) status = 'absent';
    else if (offset === 8) status = 'late';
    else if (offset === 15) status = 'excused';
    else if (offset === 22) status = 'absent';
    attendance.push({
      id: randomUUID(),
      date: toISODate(day),
      status,
      note:
        status === 'excused'
          ? 'موعد في المستشفى'
          : status === 'late'
            ? 'تأخر بسبب المواصلات'
            : '',
    });
  }

  return {
    student: {
      name: 'عبدالرحمن ناصر القحطاني',
      grade: 'الصف الثالث المتوسط',
      section: 'شعبة أ',
      school: 'مدرسة الأندلس المتوسطة',
      studentNumber: '1445-٣٧٢٩',
      advisor: 'أ. هند الغامدي',
    },
    subjects,
    schedule,
    homework,
    announcements,
    events,
    grades,
    attendance,
    meta: { createdAt: new Date().toISOString(), version: 1 },
  };
}
