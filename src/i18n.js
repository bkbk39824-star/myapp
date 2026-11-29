import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * قاموس الواجهة: كل مفتاح يحمل النسختين العربية والفرنسية.
 */
const strings = {
  'app.name': { ar: 'إيدو كلوبس', fr: 'EduClubs' },
  'app.tagline': {
    ar: 'منصة تدبير الأندية التربوية والأنشطة الموازية',
    fr: 'Gestion des clubs éducatifs et des activités parascolaires',
  },
  'app.schoolYear': { ar: 'الموسم الدراسي', fr: 'Année scolaire' },

  'nav.dashboard': { ar: 'لوحة القيادة', fr: 'Tableau de bord' },
  'nav.clubs': { ar: 'الأندية التربوية', fr: 'Clubs éducatifs' },
  'nav.activities': { ar: 'الأنشطة', fr: 'Activités' },
  'nav.calendar': { ar: 'التقويم الشهري', fr: 'Calendrier' },
  'nav.program': { ar: 'البرنامج السنوي', fr: 'Programme annuel' },
  'nav.reports': { ar: 'تقارير الأنشطة', fr: 'Rapports' },
  'nav.section.main': { ar: 'التدبير', fr: 'Gestion' },
  'nav.section.planning': { ar: 'البرمجة', fr: 'Programmation' },
  'nav.section.docs': { ar: 'التوثيق', fr: 'Documentation' },
  'nav.logout': { ar: 'تسجيل الخروج', fr: 'Déconnexion' },
  'nav.menu': { ar: 'القائمة', fr: 'Menu' },
  'nav.language': { ar: 'اللغة', fr: 'Langue' },
  'nav.close': { ar: 'إغلاق', fr: 'Fermer' },

  'common.save': { ar: 'حفظ', fr: 'Enregistrer' },
  'common.saveDraft': { ar: 'حفظ كمسودة', fr: 'Enregistrer le brouillon' },
  'common.cancel': { ar: 'إلغاء', fr: 'Annuler' },
  'common.edit': { ar: 'تعديل', fr: 'Modifier' },
  'common.delete': { ar: 'حذف', fr: 'Supprimer' },
  'common.archive': { ar: 'أرشفة', fr: 'Archiver' },
  'common.restore': { ar: 'إعادة التنشيط', fr: 'Réactiver' },
  'common.back': { ar: 'رجوع', fr: 'Retour' },
  'common.search': { ar: 'بحث', fr: 'Rechercher' },
  'common.filters': { ar: 'تصفية', fr: 'Filtres' },
  'common.all': { ar: 'الكل', fr: 'Tous' },
  'common.reset': { ar: 'إعادة تعيين', fr: 'Réinitialiser' },
  'common.loading': { ar: 'جارٍ التحميل…', fr: 'Chargement…' },
  'common.error': { ar: 'تعذر تحميل البيانات', fr: 'Impossible de charger les données' },
  'common.retry': { ar: 'إعادة المحاولة', fr: 'Réessayer' },
  'common.none': { ar: 'لا شيء', fr: 'Aucun' },
  'common.onePerLine': { ar: 'سطر واحد لكل هدف', fr: 'Un objectif par ligne' },
  'common.view': { ar: 'عرض', fr: 'Voir' },
  'rep.official': { ar: 'تقرير تربوي رسمي', fr: 'Rapport pédagogique officiel' },
  'rep.print': { ar: 'طباعة', fr: 'Imprimer' },
  'rep.pdf': { ar: 'تصدير PDF', fr: 'Exporter en PDF' },
  'rep.submit': { ar: 'تقديم التقرير', fr: 'Soumettre le rapport' },
  'rep.linkedActivity': { ar: 'النشاط المرتبط', fr: 'Activité liée' },
  'rep.hint': {
    ar: 'تقارير الأنشطة المنجزة: احفظ كمسودة ثم قدّم التقرير عند اكتماله.',
    fr: 'Rapports des activités réalisées : enregistrez un brouillon puis soumettez le rapport finalisé.',
  },
  'rep.total': { ar: 'المجموع', fr: 'Total' },
  'rep.emptyHint': {
    ar: 'لا توجد تقارير مطابقة للتصفية الحالية.',
    fr: 'Aucun rapport ne correspond au filtre actuel.',
  },
  'act.activityInfo': { ar: 'بطاقة النشاط', fr: 'Fiche de l’activité' },
  'rep.signCoordinator': { ar: 'توقيع المنسق', fr: 'Signature du coordinateur' },
  'rep.signDirector': { ar: 'توقيع مدير المؤسسة', fr: 'Signature du directeur' },
  'rep.field.objectives': { ar: 'الأهداف التربوية', fr: 'Objectifs pédagogiques' },
  'rep.field.steps': { ar: 'خطوات التنفيذ', fr: 'Étapes de mise en œuvre' },
  'rep.field.carriedOut': { ar: 'الأنشطة المنجزة', fr: 'Activités réalisées' },
  'rep.field.results': { ar: 'النتائج والمكتسبات', fr: 'Résultats et acquis' },
  'rep.field.participants': { ar: 'عدد المشاركين', fr: 'Nombre de participants' },
  'rep.field.date': { ar: 'التاريخ', fr: 'Date' },
  'rep.field.location': { ar: 'المكان', fr: 'Lieu' },
  'clubs.identity': { ar: 'بطاقة النادي', fr: 'Identité du club' },
  'clubs.settings': { ar: 'إعدادات النادي', fr: 'Paramètres du club' },
  'clubs.formHint': {
    ar: 'املأ بطاقة النادي باللغة العربية أو الفرنسية، ثم أكمل النسخة الثانية لاحقاً.',
    fr: 'Remplissez la fiche en arabe ou en français, puis complétez la seconde langue.'
  },
  'clubs.name': { ar: 'اسم النادي', fr: 'Nom du club' },
  'clubs.category': { ar: 'الفئة', fr: 'Catégorie' },
  'clubs.coordinator': { ar: 'المنسق', fr: 'Coordinateur' },
  'common.add': { ar: 'إضافة', fr: 'Ajouter' },
  'common.remove': { ar: 'حذف', fr: 'Retirer' },
  'common.actions': { ar: 'إجراءات', fr: 'Actions' },
  'common.details': { ar: 'التفاصيل', fr: 'Détails' },
  'common.view': { ar: 'عرض', fr: 'Voir' },
  'common.print': { ar: 'طباعة', fr: 'Imprimer' },
  'common.printPdf': { ar: 'طباعة / PDF', fr: 'Imprimer / PDF' },
  'common.submit': { ar: 'إرسال التقرير', fr: 'Soumettre le rapport' },
  'common.required': { ar: 'حقل إلزامي', fr: 'Champ obligatoire' },
  'common.optional': { ar: 'اختياري', fr: 'Facultatif' },
  'common.results': { ar: 'نتيجة', fr: 'résultat(s)' },
  'common.date': { ar: 'التاريخ', fr: 'Date' },
  'common.time': { ar: 'التوقيت', fr: 'Heure' },
  'common.status': { ar: 'الحالة', fr: 'Statut' },
  'common.category': { ar: 'الفئة', fr: 'Catégorie' },
  'common.club': { ar: 'النادي', fr: 'Club' },
  'common.coordinator': { ar: 'المنسق', fr: 'Coordinateur' },
  'common.location': { ar: 'المكان', fr: 'Lieu' },
  'common.participants': { ar: 'عدد المشاركين', fr: 'Participants' },
  'common.empty': { ar: 'لا توجد بيانات', fr: 'Aucune donnée' },
  'common.saving': { ar: 'جارٍ الحفظ…', fr: 'Enregistrement…' },
  'common.saved': { ar: 'تم الحفظ بنجاح', fr: 'Enregistré avec succès' },
  'common.updated': { ar: 'تم التحديث', fr: 'Mis à jour' },
  'common.deleted': { ar: 'تم الحذف', fr: 'Supprimé' },
  'common.confirmDelete': { ar: 'هل تريد الحذف نهائياً؟', fr: 'Confirmer la suppression définitive ?' },
  'common.year': { ar: 'السنة', fr: 'Année' },
  'common.month': { ar: 'الشهر', fr: 'Mois' },
  'common.today': { ar: 'اليوم', fr: "Aujourd'hui" },
  'common.contentLang': { ar: 'لغة المحتوى', fr: 'Langue du contenu' },
  'common.contentLangHint': {
    ar: 'أدخل المحتوى بالنسختين العربية والفرنسية.',
    fr: 'Saisissez le contenu en arabe et en français.',
  },
  'common.showingAll': { ar: 'كل العناصر', fr: 'Tous les éléments' },
  'common.fileTooLarge': { ar: 'حجم الملف كبير جداً (8 ميغابايت كحد أقصى)', fr: 'Fichier trop volumineux (8 Mo max)' },

  'status.planned': { ar: 'مبرمجة', fr: 'Planifiée' },
  'status.in_progress': { ar: 'جارية', fr: 'En cours' },
  'status.completed': { ar: 'منجزة', fr: 'Réalisée' },
  'status.postponed': { ar: 'مؤجلة', fr: 'Reportée' },
  'status.cancelled': { ar: 'ملغاة', fr: 'Annulée' },
  'status.active': { ar: 'نشط', fr: 'Actif' },
  'status.archived': { ar: 'مؤرشف', fr: 'Archivé' },
  'status.draft': { ar: 'مسودة', fr: 'Brouillon' },
  'status.submitted': { ar: 'مُسلّم', fr: 'Soumis' },
  'status.awaiting': { ar: 'في انتظار التقرير', fr: 'En attente du rapport' },

  'cat.cultural': { ar: 'ثقافي', fr: 'Culturel' },
  'cat.scientific': { ar: 'علمي', fr: 'Scientifique' },
  'cat.environment': { ar: 'بيئي', fr: 'Environnement' },
  'cat.artistic': { ar: 'فني', fr: 'Artistique' },
  'cat.sport': { ar: 'رياضي', fr: 'Sportif' },
  'cat.citizenship': { ar: 'مواطنة', fr: 'Citoyenneté' },

  'level.1AC': { ar: 'الأولى إعدادي', fr: '1ère année collège' },
  'level.2AC': { ar: 'الثانية إعدادي', fr: '2ème année collège' },
  'level.3AC': { ar: 'الثالثة إعدادي', fr: '3ème année collège' },
  'level.TC': { ar: 'الجذع المشترك', fr: 'Tronc commun' },
  'level.1BAC': { ar: 'الأولى باكالوريا', fr: '1ère année bac' },
  'level.2BAC': { ar: 'الثانية باكالوريا', fr: '2ème année bac' },

  'day.monday': { ar: 'الاثنين', fr: 'Lundi' },
  'day.tuesday': { ar: 'الثلاثاء', fr: 'Mardi' },
  'day.wednesday': { ar: 'الأربعاء', fr: 'Mercredi' },
  'day.thursday': { ar: 'الخميس', fr: 'Jeudi' },
  'day.friday': { ar: 'الجمعة', fr: 'Vendredi' },
  'day.saturday': { ar: 'السبت', fr: 'Samedi' },
  'day.sunday': { ar: 'الأحد', fr: 'Dimanche' },

  'role.member': { ar: 'عضو', fr: 'Membre' },
  'role.president': { ar: 'رئيس النادي', fr: 'Président' },
  'role.secretary': { ar: 'كاتب', fr: 'Secrétaire' },
  'role.treasurer': { ar: 'أمين المال', fr: 'Trésorier' },

  'auth.title': { ar: 'الدخول إلى المنصة', fr: 'Connexion à la plateforme' },
  'auth.subtitle': {
    ar: 'فضاء خاص بمنسقي الأندية التربوية وإدارة المؤسسة.',
    fr: 'Espace réservé aux coordinateurs de clubs et à la direction.',
  },
  'auth.email': { ar: 'البريد الإلكتروني', fr: 'Adresse email' },
  'auth.password': { ar: 'كلمة المرور', fr: 'Mot de passe' },
  'auth.login': { ar: 'دخول', fr: 'Se connecter' },
  'auth.loggingIn': { ar: 'جارٍ الدخول…', fr: 'Connexion…' },
  'auth.demo': { ar: 'حسابات للتجربة', fr: 'Comptes de démonstration' },
  'auth.adminRole': { ar: 'مدير المؤسسة', fr: 'Direction' },
  'auth.coordinatorRole': { ar: 'منسق نادي', fr: 'Coordinateur' },
  'auth.fill': { ar: 'استعمال', fr: 'Utiliser' },
  'auth.featureClubs': { ar: 'تدبير الأندية وأعضائها', fr: 'Gestion des clubs et de leurs membres' },
  'auth.featureProgram': { ar: 'برمجة سنوية وتقويم للأنشطة', fr: 'Programmation annuelle et calendrier' },
  'auth.featureReports': { ar: 'تقارير مهنية قابلة للطباعة', fr: 'Rapports professionnels imprimables' },
  'auth.featureDashboard': { ar: 'لوحة قيادة وإحصائيات فورية', fr: 'Tableau de bord et statistiques en temps réel' },
  'auth.headline': { ar: 'منصة متكاملة لتدبير الحياة المدرسية', fr: 'Une plateforme complète pour la vie scolaire' },
  'auth.lead': {
    ar: 'من برمجة الأنشطة إلى إعداد تقاريرها، كل ما يحتاجه منسق النادي وإدارة المؤسسة في مكان واحد.',
    fr: 'De la programmation des activités à la rédaction de leurs rapports, tout ce dont le coordinateur et la direction ont besoin au même endroit.',
  },
  'auth.asideFoot': {
    ar: 'مصمَّمة للمؤسسات التعليمية المغربية — عربية وفرنسية.',
    fr: 'Conçue pour les établissements scolaires marocains — arabe et français.',
  },
  'auth.submit': { ar: 'دخول', fr: 'Se connecter' },
  'auth.signingIn': { ar: 'جارٍ الدخول…', fr: 'Connexion…' },
  'auth.demoTitle': { ar: 'حسابات للتجربة', fr: 'Comptes de démonstration' },

  'dash.title': { ar: 'لوحة القيادة', fr: 'Tableau de bord' },
  'dash.subtitle': {
    ar: 'نظرة شاملة على الأندية التربوية والأنشطة والتقارير.',
    fr: 'Vue d’ensemble des clubs, des activités et des rapports.',
  },
  'dash.activeClubs': { ar: 'الأندية النشطة', fr: 'Clubs actifs' },
  'dash.plannedActivities': { ar: 'الأنشطة المبرمجة', fr: 'Activités planifiées' },
  'dash.completedActivities': { ar: 'الأنشطة المنجزة', fr: 'Activités réalisées' },
  'dash.upcoming': { ar: 'أنشطة قادمة', fr: 'Activités à venir' },
  'dash.awaitingReports': { ar: 'تقارير في الانتظار', fr: 'Rapports en attente' },
  'dash.members': { ar: 'أعضاء الأندية', fr: 'Membres des clubs' },
  'dash.participants': { ar: 'مجموع المشاركين', fr: 'Participants cumulés' },
  'dash.reportRate': { ar: 'نسبة إنجاز التقارير', fr: 'Taux de rapports' },
  'dash.monthlyStats': { ar: 'الإحصائيات الشهرية', fr: 'Statistiques mensuelles' },
  'dash.annualStats': { ar: 'الإحصائيات السنوية', fr: 'Statistiques annuelles' },
  'dash.statusBreakdown': { ar: 'توزيع الأنشطة حسب الحالة', fr: 'Répartition par statut' },
  'dash.byCategory': { ar: 'الأنشطة حسب الفئة', fr: 'Activités par catégorie' },
  'dash.byClub': { ar: 'حصيلة الأندية', fr: 'Bilan par club' },
  'dash.recentReports': { ar: 'أحدث التقارير', fr: 'Derniers rapports' },
  'dash.upcomingActivities': { ar: 'الأنشطة القادمة', fr: 'Prochaines activités' },
  'dash.awaitingList': { ar: 'أنشطة في انتظار التقرير', fr: 'Activités sans rapport' },
  'dash.viewAll': { ar: 'عرض الكل', fr: 'Tout voir' },
  'dash.noAwaiting': { ar: 'كل الأنشطة المنجزة لها تقارير. ممتاز!', fr: 'Toutes les activités réalisées ont un rapport. Parfait !' },
  'dash.noReports': { ar: 'لا توجد تقارير بعد.', fr: 'Aucun rapport pour le moment.' },
  'dash.noUpcoming': { ar: 'لا توجد أنشطة مبرمجة قادمة.', fr: 'Aucune activité à venir.' },
  'dash.writeReport': { ar: 'تحرير التقرير', fr: 'Rédiger le rapport' },
  'dash.completion': { ar: 'نسبة الإنجاز', fr: 'Taux de réalisation' },
  'dash.activitiesPerMonth': { ar: 'الأنشطة شهرياً', fr: 'Activités par mois' },
  'dash.completedVsPlanned': { ar: 'منجزة / مبرمجة', fr: 'Réalisées / planifiées' },
  'dash.total': { ar: 'المجموع', fr: 'Total' },

  'clubs.title': { ar: 'الأندية التربوية', fr: 'Clubs éducatifs' },
  'clubs.subtitle': { ar: 'إدارة الأندية وأعضائها وبرامجها السنوية.', fr: 'Gérez les clubs, leurs membres et leurs programmes.' },
  'clubs.new': { ar: 'نادٍ جديد', fr: 'Nouveau club' },
  'clubs.edit': { ar: 'تعديل النادي', fr: 'Modifier le club' },
  'clubs.searchPlaceholder': { ar: 'ابحث باسم النادي أو المنسق…', fr: 'Rechercher un club ou un coordinateur…' },
  'clubs.empty': { ar: 'لا توجد أندية مطابقة.', fr: 'Aucun club correspondant.' },
  'clubs.emptyHint': { ar: 'ابدأ بإنشاء أول نادٍ تربوي بالمؤسسة.', fr: 'Créez le premier club éducatif de l’établissement.' },
  'clubs.members': { ar: 'الأعضاء', fr: 'Membres' },
  'clubs.activities': { ar: 'الأنشطة', fr: 'Activités' },
  'clubs.reports': { ar: 'التقارير', fr: 'Rapports' },
  'clubs.nextActivity': { ar: 'النشاط القادم', fr: 'Prochaine activité' },
  'clubs.noNextActivity': { ar: 'لا يوجد نشاط مبرمج', fr: 'Aucune activité planifiée' },
  'clubs.objectives': { ar: 'الأهداف التربوية', fr: 'Objectifs éducatifs' },
  'clubs.description': { ar: 'وصف النادي', fr: 'Description' },
  'clubs.levels': { ar: 'المستويات المستهدفة', fr: 'Niveaux ciblés' },
  'clubs.createdAt': { ar: 'تاريخ الإنشاء', fr: 'Date de création' },
  'clubs.image': { ar: 'شعار النادي', fr: 'Logo du club' },
  'clubs.imageHint': { ar: 'صورة PNG أو JPG (اختياري).', fr: 'Image PNG ou JPG (facultatif).' },
  'clubs.emoji': { ar: 'رمز النادي', fr: 'Icône du club' },
  'clubs.color': { ar: 'اللون', fr: 'Couleur' },
  'clubs.meetingDay': { ar: 'يوم الاجتماع', fr: 'Jour de réunion' },
  'clubs.meetingTime': { ar: 'توقيت الاجتماع', fr: 'Heure de réunion' },
  'clubs.room': { ar: 'القاعة', fr: 'Salle' },
  'clubs.memberList': { ar: 'لائحة الأعضاء', fr: 'Liste des membres' },
  'clubs.addMember': { ar: 'إضافة عضو', fr: 'Ajouter un membre' },
  'clubs.memberName': { ar: 'اسم العضو', fr: 'Nom du membre' },
  'clubs.memberLevel': { ar: 'المستوى', fr: 'Niveau' },
  'clubs.memberRole': { ar: 'الصفة', fr: 'Rôle' },
  'clubs.noMembers': { ar: 'لم يُضف أي عضو بعد.', fr: 'Aucun membre enregistré.' },
  'clubs.coordinatorName': { ar: 'اسم المنسق', fr: 'Nom du coordinateur' },
  'clubs.archiveConfirm': { ar: 'أرشفة هذا النادي؟ سيبقى محفوظاً مع أنشطته.', fr: 'Archiver ce club ? Il restera conservé avec ses activités.' },
  'clubs.clubActivities': { ar: 'أنشطة النادي', fr: 'Activités du club' },
  'clubs.clubReports': { ar: 'تقارير النادي', fr: 'Rapports du club' },
  'clubs.overview': { ar: 'بطاقة النادي', fr: 'Fiche du club' },
  'clubs.onlyAdmin': { ar: 'إنشاء الأندية متاح لإدارة المؤسسة.', fr: 'La création de clubs est réservée à la direction.' },

  'act.title': { ar: 'الأنشطة', fr: 'Activités' },
  'act.subtitle': { ar: 'برنامج الأنشطة السنوي مع البحث والتصفية.', fr: 'Programme annuel avec recherche et filtres.' },
  'act.new': { ar: 'نشاط جديد', fr: 'Nouvelle activité' },
  'act.edit': { ar: 'تعديل النشاط', fr: 'Modifier l’activité' },
  'act.searchPlaceholder': { ar: 'ابحث في عنوان النشاط أو مكانه…', fr: 'Rechercher un titre ou un lieu…' },
  'act.list': { ar: 'لائحة الأنشطة', fr: 'Liste des activités' },
  'act.calendar': { ar: 'التقويم', fr: 'Calendrier' },
  'act.program': { ar: 'البرنامج السنوي', fr: 'Programme annuel' },
  'act.objectives': { ar: 'الأهداف التربوية', fr: 'Objectifs éducatifs' },
  'act.audience': { ar: 'الجمهور المستهدف', fr: 'Public cible' },
  'act.resources': { ar: 'الوسائل والموارد', fr: 'Ressources nécessaires' },
  'act.plannedDate': { ar: 'التاريخ والتوقيت', fr: 'Date et heure' },
  'act.description': { ar: 'وصف النشاط', fr: 'Description' },
  'act.awaitingReport': { ar: 'في انتظار التقرير', fr: 'Rapport attendu' },
  'act.createReport': { ar: 'تحرير التقرير', fr: 'Rédiger le rapport' },
  'act.viewReport': { ar: 'عرض التقرير', fr: 'Voir le rapport' },
  'act.report': { ar: 'التقرير', fr: 'Rapport' },
  'act.empty': { ar: 'لا توجد أنشطة مطابقة للمعايير المحددة.', fr: 'Aucune activité ne correspond aux critères.' },
  'act.emptyHint': { ar: 'غيّر عوامل التصفية أو أضف نشاطاً جديداً.', fr: 'Modifiez les filtres ou créez une activité.' },
  'act.noActivitiesInMonth': { ar: 'لا توجد أنشطة مبرمجة في هذا الشهر.', fr: 'Aucune activité ce mois-ci.' },
  'act.monthSummary': { ar: 'حصيلة الشهر', fr: 'Bilan du mois' },
  'act.scope.all': { ar: 'الكل', fr: 'Toutes' },
  'act.scope.upcoming': { ar: 'قادمة', fr: 'À venir' },
  'act.scope.past': { ar: 'سابقة', fr: 'Passées' },
  'act.scope.awaiting': { ar: 'بدون تقرير', fr: 'Sans rapport' },
  'act.upcomingCount': { ar: 'أنشطة قادمة', fr: 'à venir' },
  'act.timeline': { ar: 'الخط الزمني', fr: 'Chronologie' },
  'act.deleteConfirm': { ar: 'حذف النشاط وتقاريره نهائياً؟', fr: 'Supprimer définitivement l’activité et ses rapports ?' },
  'act.changeStatus': { ar: 'تغيير الحالة', fr: 'Changer le statut' },
  'act.markCompleted': { ar: 'تأكيد الإنجاز', fr: 'Marquer réalisée' },
  'act.programHint': {
    ar: 'كل الأنشطة موزعة حسب أشهر الموسم الدراسي.',
    fr: 'Toutes les activités réparties par mois de l’année scolaire.',
  },
  'act.annualTotal': { ar: 'مجموع أنشطة الموسم', fr: 'Total des activités de l’année' },
  'act.printProgram': { ar: 'طباعة البرنامج', fr: 'Imprimer le programme' },

  'rep.title': { ar: 'تقارير الأنشطة', fr: 'Rapports d’activité' },
  'rep.subtitle': { ar: 'توثيق الأنشطة المنجزة بالصور والوثائق.', fr: 'Documentation des activités avec photos et pièces jointes.' },
  'rep.new': { ar: 'تقرير جديد', fr: 'Nouveau rapport' },
  'rep.edit': { ar: 'تحرير التقرير', fr: 'Modifier le rapport' },
  'rep.drafts': { ar: 'المسودات', fr: 'Brouillons' },
  'rep.submitted': { ar: 'التقارير المسلّمة', fr: 'Rapports soumis' },
  'rep.searchPlaceholder': { ar: 'ابحث في التقارير…', fr: 'Rechercher un rapport…' },
  'rep.empty': { ar: 'لا توجد تقارير بعد.', fr: 'Aucun rapport pour le moment.' },
  'rep.steps': { ar: 'مراحل التنفيذ', fr: 'Étapes de mise en œuvre' },
  'rep.carriedOut': { ar: 'الأنشطة المنجزة', fr: 'Activités réalisées' },
  'rep.results': { ar: 'النتائج والمكتسبات', fr: 'Résultats et acquis' },
  'rep.difficulties': { ar: 'الصعوبات', fr: 'Difficultés rencontrées' },
  'rep.recommendations': { ar: 'التوصيات', fr: 'Recommandations' },
  'rep.objectives': { ar: 'الأهداف', fr: 'Objectifs' },
  'rep.photos': { ar: 'معرض الصور', fr: 'Galerie photos' },
  'rep.documents': { ar: 'الوثائق والمرفقات', fr: 'Documents et pièces jointes' },
  'rep.addPhoto': { ar: 'إضافة صورة', fr: 'Ajouter une photo' },
  'rep.addDocument': { ar: 'إضافة وثيقة', fr: 'Ajouter un document' },
  'rep.caption': { ar: 'تعليق الصورة', fr: 'Légende' },
  'rep.uploading': { ar: 'جارٍ رفع الملف…', fr: 'Téléversement…' },
  'rep.noPhotos': { ar: 'لم تُضف صور بعد.', fr: 'Aucune photo ajoutée.' },
  'rep.noDocuments': { ar: 'لا توجد وثائق مرفقة.', fr: 'Aucune pièce jointe.' },
  'rep.submitConfirm': {
    ar: 'بعد الإرسال يصبح التقرير نهائياً ويمكن طباعته. متابعة؟',
    fr: 'Après soumission, le rapport devient définitif et imprimable. Continuer ?',
  },
  'rep.submittedAt': { ar: 'تاريخ الإرسال', fr: 'Soumis le' },
  'rep.reportOf': { ar: 'تقرير نشاط', fr: 'Rapport d’activité' },
  'rep.activityInfo': { ar: 'معطيات النشاط', fr: 'Informations de l’activité' },
  'rep.signature': { ar: 'توقيع وخاتم مدير المؤسسة', fr: 'Signature et cachet du directeur' },
  'rep.generatedBy': { ar: 'منصة إيدو كلوبس', fr: 'Plateforme EduClubs' },
  'rep.selectActivity': { ar: 'اختر النشاط المنجز', fr: 'Choisissez l’activité réalisée' },
  'rep.noEligibleActivity': {
    ar: 'كل الأنشطة المنجزة لها تقارير، أو لا يوجد نشاط منجز بعد.',
    fr: 'Toutes les activités réalisées ont un rapport, ou aucune activité n’est réalisée.',
  },
  'rep.awaitingHint': {
    ar: 'كل نشاط منجز يجب أن يكون له تقرير. الأنشطة التالية في انتظار التوثيق:',
    fr: 'Chaque activité réalisée doit avoir un rapport. Activités en attente :',
  },
  'rep.draftHint': { ar: 'يمكن حفظ التقرير كمسودة وإكماله لاحقاً.', fr: 'Vous pouvez enregistrer un brouillon et le compléter plus tard.' },
  'rep.missingFields': { ar: 'يجب إكمال الحقول الإلزامية قبل الإرسال:', fr: 'Complétez les champs obligatoires avant de soumettre :' },
  'rep.printHint': {
    ar: 'استعمل زر الطباعة واختر «حفظ بصيغة PDF» للحصول على نسخة رقمية.',
    fr: 'Utilisez Imprimer puis « Enregistrer au format PDF » pour la version numérique.',
  },
  'rep.summary': { ar: 'ملخص التقارير', fr: 'Synthèse des rapports' },
  'rep.forActivity': { ar: 'تقرير النشاط', fr: 'Rapport de l’activité' },
  'rep.deleteConfirm': { ar: 'حذف التقرير؟ سيصبح النشاط في انتظار تقرير جديد.', fr: 'Supprimer le rapport ? L’activité repassera en attente.' },
  'rep.allReports': { ar: 'كل التقارير', fr: 'Tous les rapports' },

  'err.invalid_credentials': { ar: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.', fr: 'Email ou mot de passe incorrect.' },
  'err.auth_required': { ar: 'يجب تسجيل الدخول للمتابعة.', fr: 'Connexion requise pour continuer.' },
  'err.forbidden': { ar: 'ليست لديك صلاحية لهذا الإجراء.', fr: 'Vous n’avez pas les droits nécessaires.' },
  'err.not_found': { ar: 'العنصر غير موجود.', fr: 'Élément introuvable.' },
  'err.validation': { ar: 'تحقق من الحقول الإلزامية.', fr: 'Vérifiez les champs obligatoires.' },
  'err.club_required': { ar: 'يجب اختيار نادٍ مسؤول.', fr: 'Un club responsable est requis.' },
  'err.activity_required': { ar: 'يجب اختيار نشاط صالح.', fr: 'Une activité valide est requise.' },
  'err.duplicate_report': { ar: 'يوجد تقرير لهذا النشاط بالفعل.', fr: 'Un rapport existe déjà pour cette activité.' },
  'err.report_incomplete': { ar: 'التقرير غير مكتمل.', fr: 'Le rapport est incomplet.' },
  'err.club_has_activities': { ar: 'لا يمكن حذف نادٍ له أنشطة. استعمل الأرشفة.', fr: 'Impossible de supprimer un club avec des activités. Archivez-le.' },
  'err.upload_invalid': { ar: 'نوع الملف غير مدعوم أو حجمه كبير.', fr: 'Type de fichier non pris en charge ou trop volumineux.' },
  'err.too_many_attempts': { ar: 'محاولات كثيرة. أعد المحاولة بعد قليل.', fr: 'Trop de tentatives. Réessayez plus tard.' },
  'err.server_error': { ar: 'خطأ غير متوقع في الخادم.', fr: 'Erreur inattendue du serveur.' },
  'err.network': { ar: 'تعذر الاتصال بالخادم.', fr: 'Connexion au serveur impossible.' },
};

const LANGS = ['ar', 'fr'];
const LOCALES = { ar: 'ar-MA', fr: 'fr-MA' };
const STORAGE_KEY = 'educlubs.lang';

export function localize(value, lang) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  const preferred = value[lang];
  if (preferred && String(preferred).trim()) return String(preferred);
  const fallback = lang === 'ar' ? value.fr : value.ar;
  return fallback ? String(fallback) : '';
}

export function formatDate(value, lang, options = { dateStyle: 'medium' }) {
  if (!value) return '';
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(LOCALES[lang], options).format(date);
}

export function formatMonth(monthKey, lang, options = { month: 'long', year: 'numeric' }) {
  if (!monthKey) return '';
  const date = new Date(`${monthKey}-01T12:00:00`);
  if (Number.isNaN(date.getTime())) return monthKey;
  return new Intl.DateTimeFormat(LOCALES[lang], options).format(date);
}

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    if (typeof window === 'undefined') return 'ar';
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return LANGS.includes(stored) ? stored : 'ar';
  });

  useEffect(() => {
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', dir);
    window.localStorage.setItem(STORAGE_KEY, lang);
  }, [lang]);

  const setLang = useCallback((next) => {
    if (LANGS.includes(next)) setLangState(next);
  }, []);

  const t = useCallback(
    (key, vars) => {
      const entry = strings[key];
      let text = entry ? entry[lang] ?? entry.fr ?? key : key;
      if (vars) {
        for (const [name, value] of Object.entries(vars)) {
          text = text.replaceAll(`{${name}}`, String(value));
        }
      }
      return text;
    },
    [lang],
  );

  const value = useMemo(
    () => ({
      lang,
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      locale: LOCALES[lang],
      setLang,
      toggleLang: () => setLang(lang === 'ar' ? 'fr' : 'ar'),
      t,
      localize: (content) => localize(content, lang),
      formatDate: (date, options) => formatDate(date, lang, options),
      formatMonth: (month, options) => formatMonth(month, lang, options),
    }),
    [lang, setLang, t],
  );

  return createElement(I18nContext.Provider, { value }, children);
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside I18nProvider');
  return context;
}
