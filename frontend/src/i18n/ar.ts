/**
 * Arabic catalogue (SRS §6, §16.2).
 *
 * **Every user-facing string flows through a key — hardcoded UI text is
 * prohibited** (§16.2). Only the `ar` catalogue ships in MVP; the `fr`/`en`
 * catalogues are a post-launch content task (§10.1), which is why the keys
 * exist now even though there is one language.
 */
export const ar = {
  framing: {
    generalTitle: 'تفضيل التأطير العام',
    generalHint:
      'سُجّل هذا التفضيل مع طلب الانضمام. هو بيان تخطيط للقدرة العامة، وليس جدولاً أسبوعياً ولا يمنح صلاحية.',
    notStated: 'غير مذكور (طلب قديم)',
    allBranches: 'كل المقرات الحالية والمستقبلية',
    // القرار 215 — متى، وبأي صفة، ولأي المستويات. كلها اختيارية.
    generalHintEditable: 'بيان تخطيط يساعد الإدارة على إعداد الجدول؛ لا يمنح صلاحية.',
    unset: 'بدون',
    periodLabel: 'فترة الإتاحة',
    period_academic_year: 'السنة الدراسية الحالية',
    period_academic_period: 'الفصل الدراسي الحالي',
    period_date_range: 'فترة محددة',
    from: 'من',
    until: 'إلى',
    positionLabel: 'صفة التأطير',
    position_teacher: 'تأطير رئيسي',
    position_assistant: 'مساعدة في التأطير',
    position_both: 'الاثنان',
    levelsLabel: 'المستويات',
    errDates: 'يُرجى تحديد تاريخ البداية وتاريخ النهاية، على ألّا تسبق النهايةُ البداية.',
    errLevels: 'يُرجى اختيار مستوى واحد على الأقل، أو «كل المستويات».',
    availableNow: 'متاحة هذا الفصل',
    unavailableNow: 'غير متاحة هذا الفصل',
    availabilityUnknown: 'الإتاحة غير محددة',
    save: 'حفظ التفضيل',
    saved: 'تمّ حفظ التفضيل.',
    noCurrentYear: 'لا توجد سنة دراسية حالية مسجّلة بعد. يمكن اختيار «فترة محددة».',
    noCurrentPeriod: 'لا يوجد فصل دراسي يشمل تاريخ اليوم. يمكن اختيار «فترة محددة».',
  },
  app: {
    name: 'بذور الأمل',
    tagline: 'جمعية بذور الأمل — مراكش',
    logoAlt: 'شعار جمعية بذور الأمل',
  },
  nav: {
    home: 'الرئيسية',
    calendar: 'الجدول الزمني',
    resources: 'المحتوى التعليمي',
    login: 'تسجيل الدخول',
    register: 'إنشاء حساب',
    logout: 'تسجيل الخروج',
    dashboard: 'لوحة التحكم',
    primaryLabel: 'التنقل الرئيسي',
    openMenu: 'فتح القائمة',
    closeMenu: 'إغلاق القائمة',
    // القرار 209 — قائمة اللغة في الصفحات العامة.
    language: 'اللغة',
    skipToContent: 'الانتقال إلى المحتوى',
    account: 'الحساب',
    // **The portal sidebar's own toggle** (Owner correction, 2026-09-10) —
    // deliberately separate from `openMenu`/`closeMenu` above, which name
    // `ApplicationHeader`'s own site-wide burger. `{label}` is each portal's
    // OWN section name (`admin.nav.label` أقسام الإدارة, `teacher.nav.label`
    // أقسام التدريس, `student.nav.label` أقسامي) — one pair of phrasings
    // reused with whichever noun the reader's own portal already uses for its
    // menu, rather than a fourth hardcoded name invented here.
    showSections: 'إظهار {label}',
    hideSections: 'إخفاء {label}',
  },
  roles: {
    switcherLabel: 'الدور الحالي',
    // R60 — reached only by a DEEP LINK into a portal the active role does not
    // own (a bookmark, a shared URL). `لوحة التحكم` and the menus now follow the
    // active role, so nothing inside the application navigates here.
    wrongRoleTitle: 'هذه الصفحة تخصّ دورًا آخر',
    wrongRoleBody: 'صفحة «{module}» ليست ضمن صلاحيات الدور الحالي «{active}».',
    wrongRoleNoRole: 'لا يملك هذا الحساب دورًا يفتح هذه الصفحة.',
    wrongRoleSwitch: 'التبديل إلى {role}',
    switcherHint: 'اختيار الدور المستعمَل حاليًا',
    super_admin: 'مشرفة عامة',
    admin: 'مسؤولة',
    teacher: 'مؤطِّرة',
    parent: 'ولي الأمر',
    student: 'مستفيد(ة)',
    // R221 — the account's own role, in its holder's gender.
    student_female: 'مستفيدة',
    student_male: 'مستفيد',
  },
  child: {
    switcherLabel: 'الطفل الحالي',
    switcherHint: 'اختيار الطفل المعروضة بياناته',
    none: 'لا يوجد أطفال مرتبطون',
    // R64 — a PAGE (§14.1), not an item in the account switcher: a switcher
    // lists the contexts you may work in, and registering is a task.
    // The `＋` is the shared Add button's (`variant="add"`), not this label's.
    register: 'تسجيل طفل',
    registerTitle: 'تسجيل ابن/ابنة',
    registerLede:
      'يُملأ هذا النموذج بنفس المعطيات المطلوبة في طلب الانضمام. يصل الطلب إلى الإدارة لمراجعته.',
    registerSubmit: 'إرسال الطلب',
    registerSubmittedTitle: 'وصل الطلب',
    registerSubmitted:
      'وصل الطلب إلى الإدارة لمراجعته. لا يمنح إرساله أي صلاحية على بيانات الطفل؛ يظهر الطفل في قائمة التبديل بعد الموافقة.',
    registerFailed: 'تعذّر إرسال الطلب. يرجى المحاولة من جديد.',
    backToProfile: 'العودة إلى صفحة الحساب',
  },
  // §5.2 (R65) — the personal section: role-independent, for every account.
  profile: {
    title: 'حسابي',
    // القرار 169 §1 — حساب قائم يطلب صفة إضافية، أو يطلب من جديد صفة رُفضت.
    requestRole: {
      sectionTitle: 'صفاتي وطلباتي',
      sectionLede: 'الصفات المسنَدة إلى هذا الحساب في الجمعية، والطلبات المقدَّمة وما آل إليه كل طلب. تبتّ الإدارة في كل صفة على حدة.',
      heldTitle: 'الصفات الحالية',
      heldNone: 'لا توجد أي صفة بعد.',
      requestsTitle: 'طلباتي',
      // R170 §11 — ما اختارت الإدارة إبلاغه من سبب الرفض، لا غير.
      sharedReason: 'سبب الرفض كما أبلغته الإدارة:',
      title: 'طلب صفة إضافية',
      lede: 'يمكن طلب صفة أخرى في الجمعية، أو إعادة طلب صفة سبق رفضها. الطلب لا يمنح أي صلاحية: تراجعه الإدارة وتبتّ فيه.',
      kindLegend: 'الصفة المطلوبة',
      kindLabel: 'اختيار الصفة المطلوبة',
      kindHint: 'تظهر هنا الصفات غير المسنَدة إلى الحساب والتي ليس لها طلب قيد المراجعة. لتسجيل ابن أو ابنة يُستعمل «تسجيل ابن/ابنة» في حسابي.',
      nothingToAsk: 'لا يوجد ما يُطلب الآن: كل الصفات التي يمكن طلبها مسنَدة إلى الحساب، أو أن الطلب قيد المراجعة. يظهر هنا زر «طلب صفة إضافية» متى وُجدت صفة يمكن طلبها.',
      submit: 'إرسال الطلب',
      sentTitle: 'تم استلام الطلب',
      sent: 'الطلب الآن قيد مراجعة الإدارة. سيصل إشعارٌ بالقرار، ولا تتغيّر الصلاحيات قبل ذلك.',
      errHeld: 'هذه الصفة مسنَدة إلى الحساب بالفعل.',
      errPending: 'يوجد طلب لهذه الصفة قيد المراجعة.',
      failed: 'تعذّر إرسال الطلب. يرجى المحاولة من جديد.',
    },
    // NEW G — «أين أنا» بجانب «من أنا». الصفحة كانت تعرّف بالمستفيدة ولا تقول
    // في أي مستوى هي.
    placementTitle: 'مساري',
    // R111 — الحذف يقول بوضوح ما الذي يبقى، لأن واجهة تَعِد بحذفٍ بينما يحتفظ
    // النظام بالسجل هي النتيجة الوحيدة غير المقبولة هنا.
    thisAccount: 'هذا الحساب',
    // R131 — إغلاق الحساب ليس حذفاً لكل شيء، والنص يقول ذلك صراحةً. الوعد بحذفٍ
    // لا يحدث هو النتيجة الوحيدة غير المقبولة هنا. ولا يُذكر أي التزام قانوني
    // خارجي: المدّة سياسة الجمعية نفسها.
    // R133 — **مفهوم واحد: حذف الحساب.** لا «إغلاق» ولا «طلب حذف كامل» ولا
    // خيار أ/ب. النص يقول ما يحدث فعلاً بلغة المنتج لا بلغة التنفيذ: ينقطع
    // الدخول فوراً، ويمكن الاسترجاع سبعة أيام، ثم يُحذف كل ما يخصّها وحدها —
    // بما فيه سجلها التعليمي. والتحذير قبل التأكيد لا بعده.
    deleteTitle: 'حذف حسابي',
    deleteLede:
      'يتوقّف الدخول إلى الحساب فوراً، ويبقى الحساب قابلاً للاسترجاع سبعة أيام عبر الإدارة. بعد ذلك يُحذف نهائياً من المنصة، ويُحذف معه السجل التعليمي الخاص به — التسجيلات والنقاط والحفظ والحضور وأوراق الاختبارات ورقم التسجيل.',
    deleteAction: 'حذف حسابي',
    deleteConfirm:
      'سيتوقّف الدخول إلى الحساب فوراً ويُسجَّل الخروج من كل الأجهزة، ولن يعود بريد Google هذا يفتح الحساب. يمكن استرجاع الحساب خلال سبعة أيام عبر الإدارة؛ وبعدها يُحذف نهائياً هو وسجله التعليمي الخاص به: التسجيلات والنقاط والحفظ والحضور وأوراق الاختبارات ورقم التسجيل. لن يبقى لدى الجمعية ما يُثبت المستوى، وقد يتعذّر إصدار شهادة لاحقاً. ما لا يخصّ هذا الحساب وحده — الحصص والاختبارات والمحتوى التعليمي وسجلات الآخرين — يبقى كما هو. وقد تحتفظ نسخة احتياطية مشفّرة أقدم بنسخة سابقة إلى حين انتهاء مدّتها المعتادة. تأكيد المتابعة؟',
    enrolmentsTitle: 'تسجيلاتي',
    // القرار 214 — حالة كل مستوى في المسار، وتاريخ بدايته ونهايته.
    journeyStatus: {
      in_progress: 'قيد الدراسة',
      completed: 'أُتمّ المستوى',
      dropped: 'منقطع',
    },
    journeyStarted: 'البداية: {date}',
    journeyEnded: 'النهاية: {date}',
    noEnrolments: 'لا تسجيلات بعد.',
    circlesTitle: 'حلقاتي',
    noCircles: 'لا حلقات بعد.',
    guardiansTitle: 'وليّ الأمر',
    guardianStatus: {
      pending: 'قيد المراجعة',
      active: 'مُفعَّل',
      revoked: 'مُلغى',
    },
    detailsTitle: 'بياناتي',
    nameFrench: 'الاسم بالفرنسية',
    identityReadOnly:
      'الاسم والبريد الإلكتروني وحالة الحساب تُعدَّل من طرف الإدارة، لأنها تخصّ الهوية لا وسائل الاتصال.',
    saved: 'تمّ حفظ التعديل.',
    saveFailed: 'تعذّر الحفظ. يرجى المحاولة من جديد.',
    versionConflict: 'عُدِّلت هذه البيانات من مكان آخر. يُرجى إعادة تحميل الصفحة ثم المحاولة مجدداً.',
    childrenTitle: 'تسجيل الأبناء',
    childrenLede:
      'يمكن لأي حساب أن يطلب تسجيل ابن أو ابنة، مهما كان دوره. صفة «ولي الأمر» تخصّ متابعة الأبناء بعد الموافقة.',
    childStatus: {
      pending: 'قيد المراجعة',
      approved: 'مقبول',
      rejected: 'مرفوض',
    },
  },
  // §5.3 (R62.10) — one screen, two contexts: the caller's own record, or the
  // child they are acting for. The banner names which.
  student: {
    // R85 — قائمة المستفيدة: نفس معمار القائمة الجانبية في الإدارة والتدريس.
    nav: {
      label: 'أقسامي',
      dashboard: 'لوحة المستفيد(ة)',
      // القرار 229 — بجنس المستفيد(ة) نفسه(ا).
      dashboard_female: 'لوحة المستفيدة',
      dashboard_male: 'لوحة المستفيد',
      calendar: 'تقويمي',
      content: 'مكتبة المحتوى',
      quran: 'حفظي',
      // Revision 153 merged «نقاطي» into اختباراتي — one nav entry, not two.
      assessments: 'اختباراتي',
      // القرار 167 §3.
      certificates: 'شهاداتي',
    },
    // القرار 167 §3 — شهادات إتمام المستويات التي أكّدتها الإدارة.
    certificates: {
      title: 'شهاداتي',
      lede: 'شهادات إتمام المستويات التي أكّدتها إدارة الجمعية. يمكن تحميل كل شهادة بصيغة PDF أو طباعتها.',
      empty:
        'لا توجد شهادات بعد. تظهر الشهادة هنا بعد أن تسجّل الإدارة إتمام المستوى وتؤكّد إصدار شهادته.',
      download: 'تحميل PDF / طباعة',
      downloadHint: 'لتحميل الشهادة يُختار «حفظ بتنسيق PDF» في نافذة الطباعة، ولطباعتها تُختار الطابعة.',
      documentLabel: 'شهادة إتمام {level} باسم {name}',
      // القرار 228 — على هيئة الشهادة المطبوعة التي تسلّمها الجمعية.
      documentTitle: 'شهادة تقديرية',
      // القرار 230 — برواية ورش عن نافع: الآية 3 من المزمل.
      verse: 'وَرَتِّلِ اِ۬لْقُرْءَانَ تَرْتِيلاًۖ',
      verseRef: 'المزمل: 3',
      attests: 'تشهد جمعية بذور الأمل للمرأة والطفل بأنّ المستفيد(ة)',
      attests_female: 'تشهد جمعية بذور الأمل للمرأة والطفل بأنّ المستفيدة',
      attests_male: 'تشهد جمعية بذور الأمل للمرأة والطفل بأنّ المستفيد',
      passed: 'قد اجتاز(ت) الاختبارات الخاصة ببرنامج {level}',
      passed_female: 'قد اجتازت الاختبارات الخاصة ببرنامج {level}',
      passed_male: 'قد اجتاز الاختبارات الخاصة ببرنامج {level}',
      levelOrdinal: 'المستوى {ordinal}',
      levelNumber: 'المستوى {n}',
      ordinals: ['التحضيري', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'],
      covers: 'والذي يشمل حفظ {surahs}',
      coversTafsir: 'والذي يشمل حفظ وتفسير {surahs}',
      surahOne: 'سورة {a}',
      surahTwo: 'سورتي {a} و{b}',
      surahFew: 'سور {list}',
      surahRange: 'السور من سورة {a} إلى سورة {b}',
      and: 'و',
      year: 'خلال الموسم الدراسي {year}',
      blessing1: 'عبر نفحات النسيم وأريج الأزاهير وخيوط الأصيل',
      blessing2: 'لك منا جزيل الشكر والتقدير ونسأل رب العرش أن يحميك',
      issuedIn: 'حُرّر في مراكش',
      number: 'رقم الشهادة',
      signature: 'توقيع الجمعية',
    },
    // R86 — مكتبة المحتوى وحسابي داخل بوابة المستفيدة، لا صفحات عامة بلا قائمة.
    library: {
      lede: 'المحتوى التعليمي لمستوى {level}.',
      level: 'المستوى',
      title: 'العنوان',
      subject: 'المادة',
      open: 'فتح',
      noEnrolment: 'لا تسجيل فعّال بعد، فلا محتوى لعرضه.',
    },
    // Owner-reported, 2026-09-15 — بقيت هذه المفاتيح فقط: القسم المستقل
    // (`/dashboard/student/account`) أُزيل ودُمج محتواه في «/profile»
    // (`ChildIdentitySection`)، الذي يعيد استعمالها لبطاقة الطفل/ة.
    account: {
      name: 'الاسم',
      reference: 'الرقم المرجعي',
      // بصيغة الجمع عن قصد: المستفيدة قد تسجَّل في أكثر من مستوى (BR-21).
      enrolments: 'التسجيلات التعليمية',
      noEnrolments: 'لا تسجيلات فعّالة.',
    },
    // §5.3 — PUBLISHED grades, reused by اختباراتي's merged table (Revision
    // 153; the separate «نقاطي» screen these labels first served no longer
    // exists). No pass/fail wording by decision (2026-08-17): what reaches
    // her is what she scored, not a verdict — the business rules that DO
    // decide progression are untouched in the model.
    grades: {
      subject: 'المادة',
      score: 'النقطة',
      absent: 'غائب(ة)',
      absent_female: 'غائبة',
      absent_male: 'غائب',
    },
  quran: {
      title: 'حفظي',
      // §C14 — المراجعة تُسجَّل في السجل ولا ترفع نسبة الحفظ.
      lede: 'سور المقرّر ونسبة الحفظ من كلٍّ منها. المراجعة تُسجَّل في السجل ولا ترفع النسبة.',
      empty: 'لا يوجد حفظ مسجّل بعد. تُسجّله المؤطِّرة بعد السماع.',
      // A Level whose syllabus is configured but empty — nameable, and not the
      // same as having no Level at all.
      emptyLevel: 'لا توجد سور في مقرّر هذا المستوى بعد.',
      // Surahs she has logged that her current syllabus does not list.
      beyondSyllabus: 'سور خارج المقرّر',
      history: 'السجل',
      noLogs: 'لا توجد سجلات.',
      date: 'التاريخ',
      surah: 'السورة',
      range: 'المقطع',
      category: 'النوع',
      newMemorization: 'حفظ جديد',
      revision: 'مراجعة',
    },
  },
  studentDashboard: {
    // R83.5 — تقويمها هي: حصص مستوياتها وأنشطة نطاقها، لا تقويم المنصّة كلّه.
    myCalendar: 'تقويمي',
    title: 'لوحة المستفيد(ة)',
    title_female: 'لوحة المستفيدة',
    title_male: 'لوحة المستفيد',
    viewingChild: 'البيانات المعروضة: {name}',
    chooseChild: 'يُرجى اختيار الطفل المراد متابعة بياناته من قائمة التبديل في الأعلى.',
    noChildren: 'لا يوجد أطفال معتمدون بعد.',
    // Unreferenced since R65 moved child registration to the personal section —
    // the Student Dashboard keeps no registration link. Kept as the catalogue's
    // record of the label, without the glyph the shared button now owns.
    registerChild: 'تسجيل ابن/ابنة',
    referenceCode: 'الرمز المرجعي',
    category: 'الفئة',
    level: 'المستوى',
    branch: 'المقر',
    notPlaced: 'لم يتم بعد إسناد فئة ومستوى. تتولى الإدارة ذلك بعد الموافقة.',
    moreEnrollments: 'وهناك {count} تسجيل آخر في مستوى مختلف.',
    upcoming: 'حصص اليوم والقادمة',
    /** The accessible name of the dashboard's own sub-navigation. */
    sections: 'أقسام لوحة المستفيد(ة)',
    sections_female: 'أقسام لوحة المستفيدة',
    sections_male: 'أقسام لوحة المستفيد',
  },
  landing: {
    // **The association's own words, not a written-for-the-web paraphrase.**
    // The title IS its motto («شعار الجمعية») and the lede states its stated
    // fields of work and its aim, so the public face of the platform says what
    // the association says about itself rather than a marketing echo of it.
    heroTitle: 'من أجل أم رائدة وطفل واعد',
    heroLede:
      // R177 §3 (Owner, 2026-09-29) — «المتابعة التربوية» left out until the
      // platform offers it; spelling of «الاجتماعي»/«إلى» and the joined «و».
      'منصة تعليمية تجمع البرامج والدروس في مجالات العلم والثقافة والمجتمع، وتهدف إلى تعزيز التنمية المستدامة والتقدم الاجتماعي، وتفتح أبوابها للكبار واليافعين واليافعات والأطفال.',
    ctaLogin: 'تسجيل الدخول',
    // R170 — إعادة تصميم الصفحة الرئيسية: باب ثانٍ لا يحتاج حسابًا، وثلاث بطاقات
    // تقول ما يمكن للزائرة فعله هنا الآن.
    tilesLabel: 'ما يمكن الاطلاع عليه الآن',
    tilePrograms: 'البرامج التعليمية',
    tileProgramsText: 'الفئات والمستويات والمواد، ومقرر الحفظ في كل مستوى.',
    tileCalendar: 'الجدول الزمني',
    tileCalendarText: 'مواعيد الحصص والأنشطة في كل مقر، بالتاريخين الهجري والميلادي.',
    tileLibrary: 'المحتوى التعليمي',
    tileLibraryText: 'دروس وملفات وتسجيلات متاحة للجميع، مرتّبة حسب الفئة والمستوى.',

    // **Kept though the section is removed** (Owner instruction): its substance
    // moved into the hero lede, and an unused key costs nothing while a deleted
    // one has to be rewritten if the section returns.
    missionEyebrow: 'رسالتنا',
    missionTitle: 'تعليمٌ متاح، ومتابعةٌ لا تنقطع',
    missionLede:
      'نؤمن أن لكل إنسان نصيباً من العلم مهما كان سنّه أو ظرفه. لذلك نفتح حلقاتنا للكبار قبل الصغار، ونتابع تقدّم كل مستفيد(ة) متابعةً فرديةً موثّقة، لا مجرّد حضورٍ في سجل.',

    stagesEyebrow: 'مسالك التعليم',
    stagesTitle: 'ثلاثة أطوار تعليمية',
    stagesLede:
      'ينقسم العمل التربوي إلى ثلاثة أطوار، لكل طور مستوياته الخاصة وحلقاته وأوقاته الأسبوعية.',
    stageAdultTitle: 'المرأة',
    stageAdultBody:
      'حلقات تحفيظ ومراجعة للقرآن الكريم، ودروس في العلوم الشرعية، إلى جانب فصول محو الأمية لمن لم تتح لها فرصة التعلّم في صغرها.',
    stageAdultMeta: 'يشمل مستوى محو الأمية ومستويات التحفيظ',
    stageTeenTitle: 'اليافعات',
    stageTeenBody:
      'برنامج يوازن بين حفظ القرآن الكريم وفهم معانيه، مع دروس تُراعي مرحلة المراهقة وانشغالات الدراسة النظامية.',
    stageTeenMeta: 'مستويات متدرّجة حسب الحفظ',
    stageChildTitle: 'الطفل',
    stageChildBody:
      'تأسيس مبكّر في القراءة والحفظ بأسلوب محبَّب، تحت إشراف مؤطِّرات وبمتابعة أولياء الأمور عبر حساباتهم.',
    stageChildMeta: 'يتابع ولي الأمر تقدّم طفله',

    howEyebrow: 'كيفية الانضمام',
    howTitle: 'ثلاث خطوات حتى بداية الحلقة',
    howLede: 'لا يحتاج التسجيل إلى زيارة مسبقة؛ يمكن إتمام الطلب كاملاً من الهاتف.',
    step1Title: 'الدخول بحساب Google',
    step1Body: 'تسجيل الدخول يتم عبر حساب Google وحده، دون كلمات سر تُحفظ أو تُنسى.',
    step2Title: 'استكمال بيانات التسجيل',
    step2Body:
      'تُملأ استمارة واحدة للمتعلّم(ة)، أو لولي الأمر وطفله معاً، مع الموافقات المطلوبة صراحةً.',
    step3Title: 'مراجعة الطلب وتفعيله',
    step3Body:
      'تراجع مشرفة الجمعية الطلب، وبعد الموافقة يُفتح الحساب ويُسنَد إلى الفرع والحلقة المناسبين.',



    footerRights: 'جميع الحقوق محفوظة لجمعية بذور الأمل',
  },
  common: {
    // المراجعة 237 — فاصل القوائم وحرف العطف، لكل لغة ما يخصها.
    listSeparator: '، ',
    andJoin: ' و',
    // القرار 197 — تمييز العدد: سنة واحدة، سنتان، 3–10 سنوات، 11 فما فوق سنة.
    years: { one: 'سنة واحدة', two: 'سنتين', few: 'سنوات', many: 'سنة' },
    close: 'إغلاق',
    // Shared across every CRUD screen, so the platform says the same thing in
    // the same place everywhere (constitution §2.2).
    save: 'حفظ',
    cancel: 'إلغاء',
    confirm: 'تأكيد',
    edit: 'تعديل',
    delete: 'حذف',
    actions: 'إجراءات',
    // Three ordinary words that had no home until a screen needed all of them:
    // a column header for a person, one for a state, and the way back.
    name: 'الاسم',
    status: 'الحالة',
    back: 'رجوع',
    search: 'بحث',
    remove: 'إزالة',
    // القرار 199 §2 — في كل القوائم: لا عنصر = «بدون»، كل العناصر = «الكل».
    noneChosen: 'بدون',
    // R137 item 8 — the collapsed multi-select's own closed-state summary
    // («3 محددة», the Owner's own wording), so a reader never has to open the
    // panel just to know how many are chosen.
    selectedCount: '{n} محددة',
    noMatches: 'لا توجد نتائج.',
    // القرار 224 §3 — قائمة لا عنصر فيها تقول ذلك.
    noOptions: 'لا توجد عناصر.',
    selectAll: 'تحديد الكل',
    deselectAll: 'إلغاء التحديد',
    searchPlaceholder: 'بحث…',
    notSet: 'غير محدَّد',
    required: 'هذا الحقل مطلوب.',
    saved: 'تم الحفظ.',
    created: 'تمت الإضافة.',
    deleted: 'تم الحذف.',
    saveFailed: 'تعذّر الحفظ.',
    // The same sentence carrying the server's own TD-3.8 code, so an unmapped
    // refusal is something the reader can quote rather than a dead end.
    saveFailedCode: 'تعذّر الحفظ. يرجى المحاولة من جديد. (الرمز: {code})',
    loadFailed: 'تعذّر تحميل البيانات.',
    breadcrumb: 'مسار التنقل',
    loading: 'جارٍ التحميل…',
    deleteFailed: 'تعذّر الحذف.',
    // TD-15: a stale version means someone else edited the row. Reloading is
    // the only correct response — never a silent overwrite.
    conflict: 'عدّل مستخدم آخر هذا السجل في الأثناء. تم تحديث البيانات — يرجى المراجعة وإعادة المحاولة.',
    reasonHint: 'يُسجَّل هذا التبرير في سجل المراجعة (10 أحرف على الأقل).',
    reasonTooLong: 'التبرير طويل جداً ({max} حرف كحد أقصى).',
    choose: 'اختيار…',
    // Losing a half-filled form to a stray click is the defect these exist for
    // (2026-08-17). Phrased as a question about the FORM, not about the data:
    // nothing is being deleted, so the wording must not borrow the vocabulary of
    // deletion — «حذف» here would misdescribe what happens and would make the
    // real delete confirmations read as less serious.
    discardTitle: 'إغلاق النموذج؟',
    discardBody: 'هناك تغييرات لم تُحفظ بعد، وستُفقد عند الإغلاق.',
    discardConfirm: 'إغلاق دون حفظ',
    all: 'الكل',
    yes: 'نعم',
    no: 'لا',
    saving: 'جارٍ الإرسال…',
    pagination: 'تصفّح النتائج',
    previous: 'السابق',
    next: 'التالي',
    pageOf: 'صفحة {page} من {pages}',
    // R76.8 — «الترتيب» is no longer a number a user types; it is the sequence
    // of the rows. Every message below names the way OUT of the state, not only
    // the obstacle: a reader who cannot drag needs to know what to change.
    reorder: {
      column: 'تغيير الترتيب',
      handle: 'تغيير الترتيب بالسحب، أو بالسهمين لأعلى وأسفل',
      hint: 'يمكن تغيير ترتيب الصفوف بسحبها، أو بالسهمين لأعلى وأسفل بعد تحديد مقبض الصف.',
      saving: 'جارٍ حفظ الترتيب…',
      failed: 'تعذّر حفظ الترتيب. لم يتغيّر الترتيب المحفوظ.',
      // القرار 198 §6 — الجداول القابلة لإعادة الترتيب تُفرز بعناوينها أيضًا.
      blockedBySort: 'الجدول مفروز حسب عمود؛ السحب متاح في الترتيب المحفوظ.',
      clearSort: 'العودة إلى الترتيب المحفوظ',
      blockedByPaging: 'الترتيب اليدوي يحتاج إلى ظهور جميع العناصر في صفحة واحدة.',
      // §2.2 — الترتيب محفوظ داخل الفئة أو داخل المستوى، لا عبر القائمة كلها.
      // الصياغة عامة لأنها تخدم الحالتين، والمُصفّي المقصود ظاهر أعلى الجدول.
      blockedByScope: 'الترتيب محفوظ داخل كل مجموعة على حدة. يُرجى اختيار عنصر واحد من عوامل التصفية أعلاه لترتيب ما بداخله.',
    },
  },
  // §4.8 as narrowed by R77 — ONE event, so the wording names the class rather
  // than promising a stream of notice types this MVP does not have.
  notifications: {
    title: 'مستجدّات',
    unreadLabel: 'غير مقروءة',
    sessionCancelled: 'أُلغيت حصة {subject} ليوم {date} على الساعة {time}.',
    sessionRestored: 'عادت حصة {subject} ليوم {date} على الساعة {time} إلى الجدول.',
    // المراجعة 275 — حصة أصبحت اختبارًا، أو عادت حصة.
    sessionBecameExam: 'أصبحت حصة {subject} ليوم {date} على الساعة {time} اختبارًا.',
    sessionBackToClass: 'عادت حصة {subject} ليوم {date} على الساعة {time} حصةً كما كانت، ولم تعد اختبارًا.',
    // R78.4 — الإشعار يحمل الموعد الجديد، لأن إشعاراً يقول «تغيّر الموعد» فقط
    // لا يمكن لأحد أن يتصرّف بناءً عليه.
    sessionRescheduled: 'تغيّر موعد حصة {subject}. الموعد الجديد: {date} على الساعة {time}.',
    // R78.2 — تُرسَل لمن أُسنِدت إليه الحصة، ولا تُرسَل لمن قام بالإسناد بنفسه.
    sessionAssigned: 'أُسنِدت إليك حصة {subject} ليوم {date} على الساعة {time}.',
    sessionUnassigned: 'أُلغي إسنادك من حصة {subject} ليوم {date} على الساعة {time}.',
    registrationReviewRequired: 'طلب تسجيل «{subject}» ينتظر المراجعة.',
    registrationApproved: 'تم قبول طلب تسجيل «{subject}».',
    registrationRejected: 'تم رفض طلب التسجيل.',
    familyLinkRequested: 'طُلب ربط حسابك بالمستفيد(ة) «{subject}».',
    familyLinkApproved: 'تم قبول ربطك بالمستفيد(ة) «{subject}».',
    familyLinkRejected: 'تم رفض ربطك بالمستفيد(ة) «{subject}».',
    familyLinkRevoked: 'أُلغي ربطك بالمستفيد(ة) «{subject}».',
    roleAssignmentsChanged: 'تغيّرت أدوارك أو نطاقات صلاحياتك في المنصة.',
    platformOwnershipReceived: 'نُقلت ملكية المنصة إلى هذا الحساب، مع الاحتفاظ بدور الإدارة العليا العام.',
    enrollmentChanged: 'تغيّر تسجيلك الدراسي أو موضعك داخل المستوى.',
    // جرس الإشعارات في الشريط العلوي — متاح من كل شاشة، لا من لوحة واحدة.
    bell: 'الإشعارات',
    bellWithCount: 'الإشعارات — {n} غير مقروء',
    none: 'لا إشعارات بعد.',
    loading: 'جارٍ التحميل…',
    // R82/R83 — إشعارات الأنشطة والنقاط. الصياغة تذكر ما يلزم للتصرّف: ما هو،
    // ومتى، ولا تصف قراراً لم يُتّخذ.
    eventCreated: 'أُضيف نشاط «{subject}» يوم {date} على الساعة {time}.',
    // **R93 — إسناد، لا إعلان.** «أُضيف نشاط» تخبرها أن الجمعية تقيم نشاطاً؛
    // وهذه تخبرها أنها هي المعنيّة بالعمل فيه، وهو ما تتصرّف بناءً عليه.
    eventStaffAssigned: 'أُسندت إليك المشاركة في نشاط «{subject}» يوم {date} على الساعة {time}.',
    eventStaffUnassigned: 'أُلغي إسنادك من نشاط «{subject}» يوم {date}.',
    eventRescheduled: 'غُيّر موعد نشاط «{subject}» إلى {date} على الساعة {time}.',
    eventCancelled: 'أُلغي نشاط «{subject}» الذي كان يوم {date}.',
    examTeacherAssigned: 'أُسندت إليك مسؤولية اختبار «{subject}» يوم {date} على الساعة {time}.',
    examTeacherUnassigned: 'أُلغي إسنادك من اختبار «{subject}» يوم {date}.',
    examScheduled: 'بُرمج لك اختبار «{subject}» يوم {date} على الساعة {time}.',
    examRescheduled: 'تغيّر موعد اختبار «{subject}» إلى {date} على الساعة {time}.',
    examChanged: 'تغيّرت تفاصيل اختبار «{subject}» المبرمج يوم {date}.',
    examCancelled: 'أُلغي اختبار «{subject}» الذي كان يوم {date}.',
    // R124's online paper. Deliberately carries NO {time}: an online
    // assessment has no clock time, and «على الساعة» with nothing after it
    // is how `examScheduled` would have rendered here.
    assessmentPublished: 'أصبح اختبار «{subject}» متاحًا ({date}).',
    gradePublished: 'نُشرت نقطتك في «{subject}» ({date}).',
    theClass: 'الحصة',
    reason: 'السبب: {reason}',
    markRead: 'تم الاطّلاع',
    review: 'مراجعة الطلب',
    openAssessment: 'فتح الاختبار',
  },
  // §4.9 as amended by R75 — the in-app recorder. The wording keeps the
  // phone-upload path visible everywhere the recorder is not available: it is
  // the stated remedy, not a consolation.
  recorder: {
    title: 'تسجيل صوتي',
    // القرار 198 §3 — يُذكر بعد إيقاف التسجيل فقط، حين يتعذّر حفظه.
    completeFields: 'يُرجى ملء الحقول المعلَّمة بـ * لحفظ التسجيل.',
    start: 'بدء التسجيل',
    pause: 'إيقاف مؤقّت',
    resume: 'استئناف',
    stop: 'إنهاء التسجيل',
    save: 'حفظ التسجيل',
    discard: 'حذف التسجيل',
    name: 'اسم التسجيل',
    // R172 §3 — الاسم يُركَّب كاسم تسجيل الحصة: النوع، المادة، من سجّلت، التاريخ والوقت.
    nameHint: 'يُقترح اسم تلقائيًا (المادة، من سجّلت، التاريخ والوقت)، ويمكن تغييره.',
    nameHintNoSuggestion: 'لا يوجد اقتراح هنا. يُرجى كتابة اسم التسجيل قبل الحفظ.',
    nameRequired: 'يُرجى كتابة اسم للتسجيل قبل الحفظ.',
    nameTooLong: 'الاسم أطول من الحد المسموح ({max} حرفًا).',
    // R172 §4 — التسجيل يستمرّ وإن أُطفئت الشاشة أو غادرتِ الصفحة؛ ما يُلتقط يُحفظ في
    // الهاتف كل عشر ثوانٍ، فلا يضيع بإعادة تحميل الصفحة.
    keepsGoing:
      'التسجيل مستمرّ. تبقى الشاشة مضاءة أثناء التسجيل، ويمكن مغادرة هذه الصفحة أو قفل الهاتف دون أن يتوقّف — يُحفظ ما يُلتقط في الهاتف كل عشر ثوانٍ. على آيفون قد يوقفه قفل الشاشة؛ يظهر هنا تنبيه إن حدث ذلك.',
    captureGap: 'أوقف المتصفّح الالتقاط لفترة أثناء التسجيل، فقد يكون جزء منه ناقصًا. يُنصح بالاستماع إليه قبل الحفظ.',
    wasBackgrounded: 'جرت مغادرة هذه الصفحة أثناء التسجيل، فقد يكون فيه نقص. يُنصح بالاستماع إليه قبل الحفظ.',
    restored: 'وُجد تسجيل لم يُحفظ من المرة السابقة. يمكن حفظه أو حذفه.',
    restoredCutOff: 'وُجد تسجيل لم يُحفظ من المرة السابقة؛ أُغلقت الصفحة أثناءه فقد ينقصه آخره. يمكن حفظه أو حذفه.',
    elsewhere: 'هناك تسجيل جارٍ من «{label}». يُرجى إنهاؤه أولًا من الشريط أسفل الشاشة.',
    returnTo: 'العودة إلى {label}',
    returnToSave: 'يُرجى إكمال حقول التسجيل في صفحته قبل الحفظ.',
    barLabel: 'التسجيل الجاري',
    barWhere: 'تسجيل من «{label}»',
    micDenied: 'تعذّر الوصول إلى الميكروفون. يُرجى التحقّق من إذن المتصفّح، أو التسجيل بالهاتف ثم رفع الملف.',
    saveFailed: 'تعذّر حفظ التسجيل. التسجيل ما يزال محفوظًا هنا — يُرجى إعادة المحاولة.',
    unsupported: 'المتصفّح الحالي لا يدعم التسجيل الصوتي. يمكن التسجيل بالهاتف ثم رفع الملف من «رفع مادة جديدة».',
    state: {
      idle: 'متوقّف',
      recording: 'جارٍ التسجيل',
      paused: 'موقوف مؤقّتًا',
      stopped: 'انتهى التسجيل، لم يُحفظ بعد',
      saving: 'جارٍ الحفظ',
    },
  },
  calendar: {
    occurrenceUnavailable: 'هذا الموعد غير متاح. ربما حُذف أو تغيّرت صلاحية الاطّلاع عليه.',
    detailsStatus: 'الحالة',
    title: 'الجدول الزمني',
    lede: 'مواعيد الحلقات الأسبوعية والأنشطة والمناسبات في مقرات الجمعية.',
    branchLabel: 'الفرع',
    allBranches: 'الكل',
    categoryLabel: 'الفئة',
    allCategories: 'الكل',
    levelLabel: 'المستوى',
    allLevels: 'الكل',
    monthLabel: 'الشهر',
    today: 'اليوم',
    // Short visible labels; the long forms below are the accessible names.
    // Each long name CONTAINS its short label, which keeps voice control working
    // (WCAG 2.5.3 Label in Name) — a user saying "السابق" still matches.
    navPrevious: 'السابق',
    navNext: 'التالي',
    navLabel: 'تنقّل بين الأشهر',
    // R177 §4 — the group's accessible name only; the toggle it labelled is gone.
    filtersLabel: 'تصفية الجدول',
    // القرار 264 — على الهاتف يتغيّر الشهر بالسحب، فيُقال ذلك.
    swipeHint: 'السحب يمينًا أو يسارًا يغيّر الشهر',
    mineEmpty: 'لا شيء في تقويمك هذا الشهر.',
    // نوع العنصر كما تعرضه الشارة في الجدول — نفس مفردات الجدولة.
    kind: {
      session: 'حصة',
      event: 'نشاط',
      exam: 'اختبار',
    },
    // R84 — «قائمة» جدول في كل السطوح: نفس لغة الجداول في المنصّة كلها.
    table: {
      caption: 'عناصر هذا الشهر',
      kind: 'النوع',
      title: 'العنوان',
      date: 'التاريخ',
      time: 'الوقت',
      level: 'المستوى',
      subject: 'المادة',
      audience: 'المعنيون',
      branch: 'المقر',
      room: 'القاعة',
      noBranch: 'خارج المقرات',
    },
    // تصفية موحّدة لكل التقاويم: نفس الحقول تصفّي «قائمة» و«تقويم» معاً.
    filters: {
      all: 'الكل',
      subject: 'المادة',
      type: 'النوع',
      /* R110 — the النوع filter offers the live catalogue, so a link saved
         against a type since retired has a value with no option. Naming it
         beats an empty control, which reads as *no filter* while the results
         are in fact still narrowed. */
      retiredType: 'نوع لم يعد مستعملًا',
      group: 'المجموعة',
      circle: 'الحلقة',
      // R176 §4 — a class or a sitting is about a Surah; an activity is not.
      surah: 'السورة',
    },
    previousMonth: 'الشهر السابق',
    nextMonth: 'الشهر التالي',
    dayDialogTitle: 'أنشطة اليوم',
    selectedDayEmpty: 'لا توجد أنشطة في هذا اليوم.',
    gridLabel: 'شبكة الشهر',
    loading: 'جارٍ تحميل الجدول…',
    error: 'تعذّر تحميل الجدول حالياً.',
    monthEmpty: 'لا توجد أنشطة مسجّلة في هذا الشهر.',
    // §4.4 — a cancelled occurrence STAYS on the calendar and says so: the
    // calendar's job is to report that a class is not happening, not to hide
    // that it was scheduled.
    cancelled: 'ملغاة',
    // R136 — إتاحة الاختبار عن بُعد، مستقلة عن ظهوره في التقويم.
    examNotYetOpened: 'لم يُفتح هذا الاختبار بعد.',
    examOpensAt: 'يُفتح هذا الاختبار في:',
    examStart: 'بدء الاختبار',
    // Owner-reported, 2026-09-16 — once the sitting's own end time has
    // passed, بدء الاختبار is withdrawn; a student/parent sees this instead.
    examView: 'عرض الاختبار',
    allDay: 'طوال اليوم',
    eventCount: 'عدد الأنشطة',
    kindExam: 'اختبار',
    kindSession: 'حصة',
    // المراجعة 179 §6 — السورة على بطاقة الشهر، بالكلمة نفسها التي يركّب بها الخادم العنوان.
    // القرار 209 — أسماء الأشهر الهجرية، لترجمة الصفحات العامة (العربية تقرأ ما يرسله الخادم).
    hijriMonths: ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'],
    chipSurah: 'سورة {surah}',
    // القرار 208 — أكثر من سورة في جزء واحد؛ أكثر من أربع: الأولى … الأخيرة.
    chipSurahs: 'السور: {surahs}',
    // المراجعة 238 — المسار الذي وُجِّه إليه العنصر.
    chipTrack: 'المسار: {tracks}',
    kindEvent: 'نشاط',
    hijriUnavailable: 'لم يُسجَّل التاريخ الهجري لهذا الشهر بعد.',
    detailsTitle: 'تفاصيل النشاط',
    detailsItemTitle: 'العنوان',
    // المراجعة 165 §2 — السور التي تتناولها الحصة أو الاختبار.
    detailsSurahs: 'السور',
    detailsDate: 'التاريخ',
    detailsTime: 'التوقيت',
    detailsKind: 'النوع',
    detailsBranch: 'الفرع',
    detailsRoom: 'القاعة',
    detailsCategory: 'الفئة',
    detailsTrack: 'المسار',
    detailsLevel: 'المستوى',
    // R176 §3 — the two dimensions the dialog could not name before.
    detailsGroup: 'المجموعة',
    detailsCircle: 'الحلقة',
    detailsRecurrence: 'التكرار',
    detailsInstructors: 'المؤطِّرات',
    // Owner-reported, 2026-09-16 — an exam's own staff, named apart from
    // المؤطِّرات: they supervise the sitting, they do not teach it.
    detailsSupervisors: 'المشرفون',
    detailsVisibility: 'مستوى الظهور',
    openDetails: 'عرض التفاصيل',
    visibilityPublic: 'عام',
    visibilityPrivate: 'خاص',
    visibilityHidden: 'مخفي',
    // The recurrence enum (§4.4). `biweekly_alternating` is named for what it
    // means — a week on, a week off — rather than transliterated, because it is
    // the pattern the SRS singles out as needing explicit modelling.
    recurrence: {
      none: 'لا يتكرر',
      daily: 'يومي',
      weekly: 'أسبوعي',
      biweekly_alternating: 'أسبوع بأسبوع (بالتناوب)',
      yearly: 'سنوي',
    },
    months: [
      'يناير',
      'فبراير',
      'مارس',
      'أبريل',
      'ماي',
      'يونيو',
      'يوليوز',
      'غشت',
      'شتنبر',
      'أكتوبر',
      'نونبر',
      'دجنبر',
    ],
    // BR-17: the week starts Monday, everywhere.
    weekdaysShort: ['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'],
    // القرار 192 §2 — حرف واحد لكل يوم فوق شبكة منتقي التاريخ الضيقة (الأسماء
    // الكاملة كانت تتراكب)؛ الاسم الكامل يبقى للقارئ الصوتي وفي تلميح الحرف.
    // القرار 264 — على الهاتف: الاسم بلا «ال»، فلا ينكسر في عمود ضيق.
    weekdaysTiny: ['اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت', 'أحد'],
    weekdayLetters: ['ن', 'ث', 'ر', 'خ', 'ج', 'س', 'ح'],
  },
  /**
   * **The platform's ONE date picker** (2026-09-05) — replacing every native
   * `<input type="date">`. Reuses `calendar.months` and `calendar.weekdaysShort`
   * rather than a second set of names, so the two can never disagree about what
   * a month is called.
   *
   * **Names, not sentences.** The drill-down header ("اختيار الشهر" /
   * "اختيار السنة") is an accessible-name PREFIX composed with the visible
   * month/year at render time — the same "long name CONTAINS the short label"
   * rule `calendar.navPrevious`/`navNext` already state, so voice control still
   * matches the button by what it visibly says.
   */
  datePicker: {
    // Shown inside the empty control — the Arabic answer to a native
    // `type="date"` input's browser-locale `mm/dd/yyyy` placeholder.
    placeholder: 'يوم / شهر / سنة',
    previousMonth: 'الشهر السابق',
    nextMonth: 'الشهر التالي',
    previousYear: 'السنة السابقة',
    nextYear: 'السنة التالية',
    previousYears: 'السنوات السابقة',
    nextYears: 'السنوات التالية',
    chooseMonth: 'اختيار الشهر',
    chooseYear: 'اختيار السنة',
    today: 'اليوم',
  },
  // NEW N — «شركاؤنا». القسم لا يظهر أصلاً إن لم يكن هناك شريك ظاهر.
  /**
   * NEW P — الصفحتان القانونيتان.
   *
   * كل جملة هنا تصف ما تفعله المنصة فعلاً: نطاقات Google التي تطلبها، والبيانات
   * التي يجمعها §4.1، وما يبقى وما يُزال عند الحذف (R111). وكل ما هو من شأن
   * الجمعية أو محاميها مُعلَّم صراحةً ولم يُختلق.
   */
  legal: {
    navLabel: 'روابط قانونية',
    ownerInput: '⚠ معلومة مطلوبة من الجمعية — لم تُحدَّد بعد.',
    pendingNote:
      'هذه الصفحة تصف ما تقوم به المنصة تقنياً. البنود المُعلَّمة أعلاه بانتظار ما تعتمده الجمعية ومستشارها القانوني.',
    // R138 §12/§13 — the page is dynamic now (see pages/legal.tsx): these are
    // its two new states. §14.4 — declared as a state, never a blank page and
    // never invented text standing in for it.
    notPublished:
      'لم تُنشر بعد صيغة معتمدة من هذه الصفحة. سيراجع فريق الجمعية النص قريباً.',
    publishedOn: 'معمول بها منذ {date}',

    privacyTitle: 'سياسة الخصوصية',
    privacyLede: 'ما الذي نجمعه، ولماذا، وإلى متى يبقى.',
    privacyWhoHeading: 'من نحن',
    privacyWhoBody: 'منصة بذور الأمل تديرها الجمعية لتنظيم أنشطتها التعليمية وتسجيل المستفيدين والمستفيدات.',
    privacyGoogleHeading: 'الدخول عبر حساب Google',
    privacyGoogleBody:
      'الدخول إلى المنصة يتم عبر Google. نطلب من Google نطاقين اثنين فقط: openid و email — أي معرّف الحساب وعنوان البريد الإلكتروني. لا نطلب الاسم ولا صورة الملف الشخصي ولا البريد ولا جهات الاتصال ولا الملفات ولا أي نطاق آخر.',
    privacyGoogleLimited:
      'نستعمل بيانات حساب Google للتعرّف عليك عند الدخول ولربط حسابك بسجلك لدى الجمعية فقط. لا تُستعمل في الإعلانات، ولا تُباع، ولا تُشارك مع أي جهة أخرى.',
    privacyCollectHeading: 'ما الذي نجمعه',
    privacyCollectBody:
      'الاسم، والبريد الإلكتروني، ورقم الهاتف إن أُدخل، والفرع والفئة والمستوى المسجَّل فيه، والسجل التعليمي: الحضور والنقاط وما أُنجز من الحفظ. وسجلات الموافقة التي تُمنح أو تُسحب.',
    privacyChildrenBody:
      'حساب الطفل القاصر يُدار من طرف وليّ أمره المرتبط به، ولا يملك الطفل حساب دخول خاصاً به. الموافقة تُسجَّل باسم من منحها.',
    privacyUseHeading: 'لماذا نستعملها',
    privacyUseBody:
      'لتنظيم الدروس والحلقات، ولتسجيل الحضور والنقاط وتقدّم الحفظ، وللتواصل معك بخصوص أنشطتك. ولا نستعملها لغير ذلك.',
    privacyNoSaleBody: 'لا نبيع بياناتك ولا نستعملها في الإعلانات ولا نشاركها مع أطراف ثالثة.',
    privacyRetentionHeading: 'الحذف وما يبقى بعده',
    // R133 (2026-09-05) superseded R111's three-day account window with ONE
    // seven-day window for every soft delete, account included — this draft
    // must state the CURRENT rule, not the one it replaced.
    privacyRetentionBody:
      'يمكن لصاحب الحساب حذفه مباشرةً من صفحة «حسابي». عند الحذف تُنهى الجلسات فوراً ويمكن استرجاع الحساب خلال سبعة أيام، ثم تُزال البيانات الشخصية — الاسم والبريد والهاتف — نهائياً.',
    privacyDeletionBody:
      'ما لا يُحذف: السجل التعليمي (النقاط والحفظ والحضور والتسجيلات في المستويات)، وسجلات الموافقة، وسجلات حماية الطفولة، وسجل العمليات الإداري. تبقى هذه محفوظة لدى الجمعية مرتبطة بسجلٍ لم يعد يحمل هويتك. نقول هذا بوضوح لأن واجهة تَعِد بحذفٍ كاملٍ بينما يحتفظ النظام بالسجل تكون قد ضلّلتك.',
    privacyRetentionPending:
      '⚠ مدة الاحتفاظ بهذه السجلات المحفوظة لم تُحدَّد بعد، وهي من شأن الجمعية ومستشارها القانوني.',
    privacyRightsHeading: 'حقوقك',
    privacyRightsBody:
      'يمكن الاطّلاع على البيانات وتعديل ما هو قابل للتعديل من صفحة «حسابي»، وحذف الحساب، وسحب الموافقات الممنوحة.',

    termsTitle: 'شروط الاستعمال',
    termsLede: 'ما تلتزم به المنصة، وما نطلبه منك.',
    termsWhoHeading: 'الجهة المشغّلة',
    termsWhoBody: 'تُشغَّل هذه المنصة من طرف الجمعية لفائدة مستفيديها ومستفيداتها وأطرها.',
    termsAccountsHeading: 'الحسابات',
    termsAccountsBody:
      'الدخول عبر حساب Google. الحساب شخصي، ولا يجوز مشاركته. وليّ الأمر يتصرّف نيابة عن الطفل القاصر عبر حسابه الخاص.',
    termsApprovalBody:
      'التسجيل طلبٌ تراجعه إدارة الجمعية: قد يُقبل أو يُرفض، والرفض يُعلَّل. الأدوار والصلاحيات تمنحها الإدارة ولا تُكتسب بالتسجيل.',
    termsUseHeading: 'الاستعمال المقبول',
    termsUseBody:
      'المنصة مخصّصة لتنظيم أنشطة الجمعية التعليمية. لا يجوز استعمالها لغير ذلك، ولا محاولة الوصول إلى بيانات لا تخصّك.',
    termsContentBody:
      'المحتوى التعليمي المنشور على المنصة ملك للجمعية أو لأصحابه، ويُتاح لك للاستفادة الشخصية داخل إطار أنشطتها.',
    termsEndHeading: 'إنهاء الحساب',
    termsEndBody:
      'يمكن حذف الحساب في أي وقت. وللإدارة أن توقف حساباً أو تحذفه عند الإخلال بهذه الشروط. ما يبقى بعد الحذف موضّح في سياسة الخصوصية.',
    termsLawHeading: 'القانون المطبَّق',
    // Genuinely unresolved (§20 rule 9: never invented) — marked, not guessed.
    termsLawBody:
      '⚠ القانون المطبَّق على هذه الشروط والجهة القضائية المختصة عند النزاع معلومة مطلوبة من الجمعية ومستشارها القانوني، ولم تُحدَّد بعد.',
  },

  programs: {
    // R177 §2 — the eyebrow «برامجنا» was withdrawn: it repeated the title.
    title: 'برامجنا التعليمية',
    empty: 'لم تُسجَّل أي فئات أو مستويات بعد.',
    error: 'تعذّر تحميل البرامج التعليمية حالياً.',
    noLevels: 'لم تُسجَّل مستويات لهذه الفئة بعد.',
    // R170 — عدد المستويات في رأس بطاقة الفئة.
    levelCount: { one: 'مستوى واحد', two: 'مستويان', few: '{n} مستويات', many: '{n} مستوى' },
    subjectsLabel: 'المواد:',
    // المراجعة 183 §1 — الدورات الموسمية، منفصلة عن مواد البرنامج.
    seasonalLabel: 'دورات موسمية:',
    surahsLabel: 'مقرر الحفظ:',
    // المراجعة 180 — «رحلة التعلّم»: مسار يصعد من أول مستوى في أصغر فئة إلى القمة.
    journey: {
      navLabel: 'الانتقال إلى فئة',
      panelLabel: 'رحلة التعلّم — تُمرَّر أفقيًا',
      back: 'رجوع على المسار',
      forward: 'تقدّم على المسار',
      // المراجعة 181 §2 — بصيغة محايدة: الفئة الأولى للبنات والبنين معًا.
      start: 'نقطة الانطلاق',
      // المراجعة 184 §2 — «فئة الطفل»: اسم الفئة كما أدخلته المشرفة، بلا ترقيم؛
      // ولا صفة للجمهور («للفتيات فقط»…): وصف الفئة هو ما يقولها.
      categoryTitle: 'فئة {name}',
      // المراجعة 181 §6 — المقدار بالأحزاب كما تحسبه الجمعية، أو بعدد السور عند غيابه.
      // المراجعة 182 §3 — يسبقه اسم المواد التي تُدرَّس بالسور («حفظ وتفسير: 10 أحزاب»).
      memorisationFallback: 'مقرر الحفظ',
      hizbOne: 'حزب واحد',
      hizbTwo: 'حزبان',
      hizbFew: '{n} أحزاب',
      hizbMany: '{n} حزبًا',
      // القرار 199 §8 — «11 سورة» لا «11 سور».
      surahAmount: { one: 'سورة واحدة', two: 'سورتان', few: '{n} سور', many: '{n} سورة' },
      surahsMore: 'عرض بقية السور',
      surahsLess: 'عرض أقل',
      // المراجعة 182 §1 — المواد المشتركة بين مستويات الفئة، تُذكر مرة تحت اسمها.
      sharedSubjects: 'مواد مشتركة في كل المستويات:',
      directEntry: 'يمكن الالتحاق بفئة {category} مباشرة من مستواها الأول، دون المرور بالفئة السابقة.',
      directEntryShort: 'التحاق مباشر بـ«{step}»',
      // المراجعة 233 — مسار من مسارَي الفئة مرحلةً مستقلة.
      trackTitle: '{category} — {track}',
      track: { younger: 'صغار', older: 'كبار' },
      preparatory: 'برنامج تمهيدي',
      preparatoryLeadsTo: 'يقود إلى «{step}»، ولا يُشترط للالتحاق المباشر بها.',
      graduation: 'إتمام الفئة',
      graduationLabel: 'إتمام فئة {category}',
      // المراجعة 231 — لا «وتتواصل الرحلة» بعد أي فئة.
      graduationText: 'بعد آخر مستوى، يكتمل برنامج {category}.',
      // المراجعة 182 §4 — اسم المجموعة لقارئ الشاشة فقط؛ لا عنوان مرئي فوق الصورة.
      summit: 'قمة الرحلة',
      summitQuestion: 'متى يحين دورُك؟',
      // المراجعة 245 — تخرّج فئة النساء: «المتخرّجات».
      summitText: 'في نهاية الرحلة، زيّ التخرّج بانتظار المتخرّجات.',
      attireAlt: 'زيّ تخرّج حَفَظة القرآن في جمعية بذور الأمل، معروض في خزانة زجاجية.',
    },
    // المراجعة 185 §5 — الرحلة بملء الشاشة: الفئات، ثم مستويات الفئة المختارة
    // بطاقةً بعد بطاقة، ثم التخرّج تحت القصاصات، ثم السؤال.
    show: {
      open: 'عرض بملء الشاشة',
      title: 'رحلة التعلّم',
      close: 'إغلاق',
      pickCategory: 'اختيار فئة لبدء رحلتها',
      next: 'التالي',
      // المراجعة 188 §5 — خطوة إلى الوراء في كل شاشة.
      back: 'السابق',
      again: 'العودة إلى الفئات',
    },
    textView: {
      open: 'عرض جميع البرامج',
      title: 'جميع البرامج التعليمية',
      lede: 'الفئات بترتيب الرحلة، ومدى أعمارها، ومستوياتها بالترتيب مع ما يُدرَّس في كل مستوى.',
    },
  },
  partners: {
    // R177 §2 — «شركاؤنا» withdrawn, same reason.
    title: 'شركاء بذور الأمل',
    lede: 'الجهات التي تعمل معنا.',
  },
  branches: {
    // R177 §2 — «أين تجدنا» withdrawn, same reason.
    title: 'فروعنا ومعلومات التواصل',
    lede: 'تُقام الحلقات في مقرات الجمعية بمراكش. يمكن زيارتنا أو التواصل معنا خلال أوقات العمل.',
    viewOnMap: 'عرض الموقع على الخريطة',
    mapUnavailable: 'لم يُسجَّل موقع هذا المقر على الخريطة بعد.',
    empty: 'لم تُسجَّل أي مقرات بعد.',
    error: 'تعذّر تحميل معلومات المقرات حالياً.',
  },
  auth: {
    // §4.1: one screen serves rejected, suspended and soft-deleted accounts
    // (Revision 16) — deliberately one message and one key.
    deactivatedTitle: 'الحساب غير مُفعّل',
    deactivatedBody: 'الحساب غير مُفعّل — يرجى التواصل مع إدارة الفرع.',
    // §2.1: a dedicated, prominently styled full-page status screen.
    pendingTitle: 'الحساب في انتظار الموافقة',
    pendingBody:
      'تم استلام الطلب بنجاح. ستراجعه إدارة الجمعية، ولا يمكن الوصول إلى بيانات المنصة قبل الموافقة.',
    // §4.1b step 7 — the four callback failure keys.
    errorUserDenied: 'تم إلغاء تسجيل الدخول. يمكن المحاولة مرة أخرى.',
    errorStateMismatch: 'انتهت صلاحية الجلسة أثناء تسجيل الدخول. يرجى المحاولة من جديد.',
    errorOauthUnavailable: 'خدمة تسجيل الدخول غير متاحة حالياً. يرجى المحاولة بعد قليل.',
    errorEmailUnverified: 'لم يتم التحقق من البريد الإلكتروني لدى Google.',
    errorAccountDeactivated: 'الحساب غير مُفعّل — يرجى التواصل مع إدارة الفرع.',
    retry: 'إعادة المحاولة',
  },
  // §5.5 / §4.1 — the unified registration form. The applicant chooses a
  // Branch and nothing else organisational (Revision 39).
  register: {
    title: 'طلب الانضمام',
    lede: 'يُرجى ملء البيانات التالية. ستراجع إدارة الجمعية الطلب قبل تفعيل الحساب.',
    // القرار 168 §1 — استمارة واحدة، عدّة صفات، ويُبتّ في كل صفة على حدة.
    rolesLegend: 'المطلوب',
    // R170 §2 — القائمة مغلقة، و«أسجّل نفسي كمستفيدة» مختارة مسبقًا.
    rolesLabel: 'اختيار الطلب',
    stepChoose: 'اختيار المطلوب',
    stepFill: 'ملء البيانات',
    stepReview: 'مراجعة الإدارة للطلب',
    optionalTitle: 'بيانات اختيارية',
    rolesHint: 'يُرجى فتح القائمة واختيار كل ما ينطبق. تُطلب البيانات مرة واحدة، وتبتّ الإدارة في كل طلب على حدة.',
    role: {
      student: 'أسجّل نفسي كمستفيد(ة)',
      guardian: 'أسجّل أبنائي',
      teaching: 'أسجّل نفسي مع هيئة التدريس والمساعدة في التدريس',
      administration: 'أسجّل نفسي مع هيئة الإدارة والمساعدة في الإدارة',
    },
    errRoles: 'يُرجى اختيار طلب واحد على الأقل.',
    // R170 §6 — الفئة ومن يحمل الحساب.
    errCategoryGuardianManaged: 'هذه الفئة يُسجَّل فيها الأبناء من طرف وليّ الأمر. يُرجى اختيار فئة أخرى، أو استعمال «أسجّل أبنائي».',
    errCategoryOwnLogin: 'هذه الفئة لأصحاب الحسابات الخاصة، ولا يُسجَّل فيها الأبناء. يُرجى اختيار فئة أخرى للابن/الابنة.',
    firstTimeLabel: 'هل هذا أول التحاق بالجمعية؟',
    firstTimeYes: 'نعم، هذه أول مرة',
    firstTimeNo: 'لا، سبق لي الالتحاق',
    firstTimeHint: 'إن سبق الالتحاق بالجمعية، فالإدارة تعرف المستوى السابق وتعتمده.',
    circles: {
      label: 'ترتيب حلقات الحفظ المناسبة',
      hint: 'يُرجى اختيار حلقة أو أكثر مما يناسب الوقت المتاح، وترتيبها من الأنسب إلى الأقل مناسبة. هذا اختيار تستأنس به الإدارة عند التوزيع، وليس حجزًا لمقعد.',
      orderLabel: 'ترتيب الحلقات المختار',
      moveUp: 'تقديم',
      moveDown: 'تأخير',
      remove: 'إزالة',
      fixed: 'حصص هذا المستوى التي لا اختيار فيها:',
    },
    errCircles: 'يُرجى اختيار حلقة واحدة على الأقل وترتيب الحلقات المختارة.',
    errCircleGone:
      'إحدى الحلقات المرتَّبة لم تعد متاحة. يُرجى إعادة اختيار «أول مرة» لتحديث القائمة ثم الترتيب من جديد.',
    administrationLegend: 'طلب الالتحاق بهيئة الإدارة',
    administrationNotice:
      'هذا طلب تراجعه مديرة النظام. هي التي تحدّد الصفة الإدارية ونطاقها إن قبلت الطلب، ولا يمنح إرسال الاستمارة أي صلاحية.',
    administrationBranchLabel: 'المقر المفضَّل للعمل',
    administrationBranchEmpty: 'بدون',
    administrationBranchHint: 'اختياري. القرار النهائي في المقر والصفة لمديرة النظام.',
    kindLabel: 'نوع التسجيل',
    kindAdult: 'أُسجّل نفسي',
    kindParentChild: 'أُسجّل أبناءً أو بنات بصفتي وليّ أمر',
    kindTeacher: 'أرغب في الالتحاق بهيئة التأطير',
    // R132 — المستفيدة التي بلغت 18 وتملك سجلاً سابقاً بلا حساب دخول.
    kindSelfManaged: 'لديّ سجل سابق في الجمعية وأريد حساباً خاصاً بي',
    selfManagedLegend: 'تحويل الحساب إلى حساب مستقل',
    selfManagedBack: 'ليس لديّ سجل سابق — العودة إلى التسجيل',
    selfManagedNotice:
      'في حال وجود تسجيل سابق في الجمعية وبلوغ 18 سنة، يمكن ربط ذلك السجل بحساب Google هذا. التحقق من Google لا ينقل الحساب فوراً: تراجع الإدارة الطلب وتتحقق من الهوية، وبعد الموافقة يبقى السجل التعليمي كاملاً على الحساب نفسه.',
    selfManagedCode: 'رقم التسجيل',
    selfManagedCodeHint: 'الرقم الذي سلّمته الجمعية، على شكل BA-XXXXX. في حال عدم توفّره، يُرجى التواصل مع الإدارة.',
    selfManagedSubmit: 'إرسال طلب التحويل',
    selfManagedSent:
      'وصل الطلب. ستراجعه الإدارة وتتواصل بشأنه؛ لن يتغيّر شيء في الحساب قبل الموافقة.',
    errSelfManagedCode: 'يُرجى إدخال رقم التسجيل بالشكل BA-XXXXX.',
    // الرفض موحّد عمداً: تمييز «لا يوجد» عن «غير مؤهّلة» يكشف معلومات عن شخص آخر.
    errSelfManagedUnavailable:
      'تعذّر إرسال الطلب بهذا الرقم. يُرجى التحقّق منه أو التواصل مع الإدارة.',
    errSelfManagedBound: 'حساب Google هذا مرتبط أصلاً بحساب في المنصة. يُرجى تسجيل الدخول مباشرة.',
    errSelfManagedPending: 'يوجد طلب قيد المراجعة بالفعل.',
    categoryLabel: 'الفئة',
    categoryEmpty: 'اختيار…',
    categoryHint: 'المرحلة التعليمية المطلوبة. تُقترح منها المستويات عند الموافقة، والقرار النهائي للإدارة.',
    errCategory: 'يُرجى اختيار الفئة.',
    // يُقال صراحةً: الطلب لا يمنح شيئًا، والصفة تُسنَد بعد الموافقة.
    teacherNotice:
      'سيصل الطلب إلى الإدارة لمراجعته. لا يمنح إرسال الطلب أي صلاحية؛ تُسنَد صفة المؤطِّرة عند الموافقة.',
    framingLegend: 'تفضيلات التأطير',
    framingModeLabel: 'طريقة التأطير المتاحة',
    framingModeEmpty: 'اختيار…',
    framingMode_in_person: 'حضوري',
    framingMode_online: 'عن بُعد',
    framingMode_both: 'حضوري وعن بُعد',
    framingModeHint: 'هذه قدرة عامة قبل الموافقة، وليست جدولاً أسبوعياً ولا تمنح صلاحية.',
    framingBranchesLabel: 'المقرات التي يمكنني التأطير فيها',
    framingBranchesHint: 'يمكن اختيار مقر واحد أو عدة مقرات.',
    framingBranchesEmpty: 'بدون',
    errFramingMode: 'يُرجى اختيار طريقة التأطير المتاحة.',
    errFramingBranches: 'يُرجى اختيار مقر واحد على الأقل، أو اختيار كل المقرات.',
    kindHint: 'هذا السؤال عن **مَن** يُسجَّل، لا عن المرحلة التعليمية؛ تُحدَّد الفئة في الأسفل.',
    you: 'البيانات الشخصية',
    parent: 'بيانات ولي الأمر',
    child: 'بيانات الابن/الابنة',
    // R62.1 — one request may carry several children, decided one at a time.
    childAdd: 'إضافة ابن/ابنة',
    childRemove: 'حذف هذا الابن/الابنة',
    // R62.7 — informs the placement decision; it never decides it. The hint
    // says so, because a parent who believes this chooses the Category will
    // answer strategically rather than truthfully.
    schoolingStage: 'المستوى الدراسي الحالي (اختياري)',
    schoolingStageChoose: 'اختيار…',
    schoolingStageHint: 'يساعد الإدارة على اقتراح الفئة المناسبة، ولا يحدّدها تلقائياً.',
    schoolingStage_pre_primary: 'التعليم الأوّلي',
    schoolingStage_primary: 'الابتدائي',
    schoolingStage_middle: 'الإعدادي',
    schoolingStage_high: 'الثانوي',
    schoolingStage_post_secondary: 'ما بعد الثانوي',
    schoolingStage_not_in_school: 'غير متمدرس',
    // Revision 40 — matching how Moroccan administrative records read.
    firstNameArabic: 'الاسم الشخصي',
    lastNameArabic: 'الاسم العائلي',
    // Revision 41 — split like the Arabic pair. Optional, but as a pair.
    firstNameFrench: 'الاسم الشخصي بالفرنسية (اختياري)',
    lastNameFrench: 'الاسم العائلي بالفرنسية (اختياري)',
    frenchPairHint: 'اختياريان معاً: يُرجى إدخال الاسمين بالفرنسية أو ترك الحقلين فارغين.',
    errFrenchPair: 'يرجى إدخال الاسمين معاً بالفرنسية، أو تركهما فارغين.',
    nickname: 'الكنية (اختياري)',
    nicknameHint: 'تُستعمل داخلياً للبحث فقط.',
    phone: 'رقم الهاتف',
    phoneOptional: 'رقم الهاتف (اختياري للحسابات الحالية)',
    phoneHint: 'أرقام وعلامة + والمسافات فقط.',
    sex: 'الجنس',
    // R130 — تاريخ ميلاد كامل لكل مستفيدة؛ العمر يُحسب عند الحاجة ولا يُخزَّن.
    birthDate: 'تاريخ الميلاد',
    birthDateHint: 'يُستعمل لتحديد الفئة العمرية المناسبة عند التسجيل.',
    errBirthDateFuture: 'تاريخ الميلاد لا يمكن أن يكون في المستقبل.',
    errBirthDateInvalid: 'يُرجى إدخال تاريخ صحيح.',
    sexFemale: 'أنثى',
    sexMale: 'ذكر',
    // Revision 39 — the one organisational choice the applicant makes.
    branchLegend: 'المقر',
    branchLabel: 'المقر المطلوب',
    branchEmpty: 'اختيار…',
    branchHint: 'المقر المرغوب في الالتحاق به. يحدّد المشرف الحلقة بعد الموافقة.',
    consentLegend: 'الموافقات',
    // Split so the statute can be a real button inside the sentence, opening
    // the explanation. A checkbox that names a law and explains nothing is one
    // people tick without understanding — the opposite of informed consent.
    /**
     * **The three keys that used to build the consent sentence are gone**
     * (R119): the wording a person agrees to is now a stored
     * `LegalConsentText`, rendered verbatim, and is not composed on the client.
     * What remains here is the LINK to the plain-language explanation, which is
     * interface rather than the statement being accepted.
     */
    /**
     * **A LABEL, not the statement agreed to** (Owner, 2026-09-02).
     *
     * It names *which* consent this is, the way a field label names a field.
     * The statement is the stored `LegalConsentText` wording revealed by the
     * disclosure below it, which is never summarised or rewritten. Anybody
     * looking for *what an applicant agreed to* must read the version record,
     * never this key.
     */
    consentTitle: 'الموافقة على معالجة المعطيات ذات الطابع الشخصي',
    consentReadHint:
      'يرجى الاطلاع على نص الموافقة المتعلق بمعالجة معطياتك الشخصية قبل إرسال الطلب.',
    // Each label states what the NEXT press does — the disclosure convention.
    consentTextShow: 'قراءة نص الموافقة كاملاً',
    consentTextHide: 'إخفاء نص الموافقة',
    consentLawExplain: 'ما هو القانون 09-08؟',
    lawTitle: 'حماية بياناتك الشخصية — القانون 09-08',
    lawIntro:
      'القانون 09-08 هو القانون المغربي المتعلق بحماية الأشخاص الذاتيين تجاه معالجة المعطيات ذات الطابع الشخصي. هذا ملخّص بلغة مبسّطة لما نجمعه ولماذا.',
    lawWhyTitle: 'لماذا نجمع هذه البيانات؟',
    lawWhyBody:
      'لتسجيلك في الحلقات ومتابعة تقدّمك الدراسي، وللتواصل معك بخصوص المواعيد والأنشطة. دون هذه البيانات لا يمكن للجمعية أن تفتح لك حساباً أو أن تسجّلك في حلقة.',
    lawWhatTitle: 'ما الذي نحتفظ به؟',
    lawWhat1: 'اسمك ورقم هاتفك وبريدك الإلكتروني.',
    lawWhat2: 'المقر الذي اخترته، والحلقة التي تُسنَد إليك بعد الموافقة.',
    lawWhat3: 'متابعة الحفظ والنتائج الخاصة بك.',
    lawWhat4: 'قرارك بشأن الموافقات، وتاريخ تسجيله.',
    lawWhoTitle: 'من يمكنه الاطّلاع عليها؟',
    lawWhoBody:
      'المؤطِّرات والمسؤولات في الجمعية، كلٌّ في حدود عملها فقط: المؤطِّرة ترى المستفيدين والمستفيدات في حلقتها، والمسؤولة ترى فرعها. لا تُنشر بياناتك ولا تُباع ولا تُشارَك مع أي جهة خارجية.',
    lawUseTitle: 'هل تُستعمل لغرض آخر؟',
    lawUseBody:
      'لا. تُستعمل حصراً لتدبير شؤون الجمعية التعليمية. لا نستعملها للإشهار ولا نرسل بها رسائل تجارية.',
    lawRightsTitle: 'ما هي حقوقك؟',
    lawRightsBody: 'يمنحك القانون 09-08 حقوقاً يمكنك ممارستها في أي وقت:',
    lawRight1: 'الاطّلاع على بياناتك المحفوظة لدينا.',
    lawRight2: 'تصحيح أي معلومة خاطئة أو غير محدَّثة.',
    lawRight3: 'الاعتراض على المعالجة أو طلب حذف بياناتك، في الحدود التي يسمح بها القانون.',
    lawContact:
      'لممارسة أيٍّ من هذه الحقوق، يكفي التواصل مع إدارة الجمعية في أحد مقراتها.',
    consentMedia: 'الموافقة على نشر الصوت/التسجيلات',
    consentMediaChoose: 'اختيار…',
    consentMediaHint: 'قرارك مسجَّل في الحالتين — «لا» جواب صحيح ويُحفظ كما هو.',
    submit: 'إرسال الطلب',
    submittedTitle: 'تم استلام طلبك',
    submittedBody: 'طلبك في انتظار موافقة المشرف. سنعلمك عند اتخاذ القرار.',
    // A submitted applicant has an account in `Pending`; signing in shows the
    // status screen (§2.1) rather than nothing, so the link is worth offering.
    submittedNext: 'يمكنك متابعة حالة طلبك بتسجيل الدخول بنفس حساب Google.',
    noTokenTitle: 'لم تكتمل عملية تسجيل الدخول',
    noTokenBody: 'يبدأ التسجيل بالدخول عبر Google. يرجى البدء من جديد.',
    startOver: 'المتابعة عبر Google',
    errRequired: 'هذا الحقل مطلوب.',
    // Marked from the server's own verdict — it named this field, so the
    // applicant is told which one rather than "review the fields".
    errServerField: 'يرجى مراجعة هذا الحقل — لم يقبله الخادم.',
    errTooLong: 'النص طويل جداً.',
    errPhone: 'رقم غير صالح — أرقام وعلامة + والمسافات فقط.',
    errBranch: 'يرجى اختيار المقر.',
    errConsent: 'لا يمكن إنشاء الحساب دون الموافقة على معالجة البيانات.',
    errMediaDecision: 'يرجى اختيار قرار بشأن نشر الصوت.',
    // The token is single-use and short-lived: "try again" would be wrong
    // advice, because retrying the FORM cannot help.
    // البريد مأخوذ: نصيحة «أعيدي تسجيل الدخول» لا تُجدي هنا، لأن العنوان نفسه
    // هو المشكلة.
    emailTaken: 'هذا البريد الإلكتروني مستخدم بالفعل.',
    tokenSpent: 'انتهت صلاحية جلسة التسجيل. يرجى البدء من جديد عبر Google.',
    rejected: 'تعذّر قبول البيانات. يرجى مراجعة الحقول والمحاولة من جديد.',
    failed: 'تعذّر إرسال الطلب حالياً. يرجى المحاولة بعد قليل.',
    /**
     * A configuration gap, not an outage — waiting cannot fix it, so the
     * message says what is missing and who can set it (§2.3 owner task).
     *
     * **R119 named a setting key here**, `legal.consent_text_version`, on a
     * screen a beneficiary reads — rule M, and it is now the wrong remedy as
     * well as the wrong register. It names the screen, which is what somebody
     * can actually act on.
     */
    consentVersionMissing:
      'لا يمكن استقبال الطلبات بعد: لم تُعتمد بعدُ صيغةُ نصّ الموافقة القانوني. يرجى إبلاغ إدارة الجمعية لاعتمادها من إعدادات المنصة.',
    /**
     * R119 — the wording changed while this form was open. Not an error the
     * person made, and not a retry: they must read the new wording and decide
     * about **it**, which is why the message says the text was updated rather
     * than that something failed.
     */
    consentTextSuperseded:
      'تم تحديث نصّ الموافقة القانوني أثناء ملء النموذج. يرجى قراءة النصّ الجديد والموافقة عليه من جديد.',
  },
  teacher: {
    // R83.5 — تقويم المؤطرة الشخصي: حصصها وأنشطتها هي، لا تقويم المنصّة كلّه.
    myCalendar: 'تقويمي',
    schedules: {
      // R72 — the one kind TD-2 grants a مؤطرة on this screen.
      // **«إضافة عنصر»** since the merge: the page now holds her calendar and
      // her classes as well as the activities she may author, and «نشاط جديد»
      // named only the third of those.
      addItem: 'إضافة عنصر',
      empty: 'لا توجد جداول مسندة إليك حالياً.',
    },
    nav: {
      label: 'أقسام التدريس',
      dashboard: 'مساحة التدريس',
      // The BACK OFFICE's words for the same concepts (2026-08-17). «حصصي» and
      // «المحتوى التعليمي» named the same things the admin menu calls «الجدولة»
      // and «مكتبة المحتوى», so one platform had two vocabularies for one
      // concept and a مؤطرة could not tell she was looking at the same feature.
      // The PATHS are unchanged and so is her scope — `/teacher/schedules` and
      // `/teacher/content` — because the words were what differed, not the
      // authorization.
      schedules: 'الجدولة',
      content: 'مكتبة المحتوى',
      assessments: 'بناء الاختبارات',
      // Owner-reported, 2026-09-16 — renamed from «إدخال نقاط الاختبارات» to
      // match `/admin/exam-grades`'s own label exactly, for one name across
      // both dashboards.
      exams: 'نقاط الاختبارات',
      // R85 — «إدخال الحفظ»: the Owner's word, and the operational one. «تتبع»
      // describes watching; this screen is where a مؤطرة RECORDS what was
      // memorised, which is what she comes to it to do.
      // R106 — «المستفيدات» added: WHOSE memorisation. Hers is not what is
      // being recorded, and the bare noun left that open.
      quran: 'إدخال حفظ المستفيدين والمستفيدات',
      // R106 — she states her own availability (the question R88.2 reserved).
      availability: 'إدخال أوقات التوفّر',
      calendar: 'تقويمي',
    },
    /** R106 — «إدخال متى أنا متاحة»: her own availability page. */
    availability: {
      // **Said on the screen, not only in the specification.** R88.3 is the
      // reason this grant is safe, and a مؤطِّرة entering ranges must not
      // believe she has just claimed classes or given herself a timetable.
      planningOnly:
        'هذه بيانات تخطيط: لا تمنح بذاتها أيّ صلاحية ولا تُسند إليك حصة. الإسناد تقرّره الإدارة.',
      // R88.2/R106.2 — what she may teach is the administration's record of
      // her, shown here so the ranges have context, and not editable.
      capabilitiesSaveFailed: 'تعذّر حفظ المواد والفئات. يرجى إعادة المحاولة.',
      noCapabilities: 'لم تسجّل الإدارة مواد بعد.',
      // المراجعة 253 — زرّ «حفظ» واحد للصفحة كلها.
      allSaved: 'حُفظت التغييرات.',
      framingIncomplete: 'يرجى إكمال الحقول المطلوبة في تفضيل التأطير، ثم الحفظ.',
      saveFailed: 'تعذّر الحفظ. يرجى التحقق من الفترات: لا يجوز تداخل فترتين في اليوم نفسه.',
      loadFailed: 'تعذّر تحميل أوقاتك.',
    },
    // **R106 — this menu has no groups.** «التدريس», «الجدولة» and «المحتوى»
    // were removed with the headings themselves, on R105's rule: a heading
    // exists only where it states a fact about permission, and these gated
    // nothing. See `teacher-modules.ts`.
    // Each names WHAT is missing. The schedules entry names a specification gap
    // rather than unbuilt UI, because that is the honest reason.
    quran: {
      student: 'المستفيد(ة)',
      // The dropdown gate is gone: the page lists the مستفيدات in her scope
      // (2026-08-17). What remains is the TABLE's vocabulary.
      caption: 'المستفيدون والمستفيدات في نطاق تأطيرك',
      colStudent: 'المستفيد(ة)',
      searchPlaceholder: 'البحث باسم المستفيد(ة)…',
      openStudent: 'الحفظ',
      backToStudents: 'كل المستفيدين والمستفيدات',
      noStudents: 'لا يوجد مستفيدون ولا مستفيدات في نطاق تدريسك للقرآن.',
      outOfScope: 'المستفيد(ة) خارج نطاق تدريسك للقرآن.',
      surah: 'السورة',
      startAyah: 'من الآية',
      endAyah: 'إلى الآية',
      rangeHint: 'المقطع يشمل الآيتين معًا.',
      category: 'النوع',
      newMemorization: 'حفظ جديد',
      revision: 'مراجعة',
      log: 'تسجيل المقطع',
      logged: 'سُجّل المقطع وحُدّثت النسبة.',
      deleted: 'حُذف السجل وأُعيد احتساب النسبة.',
      coverage: 'نسبة الحفظ',
      noProgress: 'لا يوجد حفظ مسجّل بعد.',
      history: 'السجل',
      noLogs: 'لا توجد سجلات.',
      range: 'المقطع',
      loggedBy: 'سجّلته',
      deleteTitle: 'حذف السجل',
      deleteBody: 'سيُعاد احتساب نسبة الحفظ بعد الحذف.',
      ayahOutOfRange: 'رقم الآية يتجاوز عدد آيات السورة.',
      invalidRange: 'الآية الأخيرة قبل الأولى.',
    },
    exams: {
      empty: 'لا توجد اختبارات في نطاق تدريسك.',
      backToList: 'العودة إلى قائمة الاختبارات',
    },
    blocked: {
      dashboard: 'تُبنى واجهات مساحة التدريس بعد اكتمال شاشات الحصص.',
      content: 'يتطلب هذا القسم واجهات رفع المحتوى (المرحلة السادسة)، وهي غير متوفرة بعد.',
      // R70 — the marking half is built; only §4.6's ONLINE paper builder is
      // still declared and refused, so the reason names that and not grading.
      exams: 'بناء الاختبارات عن بُعد غير متوفر بعد؛ إدخال النقاط متاح.',
    },
  },
  /**
   * **إدخال الحفظ — the shared vocabulary** (§20 rule 22, 2026-08-20).
   *
   * The back office and the teaching portal render ONE workspace
   * (`QuranWorkspace`), so its words live at the top level rather than under
   * `teacher.*`. A copy under each portal is how «حفظ جديد» comes to mean two
   * slightly different things on two screens — and the caller's own portal
   * supplies the chrome, not the vocabulary.
   */
  /**
   * **R96 — the person's QR identity.** ONE vocabulary at the top level,
   * because one component serves every portal — a copy per portal is how one
   * rule comes to be worded four different ways.
   *
   * It nested under `student` on the first attempt, which made every key
   * `student.qr.*` and rendered the raw key on screen. `t()` returns its own
   * argument on a miss, so nothing but `resolves.test.ts` could see it (rule X).
   */
  qr: {
    title: 'رمز التعريف',
    mine: 'رمز التعريف الخاص بي',
    // Says what it is FOR, and what it is not. A reader who assumes a QR is a
    // key will treat a photograph of it as one.
    identifiesOnly: 'هذا الرمز للتعريف فقط؛ لا يمنح الدخول ولا أي صلاحية.',
    lede: 'رمز ثابت يعرّف بك داخل المؤسسة. لا يتغيّر بتغيّر أدوارك أو تسجيلاتك.',
  },
  quran: {
    level: 'المستوى',
    chooseLevel: 'اختيار…',
    surah: 'السورة',
    chooseSurah: 'اختيار…',
    startAyah: 'من الآية',
    endAyah: 'إلى الآية',
    ofTotal: 'عدد آيات السورة:',
    category: 'النوع',
    newMemorization: 'حفظ جديد',
    revision: 'مراجعة',
    log: 'تسجيل المقطع',
    savedMemorization: 'سُجّل الحفظ وحُدّثت النسبة.',
    savedRevision: 'سُجّلت المراجعة. نسبة الحفظ لا تتغيّر بالمراجعة.',
    deleted: 'حُذف السجل وأُعيد احتساب النسبة.',
    coverage: 'نسبة الحفظ',
    noProgress: 'لا يوجد حفظ مسجّل بعد.',
    // المراجعة 166 §1 — إتمام المستوى (BR-11): حفظ سور «مقرر الحفظ» كلها، واجتياز
    // اختبار التفسير في كل سورة منها حيث يُدرَّس التفسير في المستوى. الحكم للخادم.
    completion: {
      heading: 'إتمام المستوى',
      // القرار 168 §3 — الإتمام تسجّله الإدارة؛ وما عداه شروطٌ تُعرَض كتقدّم.
      complete: 'أتمّ(ت) المستوى',
      complete_female: 'أتمّت المستوى',
      complete_male: 'أتمّ المستوى',
      conditionsMet: 'استُوفيت شروط الإتمام — بانتظار تسجيل الإدارة',
      incomplete: 'لم تُستوفَ شروط الإتمام بعد',
      notConfigured: 'لم يُضبط «مقرر الحفظ» لهذا المستوى بعد',
      memorised: 'الحفظ:',
      examined: 'اختبارات التفسير:',
      outOf: '{n} من {total} سورة',
      leftToMemorise: 'بقي للحفظ:',
      leftToSit: 'بقي اختبار التفسير في:',
    },
    history: 'السجل',
    range: 'المقطع',
    loggedBy: 'سجّلته',
    deleteTitle: 'حذف السجل',
    deleteBody: 'سيُعاد احتساب نسبة الحفظ بعد الحذف.',
    rosterCaption: 'المستفيدون والمستفيدات في نطاق تسجيل الحفظ',
    colStudent: 'المستفيد(ة)',
    searchPlaceholder: 'البحث باسم المستفيد(ة)…',
    openStudent: 'الحفظ',
    backToStudents: 'كل المستفيدين والمستفيدات',
    workingOn: 'المستفيد(ة):',
    outOfScope: 'المستفيد(ة) خارج نطاقك.',
    // A real, nameable state: her مستويات لا تُقرَّر لها سور بعد — different
    // from an empty roster and from a failed read.
    // تُعرَض هذه الرسالة لسببين مختلفين منذ 2026-08-30: إمّا أنّ المستفيدة غير
    // مسجَّلة في أيّ مستوى، وإمّا أنّ مستوياتها بلا مقرّر حفظ. كلاهما يُعالَج من
    // شاشة أخرى، ولذلك تذكر الرسالة الشاشتين معاً بدل أن تترك القارئة أمام
    // نموذج صامت.
    noCurriculum:
      'لا يمكن تسجيل حفظ للمستفيد(ة) الآن: إمّا لعدم التسجيل في أيّ مستوى (يتمّ التسجيل من صفحة التسجيلات)، وإمّا لأنّ المستويات المسجَّل فيها بلا مقرّر حفظ (يُضاف من سور المستويات).',
    errFrom: 'رقم الآية الأولى يبدأ من 1.',
    errTo: 'يرجى إدخال رقم آية صحيح.',
    errReversed: 'الآية الأخيرة قبل الأولى.',
    errPastEnd: 'رقم الآية يتجاوز عدد آيات السورة.',
    errSurahNotInLevel: 'هذه السورة ليست في مقرّر هذا المستوى.',
    errLevelNotEnrolled: 'لا يوجد تسجيل للمستفيد(ة) في هذا المستوى.',
  },
  // R97 — طريقة الحضور: مفهوم واحد، كتالوج واحد. تستعمله استمارة الجدولة،
  // نافذة تعديل الحصة، التقويم بكل واجهاته، ونافذة تفاصيل المناسبة. كتابة
  // «عن بُعد» يدويًا في أي شاشة هي بداية الانحراف الذي تكرّر في هذا المشروع.
  delivery: {
    label: 'طريقة الحضور',
    in_person: 'حضوري',
    online: 'عن بُعد',
    mediaLabel: 'نوع الاتصال',
    audio_video: 'صوت وصورة',
    audio_only: 'صوت فقط',
    hint: 'حضوري: تُعقد الحصة في قاعة بالفرع. عن بُعد: تُعقد عبر الإنترنت بلا قاعة.',
    mediaHint: 'يُحدَّد لحصص «عن بُعد» فقط.',
    noRoomWhenOnline: 'الحصة عن بُعد، فلا قاعة لها.',
    // الفرع يبقى قائمًا للحصة عن بُعد: هو النطاق الإداري والتعليمي، لا المكان.
    branchStillApplies: 'يبقى الفرع نطاقًا إداريًا للحصة حتى وهي عن بُعد.',
  },
  /**
   * **R98 — قاعة الدرس عن بُعد.**
   *
   * لا يُذكر اسم أيّ مزوّد خدمة في أيّ نصّ يراه المستعمل (القاعدة M، وR97.9):
   * المستفيدة تدخل «حصة بذور الأمل»، لا منصّةً أخرى.
   *
   * كلّ رسالة خطأ هنا مكتوبة بلغة المستعملة وبما تفعله بعدها — لا نصّ استثناء
   * من المتصفّح ولا رمز من الخادم.
   */
  /**
   * **الحضور — R123.** The register the association keeps on paper, and the
   * beneficiary's own «تسجيل حضوري».
   */
  /**
   * **الاختبارات — R124.** One builder for a formal online exam and for a quick
   * test on a class, and the beneficiary's own view of both.
   */
  assessments: {
    title: 'الاختبارات',
    // R172 §7 — الحذف من هنا أيضًا، بنفس سلة المحذوفات ونفس السؤال الثاني عند وجود عمل مسجّل.
    deleteTitle: 'حذف الاختبار',
    deleteBody: 'سيُنقل اختبار «{title}» إلى سلة المحذوفات، ويمكن استرجاعه خلال سبعة أيام.',
    deleteFailed: 'تعذّر حذف الاختبار. يرجى إعادة المحاولة.',
    navAdmin: 'بناء الاختبارات',
    navStudent: 'اختباراتي',
    lede: 'اختبارات تُبنى سؤالاً بسؤال وتُنشر لمستوى أو لحلقة أو لحصة أو لمستفيد(ة) واحد(ة). التنقيط يدوي، والنقطة لا تظهر للمستفيد(ة) حتى تُنشر.',
    studentLede: 'الاختبارات المتاحة لك. يمكنك الحفظ والعودة لاحقاً؛ الإرسال نهائي.',
    create: 'اختبار جديد',
    // **The library** — the list that did not exist, so a paper an author
    // created could not be found again.
    libraryCaption: 'الاختبارات المُعدَّة',
    searchLabel: 'البحث بعنوان الاختبار',
    filterStatus: 'الحالة',
    filterLevel: 'المستوى',
    filterAll: 'الكل',
    statusDraft: 'مسودة',
    statusPublished: 'منشور',
    statusClosed: 'مغلق',
    // R136 — بناء الاختبارات يؤلّف المحتوى لطريقتي الأداء كلتيهما الآن.
    mode: 'طريقة الأداء',
    modeOnline: 'عن بُعد',
    modePhysical: 'حضوري',
    // Owner-reported, 2026-09-16 — اختباراتي/نقاطي merge: عمود منفصل عن
    // «طريقة الأداء» أعلاه لأنه يخاطب المستفيدة عن حضورها، لا المؤطِّرة عن
    // بناء المحتوى، مع القيمتين نفسيهما.
    attendanceMethod: 'طريقة الحضور',
    // R136 — يستبدل «نشر»: الجدولة هي من تُجدوِل وتنشر معاً في خطوة واحدة.
    scheduleAction: 'جدولة الاختبار',
    colQuestions: 'الأسئلة',
    colSubmissions: 'الإجابات',
    colScale: 'النقطة على',
    openPaper: 'فتح',
    copyPaper: 'نسخ كمسودة',
    copyConfirmTitle: 'نسخ الاختبار',
    copyConfirmBody:
      'ستُنشأ مسودة جديدة بالأسئلة نفسها. لن تُنقل إليها أيّ إجابات أو نقط من المستفيدين والمستفيدات، ويبقى الاختبار الأصلي كما هو.',
    copied: 'أُنشئت نسخة جديدة كمسودة.',
    copyFailed: 'تعذّر نسخ الاختبار.',
    // R134 — «استخدام مرة أخرى» و«إنشاء نسخة» ينفذان نفس العملية الآمنة
    // (POST /assessments/{id}/copy)، ويختلفان في الوجهة فقط: الأولى تفتح
    // مراجعة الجمهور والتاريخ مباشرة، والثانية تفتح محرر الأسئلة.
    reusePaper: 'استخدام مرة أخرى',
    reuseConfirmBody:
      'سيُستخدم الاختبار نفسه من جديد في مسودة جديدة. لن تُنقل إليها أيّ إجابات أو نقط من المستفيدين والمستفيدات، ويبقى الاستخدام الأصلي كما هو. يرجى مراجعة الجمهور والتاريخ قبل النشر.',
    reviewTarget: 'مراجعة الجمهور والتاريخ',
    copiedFrom: 'نسخة من: {title}',
    reusedCount: 'استُخدم هذا الاختبار {n} مرة كنسخة مستقلة.',
    name: 'اسم الاختبار',
    description: 'الوصف / التعليمات',
    maxGrade: 'النقطة على',
    level: 'المستوى',
    subject: 'المادة',
    academicYear: 'السنة الدراسية',
    date: 'التاريخ',
    dateHint: 'اليوم الذي ينتمي إليه الاختبار؛ منه يُعرف من يعنيهم من المسجَّلين والمسجَّلات.',
    // The five audiences, in the words an author uses.
    target: 'موجَّه إلى',
    targetLevel: 'كل مستويات القسم (المستوى بأكمله)',
    targetGroup: 'مجموعة إدارية',
    targetSession: 'حصة بعينها',
    targetTeachingGroup: 'حلقة مادة',
    targetStudent: 'مستفيد(ة) واحد(ة)',
    targetPick: 'اختيار…',
    targetSearch: 'بحث',
    targetHint: 'تُعرض هنا الخيارات التي يحق لك توجيه الاختبار إليها فقط.',
    targetNone: 'لا توجد خيارات متاحة لك ضمن هذا النطاق.',
    // The builder.
    question: 'السؤال {n}',
    questionType: 'نوع السؤال',
    questionPrompt: 'نص السؤال',
    kindShortText: 'جواب قصير',
    kindLongText: 'جواب مطوّل',
    kindSingleChoice: 'اختيار واحد',
    kindMultipleChoice: 'اختيار متعدد',
    option: 'خيار {n}',
    addOption: 'إضافة خيار',
    removeOption: 'حذف الخيار',
    justification: 'طلب تعليل',
    justificationNone: 'بدون',
    justificationOptional: 'تعليل اختياري',
    justificationRequired: 'تعليل إجباري',
    addQuestion: 'إضافة سؤال',
    editQuestion: 'تعديل السؤال',
    questionTypeFixed: 'لا يُعدَّل نوع السؤال بعد الإنشاء: يمكن إنشاء سؤال جديد بدلاً من ذلك.',
    // R137 — نقطة اختيارية لكل سؤال، تُعرض للمستفيدة كحدٍّ أقصى لهذا السؤال
    // فقط، ولا تُمنح تلقائياً بأي حال — التصحيح يبقى يدوياً.
    questionPoints: 'النقطة المخصصة للسؤال',
    questionPointsOf: '{points} نقطة',
    questionPointsHint:
      'اختيارية. إن اعتُمدت لسؤال واحد، وجب اعتمادها لكل الأسئلة بحيث يساوي مجموعها النقطة القصوى للاختبار قبل جدولته.',
    questionPointsInvalid: 'يجب أن تكون النقطة المخصصة رقماً موجباً.',
    removeQuestion: 'حذف السؤال',
    moveUp: 'تحريك لأعلى',
    moveDown: 'تحريك لأسفل',
    saveDraft: 'حفظ كمسودة',
    publish: 'نشر',
    close: 'إغلاق الاختبار',
    published: 'منشور',
    draft: 'مسودة',
    closed: 'مغلق',
    // The freeze, said once and plainly.
    frozen: 'سُجّلت إجابة مستفيد(ة) واحد(ة) على الأقل، فلم تعد الأسئلة قابلة للتعديل.',
    noQuestions: 'لا يمكن نشر اختبار بلا أسئلة.',
    publishConfirm: 'سيصبح الاختبار متاحاً للمستفيدين والمستفيدات في نطاقه. تأكيد النشر؟',
    // **The author must know the size of the audience before she publishes.**
    // Publishing to nobody used to look exactly like publishing to a class.
    publishConfirmCount: 'سيصبح الاختبار متاحاً لـ{n} من المستفيدين والمستفيدات في نطاقه. تأكيد النشر؟',
    publishConfirmNobody:
      'لا يوجد حالياً أي مستفيد(ة) في نطاق هذا الاختبار. يرجى التحقق من المستوى والجهة الموجَّه إليها والتاريخ. يمكن نشره الآن — وسيظهر لمن يُسجَّل من المستفيدين والمستفيدات لاحقاً — أو إبقاؤه مسودة.',
    closeConfirm: 'سيتوقف استقبال الإجابات. ما أُرسل يبقى محفوظاً ومقروءاً.',
    // H3 (Owner decision 2026-09-13) — explicit manual opening only.
    openExam: 'فتح الاختبار',
    openExamConfirm:
      'ستصبح ورقة الاختبار متاحة فوراً للمستفيدين والمستفيدات في نطاقها. هذا الفتح لا يمكن التراجع عنه.',
    notYetOpen: 'لم يُفتح بعد',
    // **Owner-reported, 2026-09-16 — the students-and-answers inbox table
    // these two rendered is REMOVED** (نقاط الاختبارات lists the same
    // students with their submission status and their grade together).
    // `stateInProgress`/`stateSubmitted` outlive it: `grade-sheet.tsx`'s
    // own new submission-status column reuses them.
    stateInProgress: 'قيد الإجابة',
    stateSubmitted: 'أُرسل',
    openSubmission: 'عرض الإجابات',
    grading: 'التنقيط يتم من «نقاط الاختبارات»، وهي الشاشة نفسها التي تُنقَّط فيها باقي الاختبارات.',
    // The student's side.
    open: 'فتح',
    review: 'مراجعة إجاباتي',
    notStarted: 'لم يبدأ بعد',
    saved: 'محفوظ',
    sent: 'أُرسل',
    yourAnswer: 'إجابتك',
    yourJustification: 'لماذا؟',
    save: 'حفظ',
    submit: 'إرسال الإجابات',
    submitConfirm: 'بعد الإرسال لا يمكن تعديل الإجابات. تأكيد الإرسال الآن؟',
    submittedNotice: 'أُرسلت إجاباتك. لم يعد بالإمكان تعديلها.',
    gradeWithheld: 'ستظهر نقطتك هنا بعد أن تُنشر.',
    saveFailed: 'تعذّر الحفظ.',
    submitFailed: 'تعذّر الإرسال. يرجى التأكد من الإجابة عن كل الأسئلة.',
    loadFailed: 'تعذّر تحميل الاختبار.',
    createFailed: 'تعذّر إنشاء الاختبار.',
    empty: 'لا توجد اختبارات بعد.',
    emptyStudent: 'لا توجد اختبارات متاحة لك حالياً.',
  },

  attendance: {
    title: 'الحضور',
    open: 'الحضور',
    lede: 'من حضر هذه الحصة أو هذا النشاط. التسجيل إخباري ولا يترتّب عليه أي قرار.',
    // The two sheets the association keeps, named so a reader knows which is
    // in front of her before she reads a single name.
    ledeRequired: 'ورقة الحضور: تُعرض لائحة المنتظَر حضورهم من المسجَّلين والمسجَّلات، ويُعلَّم من حضر منهم.',
    ledeOptional: 'لائحة حضور فارغة: يُضاف الحاضرون والحاضرات عند الحضور.',
    expected: 'المنتظَر حضورهم',
    present: 'الحاضرون والحاضرات',
    markPresent: 'تعليم الحضور',
    unmark: 'إلغاء الحضور',
    addAttendee: 'إضافة حاضر(ة)',
    addAttendeeHint:
      'لتسجيل حضور غير مدرج في اللائحة: يُرجى البحث عن الاسم بين المستفيدين والمستفيدات في الجمعية. التسجيل في الحصة يحدّد الحضور المنتظر، ولا يقيّد الحقّ في الحضور.',
    search: 'بحث بالاسم',
    beyondRoster: 'خارج اللائحة',
    selfMarked: 'سُجِّل الحضور ذاتيًا',
    presentBadge: 'حاضر(ة)',
    notMarked: 'لم يُعلَّم الحضور',
    noneExpected: 'لا يوجد مسجَّلون ولا مسجَّلات منتظَر حضورهم في هذا الفصل الدراسي.',
    nonePresent: 'لم يُسجَّل أي حضور بعد.',
    // The beneficiary's own control and its one confirmation sentence.
    selfCheckIn: 'تسجيل حضوري',
    selfDone: 'تم تسجيل حضورك',
    selfFailed: 'تعذّر تسجيل حضورك. يرجى المحاولة مرة أخرى أو إخبار المؤطِّرة.',
    unavailable: 'لا يُسجَّل الحضور في هذا النوع من العناصر.',
    loadFailed: 'تعذّر تحميل ورقة الحضور.',
    markFailed: 'تعذّر تسجيل الحضور.',
    removeFailed: 'تعذّر إلغاء الحضور.',
    removeTitle: 'إلغاء الحضور',
    removeBody: 'سيُلغى تسجيل حضور «{name}» في هذا اليوم. يمكن تعليمه من جديد بعد ذلك.',
    date: 'التاريخ',
  },

  classroom: {
    join: 'دخول الحصة',
    title: 'قاعة الحصة',
    back: 'العودة إلى الجدول',
    connecting: 'جارٍ الدخول إلى الحصة…',
    reconnecting: 'انقطع الاتصال مؤقتًا، جارٍ إعادة الدخول…',
    disconnected: 'انتهت الحصة أو انقطع الاتصال.',
    leave: 'مغادرة الحصة',
    rejoin: 'إعادة الدخول',
    participants: 'المشاركون والمشاركات',
    micOn: 'تشغيل الميكروفون',
    micOff: 'كتم الميكروفون',
    cameraOn: 'تشغيل الكاميرا',
    cameraOff: 'إيقاف الكاميرا',
    speaking: 'متحدِّث(ة) الآن',
    listening: 'مستمِع(ة)',
    audioOnlyNotice: 'هذه الحصة بالصوت فقط، ولن تُطلب الكاميرا.',
    // أخطاء الأذونات: ما الذي حدث، وما الذي تفعله المستعملة بعده.
    micDenied: 'لم يُسمح باستعمال الميكروفون. يرجى السماح به من إعدادات المتصفّح ثم إعادة الدخول.',
    micUnavailable: 'تعذّر العثور على ميكروفون. يرجى التأكد من توصيله ثم إعادة الدخول.',
    cameraDenied: 'لم يُسمح باستعمال الكاميرا. يمكنك متابعة الحصة بالصوت.',
    cameraUnavailable: 'تعذّر العثور على كاميرا. يمكنك متابعة الحصة بالصوت.',
    // أخطاء الدخول، من الخادم لا من المزوّد.
    notOnline: 'هذه الحصة حضورية، وتُحضَر في قاعة الفرع.',
    cancelled: 'هذه الحصة ملغاة.',
    beforeWindow: 'لم يُفتح باب الدخول بعد. يُفتح قبل بداية الحصة بخمس دقائق.',
    afterWindow: 'انتهى وقت الدخول إلى هذه الحصة.',
    notAllowed: 'لا يمكنك دخول هذه الحصة.',
    unavailable: 'خدمة الحصص عن بُعد غير مهيّأة بعد. يرجى إبلاغ الإدارة.',
    expired: 'انتهت صلاحية الدخول. يرجى إعادة الدخول للمتابعة.',
    failed: 'تعذّر الدخول إلى الحصة. يرجى المحاولة مرّة أخرى.',
    // R266 — «إنهاء الحصة للجميع» and the classroom's own header and controls.
    ended: 'انتهت هذه الحصة، ولم يعد الدخول إليها ممكنًا.',
    endedTitle: 'انتهت الحصة',
    endedBody: 'أُنهيت الحصة للجميع. شكرًا على الحضور.',
    endForAll: 'إنهاء الحصة للجميع',
    endShort: 'إنهاء للجميع',
    endConfirmBody: 'سيخرج جميع المشاركين والمشاركات من الحصة، ولن يدخلها أحد بعد ذلك إلا إذا أُعيد فتحها. وإن كان التسجيل جاريًا فسيتوقف.',
    reopen: 'إعادة فتح الحصة',
    reopenBody: 'أُنهيت الحصة للجميع. يمكن إعادة فتحها ما دام وقت الدخول لم ينتهِ، فيدخلها الجميع من جديد.',
    reopenFailed: 'تعذّرت إعادة فتح الحصة. يرجى المحاولة مرّة أخرى.',
    endConfirm: 'إنهاء الحصة',
    endFailed: 'تعذّر إنهاء الحصة. يرجى المحاولة مرّة أخرى.',
    live: 'مباشر',
    elapsed: 'مدة الحضور',
    you: 'أنت',
    teacherBadge: 'المؤطِّرة',
    participantsCount: 'الحاضرون: {n}',
    micShort: 'الميكروفون',
    cameraShort: 'الكاميرا',
    screenShort: 'الشاشة',
    screenOn: 'مشاركة الشاشة',
    screenOff: 'إيقاف مشاركة الشاشة',
    leaveShort: 'مغادرة',
    micMuted: 'الميكروفون مكتوم',
    leftTitle: 'خارج الحصة',
    surah: 'سورة {name}',
    /**
     * **R99 — التسجيل.**
     *
     * `recordingLive` is the transparency requirement and is shown to
     * **everyone** in the room, not only to whoever started it. The rest are
     * the state machine in the reader's words — and «متاح» is deliberately
     * absent from C1: the platform must not claim a recording is available
     * before the asset exists in its own storage (R99.14), and that is C2.
     */
    startRecording: 'بدء التسجيل',
    stopRecording: 'إيقاف التسجيل',
    recordingLive: 'جارٍ التسجيل',
    recordingStarting: 'جارٍ بدء التسجيل…',
    recordingStopping: 'جارٍ إيقاف التسجيل…',
    recordingProcessing: 'تتم معالجة التسجيل. سيظهر بين مواد الحصة بعد جاهزيته.',
    recordingDone: 'انتهى التسجيل، وتتم تهيئته للنشر.',
    // R99.14: «متاح» لا تُقال إلّا بعد وجود الملفّ فعلًا في تخزين بذور الأمل
    // ووجود مادة تعليمية تشير إليه. انتهاء المزوّد ليس جاهزية.
    recordingAvailable: 'التسجيل متاح الآن ضمن «التسجيلات» في صفحة الحصة وفي مكتبة المحتوى.',
    recordingImportFailed:
      'انتهى التسجيل لكن تعذّرت تهيئته للنشر. ستُعاد المحاولة تلقائيًا؛ إن تكرّر ذلك فيرجى إبلاغ الإدارة.',
    recordingFailed: 'تعذّر تسجيل هذه الحصة.',
    recordingNotPermitted: 'تسجيل الحصة من صلاحية الأطر.',
    recordingUnavailable: 'خدمة التسجيل غير مهيّأة بعد. يرجى إبلاغ الإدارة.',
    recordingHint: 'التسجيل اختياري: تُعقد الحصة عاديًا ما لم يُختَر تسجيلها.',
    // القرار 168 §2 — توقّف المسجِّل أثناء الحصة: ما سُجِّل محفوظ، ويمكن المتابعة.
    recorderStalled:
      'توقّف المسجِّل قبل إنهاء التسجيل. ما سُجِّل حتى الآن محفوظ وسيُضاف تلقائيًا إلى تسجيلات الحصة. لمتابعة تسجيل بقية الحصة، يكفي الضغط على «بدء التسجيل».',
  },
  session: {
    notFound: 'لا توجد حصة بهذا العنوان.',
    backToCalendar: 'العودة إلى الجدول',
    cancelled: 'حصة ملغاة',
    date: 'التاريخ',
    time: 'التوقيت',
    audience: 'الفئة المعنية',
    level: 'المستوى',
    branch: 'الفرع',
    room: 'القاعة',
    staff: 'الأطر',
    notes: 'ملاحظات',
    recordings: 'التسجيلات',
    materials: 'المواد المرفقة',
    // R86 — يُعرَض محتوى الحصة داخل النافذة مباشرة، لا خلف رابط.
    attachments: 'المواد المرفقة',
    // **مفهومان لا جملة واحدة** (2026-08-20): «لا تسجيلات ولا مواد» كانت تدمج
    // سؤالين، ثم يتكرّر أحدهما كعنوان تحتها.
    noRecordings: 'لا توجد تسجيلات.',
    noAttachments: 'لا توجد مواد مرفقة.',
    // R137 — اختبار مجدوَل موجَّه إلى هذه الحصة بعينها؛ عادة واحد، دون افتراض ذلك.
    linkedExams: 'الاختبار المرتبط بهذه الحصة',
    linkedExamPhysical: 'اختبار حضوري — يُؤدَّى في مكانه، لا عبر المنصة.',
    noLinkedExams: 'لا يوجد اختبار مرتبط بهذه الحصة بعد.',
    // يوجّه إلى الجدولة، مع اختيار هذه الحصة كجمهور مسبقاً — الكتابة الوحيدة
    // للجدولة تبقى هناك (R136)، ولا نموذج ثانٍ هنا.
    linkExam: 'ربط اختبار',
    // إدارة مواد الحصة (§4.9, TD-3.12). الإزالة تفكّ الارتباط ولا تحذف الملف.
    // **«المواد» said nothing about what the action does** (Owner, 2026-08-17):
    // on a row of class sessions it reads as *subjects*, which is a different
    // concept entirely (`مواد المستوى`). The label names the act — attaching
    // educational content to this session — and the short form is chosen because
    // it sits in a row-action cell beside تعديل and إلغاء, where the platform's
    // other action labels are two words at most.
    materialsAction: 'إرفاق محتوى',
    materialsTitle: 'مواد الحصة',
    materialsNone: 'لا توجد مواد مرفقة بهذه الحصة.',
    materialsLink: 'إرفاق',
    materialsLinkExisting: 'إرفاق مادة موجودة',
    // The picker's own empty answer: every library item in this session's scope
    // is already attached. Distinct from "no library items exist".
    materialsNoneToAdd: 'كل محتوى هذا المستوى والمادة مرفق بالحصة أصلًا.',
    materialsUploadNew: 'رفع ملف جديد',
      // القرار 170 §3 — تحذير قبل التسجيل، ولا يُفرض شيء.
      consentWarning:
        'تنبيه قبل التسجيل: في هذه الحصة مستفيد(ة) واحد(ة) على الأقل بلا موافقة وليّ الأمر على نشر الصوت/الصورة. يمكن التسجيل، ويُستحسن جعل التسجيل «خاصًّا» عند حفظه.',
    materialsRemove: 'إزالة من الحصة',
    materialsFailed: 'تعذّر تنفيذ العملية. يرجى إعادة المحاولة.',
  },
  // المفردات المشتركة لكل ما يُجدول — الأنشطة والحصص معًا (§4.4).
  // وجودها في مكان واحد هو ما يجعل الشاشتين تبدوان متطابقتين فعلًا.
  scheduling: {
    // القرار 224 §2 — تواريخ النشاط التي ألغتها عطلة: لا تظهر في التقويم، وتُعاد برمجتها من هنا.
    // القرار 228 — حلقة في مرشّح الجدولة: المادة — المستوى — الحلقة.
    circleOption: '{subject} — {level} — الحلقة {name}',
    cancelledDates: {
      action: 'التواريخ الملغاة',
      title: 'التواريخ الملغاة — {title}',
      none: 'لا توجد تواريخ ملغاة لهذا النشاط.',
    },
    create: 'إضافة عنصر',
    editTitle: 'تعديل العنصر',
    allTypes: 'الكل',
    viewLabel: 'طريقة العرض',
    view: { list: 'قائمة', calendar: 'تقويم' },
    deleteTitle: 'حذف العنصر',
    deleteBody: 'سيتم حذف «{title}». الحصص المستقبلية غير المحمية تُحذف معه؛ ما يحمل عملاً فعلياً يبقى.',
    // الرفض يسمّي ما يمنعه: «تعذّر الحذف» وحدها تدفع المديرة إلى إعادة المحاولة نفسها.
    deleteBlockedEvidence:
      'لا يمكن حذف هذا الاختبار: عليه عمل مسجّل للمستفيدين والمستفيدات ({submissions} ورقة و{grades} نقطة). حذفه مع هذا العمل قرار للإدارة.',
    // R172 §6 — السؤال الثاني: ما الذي يذهب مع الاختبار، وأنه يبقى قابلًا للاسترجاع سبعة أيام.
    deleteWithEvidenceBody:
      'على اختبار «{title}» عمل مسجّل للمستفيدين والمستفيدات: {submissions} ورقة و{grades} نقطة. حذفه يُخفي هذا العمل معه، ويبقى كلّه قابلًا للاسترجاع من سلة المحذوفات سبعة أيام، ثم يُمحى نهائيًا. حذف على أي حال؟',
    deleteWithEvidence: 'حذف مع الأوراق والنقاط',
    // الحد مذكور لا مخفي: دمج مصدرين مرقّمين لا ينتج صفحة صحيحة دون قراءتهما.
    truncated: 'المعروض هو أول 100 عنصر من كل نوع. لتصفّح قائمة أطول، يرجى التصفية حسب النوع.',
    // المراجعة 167 §1 — العنوان يُنشأ ولا يُكتب: يُعرَض حيث كان الحقل، ويُقال
    // لأي شيء يصلح «الوصف»، كي لا يُكتب فيه عنوانٌ ظنّته المستخدمة ناقصاً.
    generatedTitle: {
      label: 'العنوان (يُنشأ تلقائيًا)',
      pending: 'سيظهر العنوان هنا عند اختيار النوع والمادة والوقت.',
      hint: 'لا حاجة لكتابة عنوان: يُركَّب من النوع والمادة والسورة والمؤطِّرة والتاريخ والوقت، ويتغيّر معها تلقائيًا. و«الوصف» مخصّص لما يُراد إضافته فقط.',
    },
    // المراجعة 165 §2 — «أي سورة؟»: تُعرَض سور «مقرر الحفظ» للمستويات المعنية فقط.
    // المراجعة 179 §2 — السورة اختيارية في كل مكان: يمكن تركها فارغة.
    surahs: {
      label: 'السور',
      hint: 'اختياري. سور «مقرر الحفظ» للمستويات المختارة؛ يمكن اختيار سورة أو أكثر، أو ترك الحقل فارغًا.',
      examLabel: 'السورة',
      examHint: 'اختياري. سورة واحدة لكل اختبار، ويمكن جدولة عدة اختبارات للسورة نفسها.',
      none: 'بدون',
      noSyllabus:
        'لا توجد سور في «مقرر الحفظ» للمستويات المختارة؛ تضبطها مديرة النظام من «مقرر الحفظ».',
      inherit: 'سور الحصة: {names}',
    },
    // المراجعة 179 §12 — ما الذي يبلغه التعديل: الحصص القادمة فقط؛ الماضي يبقى كما عُقد.
    editReach: {
      future:
        'يُطبَّق التعديل على الحصص القادمة فقط. الحصص المنقضية تبقى كما عُقدت، والمعدَّلة يدويًا يُسأل عنها عند الحفظ.',
      ended:
        'انتهت هذه الحصة: كل حصصها في الماضي. يغيّر هذا التعديل بطاقة الحصة فقط ولا يمسّ الحصص المنقضية.',
    },
    // القرار 195 — حصة لمستوى كامل أو لمجموعة قد تكون لكل مواد المستوى معًا
    // (مجموعات الطفل واليافعات تحضر حصة واحدة لكل المواد)؛ تُختار صراحةً.
    subjectAll: 'الكل',
    subjectAllHint: 'يُختار «الكل» إن كانت الحصة لكل مواد المستوى معًا، كما في مجموعات الطفل واليافعات.',
    // بدل زرّ معطّل بلا تفسير: تُذكر أول خانة ناقصة بترتيب النموذج نفسه.
    invalid: {
      startDate: 'يرجى اختيار تاريخ البداية.',
      branch: 'يرجى اختيار الفرع.',
      level: 'يرجى اختيار المستوى.',
      target: 'يرجى اختيار الحلقة المعنية.',
      // Owner-reported, 2026-09-16 — SRS Revision 155, the multi_dimension
      // mode's own rule: a class must name a real teaching population.
      multiDimensionNeedsLevel: 'يرجى اختيار مستوى أو مجموعة إدارية أو حلقة على الأقل.',
      // المراجعة 179 §2 — «اختاري السورة…» سُحبت: السورة اختيارية.
      subject: 'يرجى اختيار المادة.',
      year: 'يرجى اختيار السنة الدراسية.',
      times: 'يرجى إدخال وقت البداية والنهاية.',
      weekdays: 'يرجى اختيار يوم واحد على الأقل لهذا النمط من التكرار.',
      title: 'يرجى إدخال عنوان العنصر.',
      // R110 — كتالوج أنواع الجدولة يُدار من قِبل المديرة العامة.
      itemType: 'يرجى اختيار نوع العنصر.',
      room: 'يرجى اختيار القاعة.',
      forClass: 'يرجى اختيار الحصة المعنية بالاختبار.',
      // نشاط بلا نطاق كان يُرسل معرّفاً فارغاً ويُرفض بلا اسم حقل.
      scope: 'يرجى اختيار نطاق النشاط.',
      // والفرق مقصود: «لا يوجد ما تختارين» ليس «اختاري».
      noScopeForYou:
        'لا توجد مجموعة مسندة إليك لإنشاء نشاط فيها. يرجى التواصل مع الإدارة لإسناد مجموعة.',
      // R176 §1 — «اختاري المؤطرة المسؤولة عن الاختبار.» was withdrawn: the
      // supervisor is optional, and the form no longer refuses without one.
    },
    // R82.5 — الإشعار اختياري ويُقرَّر بعد الحفظ: التغيير محفوظ في الحالتين.
    notify: {
      title: 'إشعار المعنيين',
      body: 'إشعار جميع المعنيين بهذا التغيير؟',
      audience:
        'يُحدَّد المعنيون من نطاق النشاط نفسه: المستفيدون والمستفيدات بحكم التسجيل فيه، والمؤطرات المسندات إليه. ولا يُرسَل إشعار عن إجراء إلى من قام به.',
      send: 'إرسال الإشعار',
      skip: 'بدون إشعار',
      sent: 'أُرسل الإشعار إلى {n} من المعنيين.',
      // **صفر ليس نجاحاً صامتاً.** «أُرسل الإشعار إلى 0» تُقرأ كنجاح، وهي في
      // الواقع إجابة: لا أحد معنيّ بهذا التغيير غيرك. الحالة الحقيقية التي
      // أظهرت هذا: المستفيدة الوحيدة المسجّلة في المستوى بهذا الفرع هي صاحبة
      // الإجراء نفسها، ولا يصل أحداً إشعار عن إجراء قام به.
      sentNone:
        'لم يُرسل أي إشعار: لا أحد معنيّ بهذا التغيير غيرك. يرجى التحقق من تسجيلات المستفيدين والمستفيدات في هذا المستوى والفرع.',
      skipped: 'حُفظ التغيير بدون إرسال إشعار.',
      failed: 'حُفظ التغيير، لكن تعذّر إرسال الإشعار. يمكنك المحاولة لاحقاً.',
    },
    // عنوان فارغ حالة واردة — يُذكر بالعربية ولا يُترك فراغاً ولا قيمة داخلية.
    untitled: 'بدون عنوان',
    // اختبار حضوري (§4.6، مراجعة 58). النمط «عن بُعد» يُعرض ولا يُختار.
    exam: {
      mode: 'نوع الاختبار',
      physical: 'حضوري',
      online: 'عن بُعد',
      soon: 'قريباً',
      // **Superseded 2026-09-04.** This said «قريباً … ولم تُبنَ بعد», which
      // stopped being true when R124 shipped the online paper: it is built,
      // it reaches المستفيدات, it is answered, marked and returned. What is
      // true is that it is not organised HERE — this screen arranges a room, a
      // clock window and supervisors, and a paper has none of them.
      onlineElsewhere:
        'الاختبارات عن بُعد تُعدّ في «بناء الاختبارات»: تُكتب سؤالاً بسؤال، ثم تُنشر للمستفيدين والمستفيدات في نطاقها، وتكون الإجابة عنها داخل المنصة. أما هذه الصفحة فتنظّم الاختبارات الحضورية: قاعة وتوقيت ومشرفات.',
      // R136 — بُنِي الاختبار في «بناء الاختبارات»؛ هذا يجدوله فقط.
      onlineHint: 'تُختار هنا ورقة اختبار مُعدَّة مسبقاً في «بناء الاختبارات» لجدولتها.',
      onlineGoToBuilder: 'الذهاب إلى بناء الاختبارات',
      // Owner-reported, 2026-09-15 — تعديل اختبار مجدول عبر الإنترنت يغيّر
      // ترتيبه (التاريخ والوقت ونوع العنصر والظهور والمؤطِّرات، أسفل هذا
      // القسم)، لا ورقته ولا جمهوره ولا إتاحته، وهي ثابتة في هذا النموذج بعد.
      onlineEditHint:
        'محتوى هذا الاختبار مجدول فعلاً. التعديلات هنا على ترتيبه فقط — التاريخ والوقت ونوع العنصر والظهور والمؤطِّرات — لا على ورقته أو جمهوره أو إتاحته.',
      chooseBranchFirst: 'يرجى اختيار الفرع أولاً',
      // R136 — منتقي الورقة والجمهور والإتاحة، للاختبار عن بُعد.
      paperSearch: 'البحث بعنوان الورقة',
      paper: 'ورقة الاختبار',
      paperHint: 'تُعرض هنا مسوَّدات «بناء الاختبارات» عن بُعد التي يحق لك استخدامها فقط.',
      // R136 (استكمال الواجهة) — الورقة اختيارية للاختبار الحضوري.
      paperHintOptional:
        'اختياري. يمكن اختيار ورقة اختبار حضورية مُعدَّة مسبقاً لنسخ أسئلتها إلى هذا الاختبار، أو تركه بلا ورقة كما كان.',
      paperNoneOption: 'بدون',
      sourceSummary: 'العنوان والمستوى والمادة والسنة الدراسية من: «{title}»',
      paperNone: 'لا توجد أوراق اختبار متاحة لك حالياً.',
      paperRequired: 'يرجى اختيار ورقة الاختبار أولاً.',
      dateIsFormDate: 'تاريخ هذا الاختبار هو التاريخ المحدَّد أعلاه.',
      dateIsSessionDate: 'تاريخ هذا الاختبار هو تاريخ الحصة المختارة نفسها.',
      availability: 'إتاحة الاختبار للمستفيدين والمستفيدات',
      availabilityHint:
        'متى يصبح بإمكان المستفيد(ة) فتح الاختبار. لا علاقة لهذا بظهوره في التقويم — فقط بإمكانية بدئه.',
      availabilityManual: 'يدوياً (تُفتح لاحقاً بقرار منفصل)',
      availabilityAtStart: 'عند بداية الاختبار',
      availabilityOffset: 'بعد بداية الاختبار بدقائق',
      availabilityCustom: 'وقت مخصَّص',
      offsetMinutes: 'بعد كم دقيقة؟',
      offset5: 'بعد 5 دقائق',
      offset10: 'بعد 10 دقائق',
      offset15: 'بعد 15 دقيقة',
      customDate: 'تاريخ الفتح',
      customTime: 'وقت الفتح',
      customRequired: 'يرجى تحديد تاريخ الفتح ووقته.',
      // R81 — «النقطة القصوى» بدل أيّ سُلّم عام: لكل اختبار مجاله الخاص.
      // **R94 — نطاق الاختبار يأتي من حصة تُدرّسها.** سلسلة الفرع/المستوى/المادة
      // تُقرأ من مسارات إدارية تُرفض للمؤطّرة، وحصّتها تذكر الأربعة أصلاً.
      forClass: 'الحصة المعنية',
      forClassHint: 'يأخذ الاختبار فرع الحصة ومستواها ومادتها وسنتها الدراسية.',
      noClassOfYours: 'لا توجد حصة مسندة إليك لتنظيم اختبار فيها. يرجى التواصل مع الإدارة.',
      maxGrade: 'النقطة القصوى',
      maxGradeHint:
        'أعلى نقطة ممكنة للمستفيد(ة) في هذا الاختبار — 20 أو 10 أو 100. تُعرض النقاط بعدها على هذا الأساس: 15 من 20. لا يمكن جعلها أقلّ من نقطة سُجّلت فعلًا.',
      // الطاقم هنا يراقب ولا يدرّس — مفردات مختلفة لأن الدور مختلف.
      supervisor: 'الأستاذ/المؤطر المسؤول',
      assistants: 'المؤطرون المساعدون',
      assistantsHint: 'اختياري. يمكن اختيار أكثر من مؤطرة للمراقبة.',
      // الحلقة اختيارية: تركها فارغة يعني أن المستوى كله يجتاز الاختبار معاً.
      wholeLevel: 'المستوى كله',
    },
    // مفردات الجدولة الموحّدة (R56): نوع العنصر ثم الحقول المشتركة ثم حقول النوع.
    itemType: 'نوع العنصر',
    // Owner-reported, 2026-09-15 — بلا هذا، كان المحدَّد (`value=''`) لا يطابق
    // أي خيار فيعرض المتصفح أول صف في الكتالوج كأنه مُختار، فتظهر «حصة دراسية»
    // محدَّدة بصرياً بينما لا شيء مُختار فعلياً حتى تُعاد الكتابة عليه.
    itemTypePlaceholder: 'اختيار…',
    // R110 (OD-03) — «حضور إجباري» صفة مخزَّنة في الكتالوج، لا تُستنتج من الاسم.
    // تُذكر عند اختيار النوع، وهي الموضع الذي تتعلّق به عناصر الحضور حين تُبنى.
    // R123 — three states, three sentences. «لا يُسجَّل» and «يمكن تسجيله» are
    // different facts, and one sentence for both is what a boolean forced.
    attendanceNone: 'لا يُسجَّل الحضور في هذا النوع من العناصر.',
    attendanceOptional: 'يمكن تسجيل الحضور، وتبدأ اللائحة فارغة وتُضاف الأسماء عند الحضور.',
    attendanceRequired: 'يُسجَّل الحضور، وتُعرض لائحة المسجَّلين والمسجَّلات المنتظَر حضورهم عند فتح الورقة.',
    attendanceMarking: 'من يسجّل الحضور',
    markingStaffOnly: 'المؤطِّرة أو الإدارة فقط',
    markingSelfOrStaff: 'المستفيد(ة) أو المؤطِّرة',
    // R137 item 10 — stated explicitly as ADDITIVE, not as a replacement: the
    // earlier wording described only what the beneficiary gains, which read
    // as though enabling it might narrow the مؤطِّرة/الإدارة's own authority
    // instead of leaving it exactly as it was.
    attendanceMarkingHint:
      'عند اختيار «المستفيد(ة) أو المؤطِّرة»، تُضاف لكل مستفيد(ة) إمكانية تسجيل الحضور الذاتي فقط، دون تسجيل حضور الآخرين ولا حذف حضور أحد؛ وتبقى صلاحية المؤطِّرة أو الإدارة في تسجيل حضور أي مستفيد(ة) أو إلغائه كما هي، دون أي تغيير.',
    attendanceMarkingStaffOnlyHint:
      'حضور هذه الفئة تسجّله المؤطِّرة أو الإدارة دائماً؛ التسجيل الذاتي غير متاح لها.',
    typeFixed: 'النوع يُحدَّد عند الإنشاء — تغييره يعني نقل السجل إلى جدول آخر.',
    typeSoon: 'قريباً',
    type: {
      // عطلة نوع بنيوي مستقل، لا نشاط (قرار صاحبة المنصة، 2026-08-28).
      holiday: 'عطلة',
      class: 'حصة',
      activity: 'نشاط',
      exam: 'اختبار',
    },
    title: 'العنوان',
    description: 'الوصف',
    allDay: 'يوم كامل (بدون توقيت)',
    endDate: 'تاريخ النهاية',
    endDateHint: 'يُترك فارغاً لعنصر ليوم واحد.',
    // ثمانية أنماط، تُترجَم إلى قيم RecurrenceType في مكان واحد.
    pattern: {
      once: 'مرة واحدة',
      daily: 'يومياً',
      weekly: 'أسبوعياً',
      weekly_days: 'أسبوعياً (أيام محددة)',
      biweekly: 'كل أسبوعين',
      biweekly_days: 'كل أسبوعين (أيام محددة)',
      monthly: 'شهرياً',
      yearly: 'سنوياً',
    },
    recurrence: 'التكرار',
    startDate: 'تاريخ البداية',
    startDateHint: 'أول تاريخ تبدأ منه الحصص.',
    // بدون مرجع لا معنى لـ«الأسبوع الأول» في التناوب نصف الشهري (§7).
    startDateAnchorHint: 'يحدّد الأسبوع الذي يبدأ به التناوب، لا تاريخ البداية فقط.',
    recurrenceEnd: 'نهاية التكرار',
    recurrenceEndHint: 'آخر تاريخ يتكرر فيه. يُترك فارغًا لتكرار مفتوح.',
    weekdays: 'أيام الأسبوع',
    weekdaysHint: 'الحصة تقع في هذه الأيام — هذه هي القاعدة نفسها لا خيارًا إضافيًا.',
    weekday: {
      monday: 'الاثنين',
      tuesday: 'الثلاثاء',
      wednesday: 'الأربعاء',
      thursday: 'الخميس',
      friday: 'الجمعة',
      saturday: 'السبت',
      sunday: 'الأحد',
    },
    startTime: 'من الساعة',
    endTime: 'إلى الساعة',
    timeHint: 'بصيغة 24 ساعة، مثل 15:30.',
  },
  admin: {
    soon: 'قريباً',
    soonLong: 'قيد الإعداد — لم تُبنَ واجهات هذا القسم بعد.',
    pendingTitle: 'هذا القسم قيد الإعداد.',
    notFound: 'صفحة غير موجودة',
    notFoundBody: 'لا يوجد قسم بهذا العنوان.',
    nav: {
      label: 'أقسام الإدارة',
      dashboard: 'لوحة التحكم',
      // **Administrative Groups, not حلقات.** §20 rule 22 forbids conflating
      // organisation with delivery, and this label did exactly that: a حلقة is
      // a Teaching Group — a Subject's circle inside a Level — while this node
      // manages the administrative division OF a Level.
      groups: 'مجموعات المستويات',
      // R69 — each of the two subject screens gets its own node; they were
      // reachable only through row actions borrowed by unrelated screens.
      // R105 — was «التسجيلات», which named the ROWS. The menu names the
      // population everywhere else, and an administrator opens this looking
      // for a beneficiary rather than for a record of one.
      enrollments: 'المستفيدون والمستفيدات',
      // R88 correction — التسجيلات places the people being taught; this
      // manages the people doing the teaching. Both belong to الشؤون التعليمية.
      // R105 — was «إدارة المؤطِّرات». No sibling names its own verb
      // («المستخدمون», not «إدارة المستخدمين»), so one entry in eleven
      // announced it was a management screen when every entry is one.
      teachers: 'المؤطِّرات',
      examGrades: 'نقاط الاختبارات',
      levelSubjects: 'مواد المستوى',
      levelSurahs: 'مقرر الحفظ',
      // §C4 — الإدخال العملي، مقابل «مقرر الحفظ» الذي يُعِدّ المقرّر نفسه.
      quran: 'إدخال الحفظ',
      teachingGroups: 'حلقات المواد',
      scheduling: 'الجدولة',
      levels: 'المستويات',
      categories: 'الفئات',
      subjects: 'المواد',
      users: 'المستخدمون',
      // R132 — قرار حسابي، لذلك يقع بجوار «المستخدمون» وبنفس الصلاحية.
      selfManagedClaims: 'طلبات الحساب المستقل',
      approvals: 'طلبات الانضمام',
      calendar: 'الأنشطة',
      content: 'مكتبة المحتوى',
      branches: 'الفروع والقاعات',
      partners: 'الشركاء',
      schedulingTypes: 'أنواع الجدولة',
      academicPeriods: 'الفصول الدراسية',
      assessments: 'بناء الاختبارات',
      trash: 'سلة المحذوفات',
      operations: 'حالة النظام',
      // المراجعة 278 — كيف تُستعمَل المنصة، بالمجاميع.
      statistics: 'الإحصائيات',
      hijri: 'التقويم الهجري',
      settings: 'إعدادات المنصة',
    },
    // **§14.1 has one group now (R105).** `academic`, `people`, `scheduling`
    // and `content` were removed with the headings themselves: they sorted
    // eleven destinations into buckets that gated nothing. الإدارة stays
    // because its heading IS a fact about authority — every node under it is
    // Super-Admin-only by placement (R61). See `admin-modules.ts`.
    section: {
      administration: 'الإدارة',
    },
    // Each names WHAT is missing — "coming soon" tells nobody whether the wait
    // is a day or a milestone.
    blocked: {
      groups: 'يتطلب هذا القسم واجهات إدارة مجموعات المستويات وجداولها الأسبوعية، وهي غير متوفرة بعد.',
      content: 'يتطلب هذا القسم واجهات رفع المحتوى وعرضه (المرحلة السادسة)، وهي غير متوفرة بعد.',
    },
    // الفئات والمواد — المفردتان اللتان يقوم عليهما النموذج التعليمي كله.
    // R110 (NEW H) — كتالوج أنواع الجدولة: مرجعية مبذورة تُدار، لا ثابت في الواجهة.
    // «مبذور» لا يعني «غير قابل للتعديل»: البذرة حالة أولية لا قائمة مغلقة.
    // NEW N — شركاء بذور الأمل. الظهور سؤال مستقل عن الحذف.
    partners: {
      thisItem: 'هذا الشريك',
      caption: 'الشركاء',
      create: 'إضافة شريك',
      editTitle: 'تعديل الشريك',
      colName: 'الاسم',
      colDescription: 'الوصف',
      descriptionHint: 'جملة قصيرة تُعرّف بالشريك — تظهر في الصفحة الرئيسية. اختيارية.',
      colVisible: 'الظهور',
      visible: 'يظهر في الموقع',
      hidden: 'محجوب عن الموقع',
      visibleHint: 'الحجب يخفي الشريك عن الصفحة الرئيسية دون حذف سجله.',
      deleteTitle: 'حذف الشريك',
      deleteBody: 'سيُحذف «{name}» من قائمة الشركاء.',
      deleted: 'حُذف الشريك.',
      deleteFailed: 'تعذّر حذف الشريك.',
      saveFailed: 'تعذّر حفظ الشريك.',
    },
    academicPeriods: {
      title: 'الفصول الدراسية',
      create: 'إضافة فصل',
      edit: 'تعديل الفصل',
      colYear: 'السنة الدراسية',
      colSequence: 'رقم الفصل',
      colStart: 'يبدأ في',
      colEnd: 'ينتهي في',
      colState: 'الحالة',
      filterYear: 'السنة الدراسية',
      allYears: 'الكل',
      sequenceHint: 'رقم الفصل داخل السنة: 1 للفصل الأول، 2 للفصل الثاني.',
      sequenceInvalid: 'رقم الفصل عدد صحيح يبدأ من 1.',
      endHint: 'اليوم الأخير من الفصل، وهو محسوب ضمنه.',
      endBeforeStart: 'تاريخ النهاية قبل تاريخ البداية.',
      yearFixed:
        'لا تُعدَّل السنة بعد الإنشاء: تغييرها ينقل كل التسجيلات المرتبطة بهذا الفصل إلى سنة أخرى. يُرجى إنشاء فصل جديد بدل ذلك.',
      overlap: 'يتداخل هذا الفصل مع فصل آخر من السنة نفسها. يُرجى مراجعة التواريخ.',
      // يسمّي الرقم لأنّ الرسالة العامّة كانت تقول «حدث تعديل… حدّثي الصفحة»،
      // وهي جملة تزامنٍ لواقعةٍ من واقع البيانات: الفصل موجود فعلاً.
      duplicate: 'الفصل {sequence} مسجَّل بالفعل في هذه السنة الدراسية. يُرجى تعديل الفصل الموجود، أو اختيار رقم آخر.',
    },
    // R137 — إدارة السنوات الدراسية نفسها، إلى جانب فصولها في نفس الصفحة.
    academicYears: {
      title: 'السنوات الدراسية',
      lede: 'السنوات الدراسية المتاحة لإنشاء الفصول وربط الجداول والاختبارات بها.',
      create: 'إضافة سنة دراسية',
      edit: 'تعديل السنة الدراسية',
      colLabel: 'السنة الدراسية',
      colState: 'الحالة',
      currentBadge: 'السنة الحالية',
      labelHint: 'بالصيغة YYYY-YYYY، كسنتين متتاليتين — مثال: 2027-2028.',
      labelInvalid: 'الصيغة المطلوبة سنتان متتاليتان: YYYY-YYYY (مثال: 2027-2028).',
      isCurrent: 'اعتماد هذه السنة كسنة دراسية حالية',
      isCurrentHint: 'يُلغى اعتماد السنة الحالية السابقة تلقائياً؛ سنة واحدة فقط تكون حالية في كل وقت.',
      duplicate: 'هذه السنة الدراسية مسجَّلة بالفعل.',
      deleteTitle: 'حذف السنة الدراسية',
      deleteBody: 'سيُحذف سجل «{label}» نهائياً من قائمة السنوات الدراسية.',
      deleted: 'حُذفت السنة الدراسية.',
      deleteFailed: 'تعذّر حذف السنة الدراسية.',
      isCurrentCannotDelete:
        'لا يمكن حذف السنة الدراسية الحالية. يُرجى اعتماد سنة دراسية أخرى كسنة حالية أولاً، ثم إعادة المحاولة.',
    },
    schedulingTypes: {
      title: 'أنواع الجدولة',
      create: 'إضافة نوع',
      edit: 'تعديل النوع',
      colName: 'الاسم',
      colKind: 'يُنفَّذ باعتباره',
      colAttendance: 'حضور إجباري',
      // R256 — events, classes and exams alike.
      colInUse: 'عناصر تستعمله',
      unused: 'لا يُستعمل بعد',
      thisItem: 'هذا النوع',
      // الأنواع الخمسة تُنفَّذ عبر ثلاثة كيانات فقط؛ هذا ما يقرّره «يُنفَّذ باعتباره».
      kindHint:
        'يقرّر الكيان الذي يُخزَّن فيه العنصر: حصة متكرّرة، أو نشاط، أو اختبار. يُختار مرّة واحدة عند الإنشاء.',
      kindFixed:
        'لا يُعدَّل بعد الإنشاء: تغييره يعني نقل كل ما سُجِّل بهذا النوع إلى كيان آخر. يُرجى إنشاء نوع جديد بدل ذلك.',
      // R123 — the three states, in the reader's words.
      attendanceDisabled: 'لا حضور',
      attendanceOptional: 'حضور اختياري',
      attendanceRequired: 'حضور مطلوب',
      attendanceHint:
        'يقرّر ما يعنيه الحضور في هذا النوع: «لا حضور» يعني ألّا ورقة حضور أصلاً (العطل والحفلات)، و«اختياري» يعني ورقة تبدأ فارغة، و«مطلوب» يعني ورقة تُفتح على لائحة المسجَّلين والمسجَّلات.',
      deleteTitle: 'حذف نوع الجدولة',
      deleteBody: 'سيُحذف «{name}». الأنشطة المسجَّلة بهذا النوع تمنع الحذف حتى تُنقل إلى نوع آخر.',
    },
    taxonomy: {
      // §8 — كان الإعداد يصل من الخادم ولا يُعرض في أي مكان.
      colDefaultVisibility: 'الظهور الافتراضي',
      // NEW K — وصف الفئة، بكلمات صاحبة القرار.
      colDescription: 'الوصف',
      descriptionHint: 'جملة قصيرة تُعرّف بالفئة — تظهر تحت الاسم. اختيارية.',
      // R170 §6 — من يحمل الحساب، والفئة العمرية (للعرض فقط).
      colLogin: 'الحساب',
      colAge: 'السن',
      loginOwn: 'حساب خاص',
      loginGuardian: 'عبر وليّ الأمر',
      holdsOwnLoginLabel: 'لكل مستفيد(ة) في هذه الفئة حساب خاص',
      holdsOwnLoginHint: 'عند التأشير تُعرض هذه الفئة عند التسجيل الذاتي فقط، ولا تُعرض عند تسجيل الأبناء. وبدون تأشير تُعرض عند تسجيل الأبناء فقط. لا يغيّر ذلك مكان أي مستفيد(ة) في تسجيل قائم.',
      // المراجعة 180 §4 — السن يُحدَّد على المستوى؛ مدى الفئة يُستنتج من أول مستوياتها وآخرها.
      minAgeLabel: 'السن من (اختياري)',
      maxAgeLabel: 'السن إلى (اختياري)',
      ageHint: 'بالسنوات. يظهر في «برامجنا التعليمية» وبجانب اسم الفئة في استمارات التسجيل للإرشاد فقط، ولا يمنع أي تسجيل. مدى الفئة يُستنتج من أول مستوياتها وآخرها.',
      ageDerivedHint: 'يُستنتج من «السن من» لأول مستوى و«السن إلى» لآخر مستوى في الفئة، ويُحدَّد على صفحة «المستويات».',
      ageInvalid: 'يُرجى إدخال عدد صحيح بين 0 و120.',
      ageInverted: '«السن من» يجب ألا يتجاوز «السن إلى».',
      // القرار 197 — العدد يطابق المعدود: «{max}» و«{min}» يحملان «سنوات» أو «سنة» معهما
      // (`lib/arabic-years.ts`).
      ageBetween: 'من {min} إلى {max}',
      ageFrom: 'من {min}',
      ageUpTo: 'حتى {max}',
      lede: 'الفئات تجمع المستويات، والمواد هي ما تُدرَّس فيها. القراءة متاحة للمسؤولات، والتعديل للمديرة العامة وحدها.',
      categoriesTitle: 'الفئات',
      subjectsTitle: 'المواد',
      colName: 'الاسم',
      colLevels: 'المستويات',
      // NAMED rather than counted, because the reason to show the pairing is that
      // it is what refuses deletion — and the remedy needs to know which Levels.
      colSubjectLevels: 'المستويات التي تُدرَّس فيها',
      noLevels: 'غير مسندة إلى أي مستوى',
      // R73 — Owner-reported, 2026-09-15: لا واجهة إدارية كانت تعرض هذه العلامة
      // أو تُمكِّن من ضبطها؛ كانت تُضبط عند التهيئة الأولى فقط.
      colTracksQuran: 'تتبُّع حفظ القرآن',
      tracksQuranYes: 'مادة تتبُّع الحفظ',
      tracksQuranLabel: 'هذه هي المادة التي يُتتبَّع من خلالها حفظ القرآن',
      tracksQuranHint:
        'مادة واحدة فقط في كل مرة يمكن أن تحمل هذه العلامة. إذا كانت مادة أخرى تحملها حالياً، فيُرجى إزالتها منها أولاً.',
      tracksQuranTaken: 'مادة أخرى تحمل علامة تتبُّع حفظ القرآن حالياً. يُرجى إزالتها منها أولاً، ثم تفعيلها هنا.',
      // المراجعة 165 §2 — المواد التي تُدرَّس بالسور (حفظ القرآن، تفسير القرآن):
      // جدولة حصة أو اختبار منها تستلزم اختيار السورة من «مقرر الحفظ».
      colRequiresSurahs: 'تُدرَّس بالسور',
      requiresSurahsYes: 'بالسور',
      requiresSurahsLabel: 'هذه المادة تُدرَّس وتُختبَر بالسور',
      requiresSurahsHint:
        'عند جدولة حصة أو اختبار في هذه المادة يُطلب اختيار السورة من «مقرر الحفظ» الخاص بالمستوى. مادة تتبُّع الحفظ تُدرَّس بالسور دائماً.',
      // المراجعة 183 §1 — الدورات الموسمية: تُدرَّس لمدة محدودة في أي وقت من السنة،
      // فلا تُعرض ضمن برنامج المستوى في «برامجنا التعليمية» بل في سطر «دورات موسمية».
      colSeasonal: 'دورة موسمية',
      seasonalYes: 'دورة',
      seasonalLabel: 'دورة موسمية (مدة محدودة، ليست من برنامج السنة)',
      seasonalHint:
        'تُنظَّم في أي وقت من السنة ولمدة محدودة، وقد تتكرر. تظهر في «برامجنا التعليمية» تحت «دورات موسمية» لا ضمن مواد المستوى. الجدولة والاختبارات لا تتأثر.',
      categoryNameHint: 'مرحلة تعليمية عامة (طفل، يافع، بالغ) — دون أي إشارة إلى الجنس.',
      createCategory: 'إضافة فئة',
      editCategory: 'تعديل الفئة',
      createSubject: 'إضافة مادة',
      editSubject: 'تعديل المادة',
      deleteCategoryTitle: 'حذف الفئة',
      deleteCategoryBody: 'سيتم حذف الفئة «{name}». لا يمكن الحذف ما دامت تضم مستويات.',
      deleteSubjectTitle: 'حذف المادة',
      deleteSubjectBody: 'سيتم حذف المادة «{name}». لا يمكن الحذف ما دامت مسندة إلى مستوى.',
      categoryBlocked: 'تعذّر الحذف: الفئة ما زالت تضم مستويات. يُرجى حذف المستويات أولًا.',
      subjectBlocked:
        'تعذّر الحذف: المادة ما زالت مسندة إلى مستوى أو مرتبطة بحلقات أو جداول أو محتوى.',
    },
    calendar: {
      lede: 'الأنشطة والمناسبات: العطل والحفلات والاختبارات. الأنشطة لا تُنشئ حصصًا — جداول الحصص شاشة أخرى.',
      caption: 'الأنشطة والمناسبات',
      create: 'إضافة نشاط',
      editTitle: 'تعديل النشاط',
      colTitle: 'العنوان',
      colVisibility: 'مستوى الظهور',
      colRecurrence: 'التكرار',
      colScope: 'النطاق',
      colFirst: 'أول تاريخ',
      colOccurrences: 'عدد المرات',
      description: 'الوصف',
      from: 'من',
      to: 'إلى',
      // النافذة الزمنية ليست زينة: نقطة النهاية محدودة بالتواريخ، فما يُعرض يتبعها.
      windowNote: 'تُعرض الأنشطة الواقعة داخل النافذة الزمنية أعلاه، ويُحسب عدد المرات داخلها.',
      startDate: 'تاريخ البداية',
      endDate: 'تاريخ النهاية',
      endDateHint: 'يُترك فارغًا لنشاط ليوم واحد.',
      startTime: 'من الساعة',
      endTime: 'إلى الساعة',
      timeHint: 'بصيغة 24 ساعة، مثل 15:30. يُترك فارغًا لنشاط يستغرق اليوم كله.',
      recurrenceEnd: 'نهاية التكرار',
      recurrenceEndHint: 'آخر تاريخ يتكرر فيه النشاط.',
      visibilityHint: 'عام: يراه الزوار. خاص: للمسجَّلين والمسجَّلات. مخفي: للطاقم فقط.',
      // R139 — «كل الفروع» reads correctly for BOTH actors without a second
      // label: for a مديرة عامة it is every branch the association has; for
      // a مديرة scoped to one or more branches, the server already narrows
      // this to exactly hers (`resolveBranches`/`reachableBranches`,
      // `event.service.ts`) — this control never shows her a wider promise
      // than what actually gets attached.
      scopeGlobal: 'كل الفروع',
      scopeGlobalHint: 'كل الفروع المصرَّح بها للحساب؛ وللمشرفة العامة، كل فروع الجمعية.',
      // R139 — plural: the picker beneath this choice takes SEVERAL now.
      scopeBranch: 'فروع',
      scopeLabel: 'النطاق',
      scopeTargetLabel: 'الجهة المعنية',
      // R139 — the picker itself now shows "اختاري…" only until something is
      // chosen (`MultiSelectField`'s own empty state); this names what an
      // EMPTY choice under a real dimension means, once submission refuses it.
      // R139 — stated once the reader has chosen at least one فرع, so "no
      // Level chosen" reads as a decision rather than an omission.
      // القرار 169 §6 — اختيارات النشاط تجتمع كما في الحصص: ما اختير معًا يُضيّق
      // بعضه بعضًا، وما تُرك على «الكل» لا يُضيّق شيئًا.
      // القرار 169 §7 — حصة بلا مستوى ولا مجموعة ولا حلقة = كل مستوى تُدرَّس فيه المادة.
      scopeEveryLevelHint:
        'بلا مستوى ولا مجموعة ولا حلقة: تخصّ الحصة كل المستويات التي تُدرَّس فيها هذه المادة. تُحدَّد هذه المستويات عند الحفظ وتظهر عند «تعديل»؛ مستوى يبدأ تدريس المادة لاحقًا يُضاف يدويًا.',
      scopeCombineHint:
        'يخصّ النشاط من ينطبق عليهم كل ما اختير معًا (مثلًا: هذا المقر وهذا المستوى). ما تُرك على «الكل» لا يُضيّق شيئًا.',
      // النطاق يُحدَّد عند الإنشاء: إعادة توجيهه لاحقاً تغيّر — بصمت — من كان يرى النشاط.
      responsible: 'المؤطِّرة المسؤولة',
      eventAssistants: 'المؤطِّرات المساعدات',
      eventAssistantsHint: 'المسؤولة تدير النشاط؛ المساعدات يطّلعن عليه دون تعديله.',
      staffAdminOnly: 'إسناد المسؤولية عن النشاط من صلاحيات الإدارة.',
      // R176 §2 — «النطاق يُحدَّد عند الإنشاء ولا يُعدَّل.» was withdrawn: the scope
      // pickers render on edit, seeded from the item.
      scopeCategory: 'فئات',
      scopeGroup: 'مجموعات مستوى',
      scopeLevel: 'مستويات',
      // Owner-reported, 2026-09-16 — SRS Revision 155's fifth dimension, a
      // Teaching Circle. `Event` never had this arm; a class does.
      scopeCircle: 'حلقات',
      // A class's own hint, distinct from `scopeCombineHint` above: a
      // Teaching Circle UNIONS with the rest instead of narrowing it (§4.4c —
      // a circle is already Level-locked), which is the one composition
      // rule Event never needed.
      scopeHint: 'يُحدَّد عند الإنشاء فقط.',
      scopeLocked: 'لا يمكن تغيير نطاق النشاط بعد إنشائه — تغيير الجمهور إعادة إنشاء لا تعديل.',
      deleted: 'تم حذف النشاط.',
      deleteTitle: 'حذف النشاط',
      deleteBody: 'سيتم حذف نشاط «{title}» وكل مواعيده من الجدول.',
    },
    // §4.4 (المراجعة 50): كل عملية قد تمسّ سلسلة متكررة تسأل عن نطاقها أولًا.
    sessions: {
      // (R172 §8 — the «مؤطّرة هذه الحصة» row action and its dialog are gone:
      // «تعديل الحصة» carries «من يؤطِّر هذه الحصة» (R166 §2). The hint below
      // is that legend's, and still says what R91 §11 meant.)
      staffHint:
        'يخص هذه الحصة وحدها. لا يتغيّر إسناد الحصص المتكرّرة، وتعود الحصة التالية إلى المؤطّرة المعتادة.',
      // **R92 — من يحضر هذه الحصة، لا أين تُعقد.** الفصل بين الأمرين مقصود:
      // المكان يبقى كما هو، والحضور وحده هو ما يُعدَّل هنا.
      // Owner-reported, 2026-09-17 — عُمِّم من الفروع وحدها إلى خمسة أبعاد.
      audienceAction: 'الحضور',
      audienceTitle: 'الحضور في حصة {date}',
      audienceHint:
        'يخص هذه الحصة وحدها. تُعقد الحصة في مكانها المعتاد، ويمكن أن يحضرها مستفيدون ومستفيدات من فرع أو فئة أو مستوى أو مجموعة أو حلقة إضافية. الحصص القادمة تعود إلى وضعها الطبيعي.',
      audienceVenue: 'مكان الحصة:',
      audienceBranchesHint:
        'القائمة المختارة هي حضور هذه الحصة. لإرجاعها إلى الوضع المعتاد، يُرجى إزالة كل الفروع.',
      audienceCount: {
        one: 'حضور متوقَّع لمستفيد(ة) واحد(ة)',
        two: 'حضور متوقَّع لاثنين من المستفيدين والمستفيدات',
        few: 'حضور متوقَّع لـ{n} مستفيدين ومستفيدات',
        many: 'حضور متوقَّع لـ{n} من المستفيدين والمستفيدات',
      },
      audienceOverridden: 'حضور خاص بهذه الحصة',
      audienceSaved: 'حُفظ حضور هذه الحصة.',
      audienceSaveFailed: 'تعذّر حفظ الحضور. يُرجى التحقّق من الفروع المختارة.',
      audienceLoadFailed: 'تعذّر تحميل حضور هذه الحصة.',
      // Owner-reported, 2026-09-17 — هذه الحصة وحدها، على قدم المساواة مع
      // القاعة وطريقة الحضور أعلاه.
      subjectLabel: 'المادة',
      subjectHint: 'يخص هذه الحصة وحدها. اختيار «الوضع الافتراضي» يُرجعها إلى مادة الجدول.',
      subjectInherit: 'الوضع الافتراضي (مادة الجدول)',
      title: 'حصص الجدول',
      caption: 'الحصص',
      backToSchedules: 'العودة إلى الجداول',
      colDate: 'التاريخ',
      colTime: 'التوقيت',
      colStatus: 'الحالة',
      colProtection: 'محمية من التعديل',
      notProtected: 'قابلة للتعديل',
      status: {
        scheduled: 'مبرمجة',
        held: 'أُنجزت',
        cancelled: 'ملغاة',
      },
      // الرموز جزء من العقد: إعادة تسميتها تغيّر سجل المسؤولة لسبب استثناء الحصة.
      protection: {
        OVERRIDDEN: 'عُدِّلت يدويًا',
        LIFECYCLE: 'أُنجزت أو أُلغيت',
        HAS_CONTENT: 'مرتبط بها محتوى',
        HAS_ATTENDANCE: 'سُجِّل فيها الحضور',
      },
      editTitle: 'تعديل الحصة',
      // المراجعة 269 — تحويل الحصة إلى اختبار يحلّ محلها.
      typeLabel: 'النوع',
      typeClass: 'حصة',
      typeHint: 'اختيار نوع اختبار يجعل هذه الحصة اختبارًا يحلّ محلها.',
      convertHint:
        'تصبح هذه الحصة اختبارًا في تاريخها ووقتها ومكانها، للمستفيدين أنفسهم وبالمؤطِّرين أنفسهم، ولا تظهر الحصة بعد ذلك في التقويم. حذف الاختبار يعيدها حصة كما كانت.',
      convertLevel: 'مستوى الاختبار',
      convertSubject: 'المادة',
      convertSurah: 'السورة',
      convertSurahNone: 'بدون',
      convertMax: 'العلامة القصوى',
      convertSubmit: 'تحويلها إلى اختبار',
      convertNeedsLevel: 'اختر مستوى الاختبار.',
      convertNeedsSubject: 'اختر المادة.',
      convertBadMax: 'العلامة القصوى عدد أكبر من صفر.',
      convertFailed: 'تعذّر تحويل الحصة إلى اختبار. يرجى المحاولة مرّة أخرى.',
      becameExam: 'أصبحت اختبارًا',
      revertAction: 'إرجاعها حصة',
      revertTitle: 'إرجاعها حصة',
      revertBody: 'يُحذف الاختبار (إلى سلة المحذوفات) وتعود الحصة كما كانت في التقويم.',
      revertConfirm: 'إرجاعها حصة',
      revertFailed: 'تعذّر إرجاعها حصة. يرجى المحاولة مرّة أخرى.',
      // المراجعة 166 §2 — كل ما يخصّ حصة واحدة في نافذة واحدة.
      audienceLegend: 'لمن هذه الحصة',
      staffLegend: 'من يؤطِّر هذه الحصة',
      scopeLegend: 'ما الذي يشمله التعديل؟',
      scope: {
        this_session: 'هذه الحصة وحدها',
        this_and_future: 'هذه الحصة وكل ما بعدها',
        all_sessions: 'كل حصص هذا الجدول',
      },
      scopeHint: {
        this_session: 'حصة {date} فقط. تُعلَّم كمعدَّلة يدويًا فلا يمسّها أي تعديل لاحق على الجدول.',
        this_and_future: 'يُقسَّم الجدول عند {date}: ما قبله يبقى كما هو، وما بعده يتبع القيم الجديدة.',
        all_sessions: 'الجدول نفسه ({total} حصة معروضة). الحصص المعدَّلة يدويًا تبقى على حالها.',
      },
      willChange: {
        this_session: 'سيتغيّر: حصة {date} وحدها.',
        this_and_future: 'سيتغيّر: حصة {date} وكل ما يليها. ما قبلها لا يُمسّ.',
        all_sessions: 'سيتغيّر: كل حصص هذا الجدول عدا المحمية منها.',
      },
      dateOnlyThisSession: 'نقل التاريخ متاح مع «هذه الحصة وحدها» فقط — النطاقان الآخران يعدّلان قاعدة التكرار، وللقاعدة أوقات لا تاريخ.',
      // Owner-reported, 2026-09-15 — الفرع والمستوى والمادة والسنة والنمط
      // كانت مجمَّدة بعد الإنشاء (مراجعة 57)؛ «هذه الحصة وكل ما بعدها» تفتحها
      // عبر التقسيم نفسه الذي يحمي التاريخ — لا آلية جديدة، بل الآلية القائمة
      // بحرية الإنشاء نفسها.
      identityLegend: 'الفرع والمستوى والمادة والسنة (اختياري)',
      identityHint: 'تُطبَّق هذه التغييرات فقط على النصف الجديد من الجدول (من {date} فصاعدًا)؛ الحصص السابقة تبقى كما كانت.',
      // R138 — هل هناك حصص معدَّلة يدويًا سيطالها هذا التعديل، وإن كان كذلك،
      // كيف تُطبَّق التغييرات عليها؟ القرار على مستوى الحصة كاملةً، وليس حقلاً
      // حقلاً (§4.4).
      manualEditsTitle: 'حصص معدَّلة يدويًا',
      manualEditsBody: 'هناك حصص معدّلة يدويًا ضمن هذا الجدول. كيف تُطبَّق التغييرات؟',
      manualEditsCount: 'يطال هذا القرار {n} من الحصص المعدَّلة يدويًا.',
      manualEditsOverwrite: 'تطبيق التغييرات على جميع الحصص، بما فيها الحصص المعدّلة يدويًا',
      manualEditsPreserve: 'الإبقاء على الحصص المعدّلة يدويًا كما هي',
      startTime: 'من الساعة',
      endTime: 'إلى الساعة',
      timeHint: 'بصيغة 24 ساعة، مثل 15:30.',
      savedOne: 'تم تعديل هذه الحصة وحدها.',
      savedSplit: 'تم تقسيم الجدول: ما قبل هذا التاريخ بقي كما هو.',
      savedAll: 'تم تعديل الجدول. الحصص المحمية بقيت على حالها.',
      cancel: 'إلغاء الحصة',
      cancelTitle: 'إلغاء حصة {date}',
      // R83.2 — السبب اختياري: أحياناً لا تُعقد الحصة دون تفصيل، واشتراط جملة
      // قبل تسجيل ذلك بوّابة بلا فائدة. R83.1 — الحصة الملغاة تختفي من التقويم.
      cancelBody:
        'تختفي هذه الحصة من التقاويم، وتبقى بقية حصص الجدول كما هي. السبب اختياري، ويظهر في الإشعار إن كُتب.',
      cancelReason: 'سبب الإلغاء (اختياري)',
      cancelReasonHint: 'اختياري — يُسجَّل في سجل التدقيق ويظهر في الإشعار إن كُتب.',
      cancelled: 'تم إلغاء الحصة.',
      // R172 §9 — «حذف» موعد واحد: لا ينبغي أن يوجد (زائد أو مكرَّر)، بخلاف «إلغاء» (لم يُعقد).
      deleteTitle: 'حذف حصة {date}',
      deleteBody:
        'سيُنقل هذا الموعد إلى سلة المحذوفات ويمكن استرجاعه خلال سبعة أيام؛ ما يحمله من حضور وتسجيلات يذهب معه بعدها. الإلغاء يبقيه في السجل «مُلغى»؛ الحذف يزيله.',
      deleted: 'حُذفت الحصة.',
      deleteBlockedExam: 'لا يمكن حذف هذه الحصة: أُجري فيها اختبار. يُرجى حذف الاختبار من الجدولة أولًا إن كان ذلك مقصودًا.',
      restore: 'إعادة البرمجة',
      // القرار 193 — تسأل أولًا، وإن رفض الخادم بقي الحوار مفتوحًا بالسبب.
      restoreTitle: 'إعادة برمجة حصة {date}',
      restoreBody: 'تعود هذه الحصة إلى التقويم مبرمجةً كما كانت — ولو مضى تاريخها — وتُصحَّح إشعارات إلغائها لمن قرأها.',
      restored: 'أُعيدت برمجة الحصة.',
      // (القرار 194 — إلغاء حصة مضى تاريخها يمكن التراجع عنه؛ جملة الرفض سُحبت.)
      alreadyHeld: 'لا يمكن تعديل حصة أُنجزت.',
    },
    trash: {
      // القرار 191 — كل سجل في السلة يمكن استعادته أو حذفه نهائيًا.
      lede: 'السجلات المحذوفة. كل سجل هنا يمكن استعادته أو حذفه نهائيًا، وما لم يُتّخذ فيه قرار يُحذف تلقائيًا بعد سبعة أيام.',
      caption: 'السجلات المحذوفة',
      colRecord: 'السجل',
      colEntity: 'النوع',
      colDeletedAt: 'تاريخ الحذف',
      colDeletedBy: 'حذفه',
      colPurge: 'الحذف النهائي',
      colRestorable: 'الاستعادة',
      allEntities: 'الكل',
      from: 'من',
      to: 'إلى',
      searchPlaceholder: 'البحث بالاسم أو النوع',
      bySystem: 'النظام',
      canRestore: 'متاحة',
      purge: 'حذف نهائي',
      colPurgeable: 'الحذف النهائي',
      canPurge: 'متاح',
      purgeTitle: 'حذف نهائي لا رجعة فيه',
      purgeBody:
        'سيُحذف «{record}» نهائيًا مع كل ما يتبعه، ولا يمكن التراجع عن هذا الإجراء.',
      // القرار 191 — ما يذهب مع السجل يُقال قبل التأكيد لا بعده.
      purgeTakesClass:
        'تذهب معه كل مواعيده — حضورها وتسجيلاتها وما أُجري فيها من اختبارات بإجاباته ونقاطه — وكل ما حُذف تحته من سجلات.',
      purgeTakesSession: 'يذهب معها حضورها وتسجيلها وما أُجري فيها من اختبار بإجاباته ونقاطه.',
      purgeTakesEvent: 'يذهب معه جمهوره ومن أُسند إليه والحضور المسجَّل فيه والإشعارات التي أُرسلت بشأنه.',
      purgeTakesUser:
        'تُمحى بيانات الحساب الشخصية وبيانات دخوله نهائيًا، ويبقى أثر غير معرِّف لسجل المسؤولية.',
      purged: 'تم الحذف النهائي.',
      purgeFailed: 'تعذّر الحذف النهائي.',
      purgeRefused: {
        LAST_SUPER_ADMIN: 'تعذّر: هذا آخر حساب مشرفة عامة نشط في المنصة.',
        RESPONSIBILITIES_ASSIGNED: 'تعذّر: لهذا الحساب مسؤوليات تأطير قائمة — يُرجى إزالتها أولًا.',
      },
      dependentsExist: 'لا يمكن الحذف النهائي: ما يزال هناك سجل مرتبط بهذا العنصر.',
      // تُسمّى الجهة الحاجزة بلغة المجال لا باسم قيد قاعدة البيانات (القاعدة M).
      // القرار 191 — ما يحجز السجل سجلٌّ حيٌّ لم يُحذف قط؛ يُسمّى، ويُحذف أو
      // يُنقل أولًا. أمّا ما حُذف تحته فيذهب معه من تلقاء نفسه.
      dependentsExistNamed:
        'لا يمكن الحذف النهائي: ما يزال {what} غير محذوف مرتبطًا بهذا العنصر. يُرجى حذفه أو نقله أولًا ثم إعادة المحاولة.',
      blocker: {
        LevelSubject: 'إسناد مادة إلى مستوى',
        CategorySubject: 'إسناد مادة إلى فئة',
        Level: 'مستوى',
        RecurringCourseSchedule: 'عنصر في الجدولة',
        Enrollment: 'تسجيل مستفيد(ة)',
        AdministrativeGroup: 'مجموعة مستوى',
        TeachingGroup: 'حلقة',
        StudentTeachingGroup: 'عضوية حلقة',
        Exam: 'اختبار',
        ExamQuestion: 'سؤال اختبار',
        StudentExamSubmission: 'إجابات اختبار',
        Grade: 'نقطة مسجَّلة',
        LevelSurah: 'سورة في مقرر الحفظ',
        LevelCompletionMark: 'شهادة إتمام مستوى',
        Room: 'قاعة',
        Event: 'نشاط',
        EventStaff: 'إسناد نشاط',
        Session: 'حصة',
        SessionContent: 'ربط مادة بحصة',
        SessionRecording: 'تسجيل حصة',
        Attendance: 'سجل حضور',
        Notification: 'إشعار',
        EducationalContent: 'مادة تعليمية',
        AcademicPeriod: 'فصل دراسي',
        User: 'حساب',
        UserBranchRole: 'صفة مسنَدة',
        ChildApplication: 'طلب تسجيل',
        FamilyLink: 'رابط أسري',
        TeacherCapability: 'ملف تدريسي',
        FramingPreference: 'تفضيل تأطير',
        CirclePreference: 'تفضيل حلقة',
        QuranProgressLog: 'سجل تقدم قرآني',
      },
      purgeBlocked: {
        NOT_YET_SUPPORTED: 'غير متاح بعد',
      },
      restore: 'استعادة',
      restored: 'تمت استعادة السجل.',
      restoreTitle: 'استعادة السجل',
      restoreBody: 'سيعود سجل «{record}» إلى مكانه.',
      // القرار 191 — كل نوع يُستعاد؛ ما لا يمكن لهذا السجل بعينه يُقال باسمه عند المحاولة.
      blocked: {
        NOT_YET_SUPPORTED: 'غير متاحة بعد لهذا النوع.',
      },
      parentDeleted: 'يُرجى استعادة السجل الأصل أولًا — لا يمكن إعادة سجل إلى أصل محذوف.',
      alreadyPurged: 'مضت مهلة الاحتفاظ وحُذف السجل نهائيًا، فلا يمكن استعادته.',
      notDeleted: 'هذا السجل غير محذوف أصلًا.',
      duplicateLive: 'تعذّرت الاستعادة: سجل حيّ يشغل مكانه الآن (التسجيل نفسه، الاسم نفسه، الحضور نفسه). يُرجى حذفه أولًا ثم إعادة المحاولة.',
      notEnrolled: 'تعذّرت الاستعادة: تسجيل المستفيد(ة) في هذا المستوى لم يعد قائمًا، فلا عودة إلى حلقة فيه.',
      restorationExpired: 'تعذّرت الاستعادة: انقضت مهلة استعادة الحساب.',
      restoreFailed: 'تعذّرت الاستعادة.',
      // القرار 169 §8 — الحلقة والجدولة والمستوى تعود بما أُزيل معها، حيث ما زال ممكنًا.
      seatsRestored: 'أُعيد {n} من المستفيدين والمستفيدات إلى الحلقة.',
      seatsNotRestored: 'تعذّرت إعادة {n} من المستفيدين والمستفيدات: لتوزيعهم على حلقة أخرى أو لانتهاء تسجيلهم في المستوى.',
      sessionsRestored: 'عادت {n} حصة (الماضية منها وما يمكن من القادمة).',
      sessionsNotRestored: 'لم تعد {n} حصة لأن تاريخها مضى.',
      eventLinksRestored: 'أُعيد توجيه {n} نشاط إليه.',
      eventLinksUnknown: 'حُذف هذا السجل قبل تسجيل الأنشطة الموجَّهة إليه، فيُرجى مراجعة جمهور الأنشطة يدويًا.',
      // القرار 191 — ما عاد مع النشاط والمادة التعليمية والرابط الأسري.
      scopeLinksRestored: 'عاد النشاط إلى جمهوره ({n} فرعًا وفئةً ومستوًى ومجموعةً ما زالت قائمة).',
      scopeLinksUnknown: 'حُذف هذا النشاط قبل تسجيل جمهوره، فيُرجى مراجعة جمهوره يدويًا.',
      fileRestoreQueued: 'يُعاد الملف من الحجر إلى مكانه خلال لحظات.',
      reopenedAsPending: 'عاد الرابط طلبًا معلَّقًا بانتظار البتّ فيه من جديد.',
      cascadeUnknown: 'عاد السجل وحده: حُذف قبل تسجيل ما أُزيل معه، فيُرجى مراجعة ما كان يتبعه يدويًا.',
      scheduleConflict: 'تعذّرت الاستعادة: القاعة أو إحدى المؤطِّرات حُجزت في الأثناء في نفس المواعيد. يُرجى حلّ التعارض ثم إعادة المحاولة.',
      incompleteSnapshot: 'هذا السجل حُذف قبل تسجيل ما أُزيل معه، فلا يمكن استعادته كاملًا.',
      retentionNote:
        'تبقى مهلة السبعة أيام هي المسار الافتراضي؛ الحذف النهائي إجراء متاح للمشرفة العامة وحدها، ولا يمكن التراجع عنه.',
      entity: {
        Branch: 'فرع',
        Room: 'قاعة',
        Category: 'فئة',
        Subject: 'مادة',
        Level: 'مستوى',
        AdministrativeGroup: 'مجموعة إدارية',
        TeachingGroup: 'حلقة',
        RecurringCourseSchedule: 'جدول حصص',
        Session: 'حصة',
        Event: 'نشاط',
        Exam: 'اختبار',
        ExamQuestion: 'سؤال اختبار',
        Attendance: 'سجل حضور',
        EducationalContent: 'مادة تعليمية',
        Enrollment: 'تسجيل في مستوى',
        StudentTeachingGroup: 'عضوية حلقة',
        LevelSubject: 'مادة المستوى',
        // R172 §1's join — its Trash row read as a raw key until 2026-09-25.
        CategorySubject: 'مادة لكل مستويات الفئة',
        LevelSurah: 'سورة مقررة',
        SessionContent: 'ربط مادة بحصة',
        FamilyLink: 'رابط أسري',
        QuranProgressLog: 'سجل تقدم قرآني',
        HijriMonthStart: 'بداية شهر هجري',
        SchedulingType: 'نوع نشاط',
        AcademicYear: 'سنة دراسية',
        Partner: 'شريك',
        User: 'مستخدم',
      },
    },
    // R88 — الملف التدريسي: بيانات تخطيط لا صلاحيات. الإسناد وحده يمنح الصلاحية.
    teachers: {
      caption: 'المؤطِّرات',
      // عناوين الأعمدة موجزة عمدًا؛ الشرح الكامل داخل الملف التدريسي.
      colSubjects: 'المواد',
      colCategories: 'الفئات',
      colAvailability: 'الأوقات المتاحة',
      // القرار 215 — التصفية بالفرع وبالإتاحة في الفصل الحالي.
      filterBranch: 'الفرع',
      filterNow: 'الإتاحة هذا الفصل',
      colNow: 'هذا الفصل',
      noAvailability: 'لم تُسجَّل',
      // القرار 199 §8 — المعدود يوافق العدد (1، 2، 3–10، 11+).
      ranges: { one: 'فترة واحدة', two: 'فترتان', few: '{n} فترات', many: '{n} فترة' },
    },
    teachingProfile: {
      action: 'الملف التدريسي',
      title: 'الملف التدريسي — {name}',
      planningOnly:
        'هذه بيانات تخطيط تساعد الإدارة على اختيار الإسناد. لا تمنح بذاتها أيّ صلاحية: الصلاحية تأتي من إسناد الحصة فعلاً.',
      subjects: 'المواد التي يمكنها تدريسها',
      categories: 'الفئات',
      availability: 'الأوقات المتاحة',
      noAvailability: 'لم تُسجَّل أوقات بعد.',
      addRange: 'إضافة فترة',
      weekday: 'اليوم',
      from: 'من',
      to: 'إلى',
      mode: 'طريقة التأطير في هذه الفترة',
      modeUnknown: 'غير محددة (بيانات سابقة)',
      modeHint: 'يُرجى اختيار طريقة التأطير في هذه الفترة: حضوريًا أو عن بُعد أو كليهما. عدم التحديد يبقى قيمة قديمة غير معروفة.',
      saved: 'حُفظ الملف التدريسي.',
      saveFailed: 'تعذّر حفظ الملف التدريسي. يُرجى التحقّق من الفترات: لا يجوز تداخلها.',
      loadFailed: 'تعذّر تحميل الملف التدريسي.',
      // R256 — her own save takes priority over this one.
      teacherSavedFirst: 'حفظت المؤطِّرة ملفها في هذه الأثناء، فبقي ما حفظته وهو المعروض الآن.',
    },
    users: {
      caption: 'المستخدمون',
      colEmail: 'البريد الإلكتروني',
      // §14.2 يعرض الاسم في عمودين (2026-08-28).
      colFirstName: 'الاسم الشخصي',
      colLastName: 'الاسم العائلي',
      colBranches: 'الفروع',
      // R111 — حذف الحساب. النص يقول ما الذي يبقى، لأن الوعد بحذفٍ لا يحدث هو
      // النتيجة الوحيدة غير المقبولة.
      thisAccount: 'هذا الحساب',
      // R133 — **مفهوم واحد**: حذف الحساب. «الحذف» يضع الحساب في سلة المحذوفات
      // سبعة أيام؛ و«الحذف النهائي» يفعل الآن ما تفعله المهلة بعدها. النصّان
      // يقولان الشيء نفسه عن النتيجة: يُحذف سجلها التعليمي الخاص بها، ويبقى ما
      // يخصّ غيرها.
      deleteAccount: 'حذف الحساب',
      deleteTitle: 'حذف الحساب',
      deleteBody:
        'سيُحذف حساب «{name}» وتُنهى جلساته فوراً ولن يعود بريد Google يفتحه. يمكن استرجاعه من سلة المحذوفات خلال سبعة أيام؛ وبعدها يُحذف نهائياً هو وسجله التعليمي الخاص به. ما يخصّ غيره — الحصص والاختبارات والمحتوى التعليمي وسجلات الآخرين — يبقى كما هو.',
      deletePermanent: 'حذف نهائي الآن',
      deletePermanentTitle: 'حذف نهائي للحساب',
      deleteBodyPermanent:
        'سيُحذف حساب «{name}» نهائياً الآن دون انتظار مهلة السبعة أيام: بيانات الدخول والبيانات الشخصية والسجل التعليمي الخاص به — التسجيلات والنقاط والحفظ والحضور وأوراق الاختبارات ورقم التسجيل. لن يبقى ما يُثبت المستوى، وقد يتعذّر إصدار شهادة لاحقاً. ما يخصّ غيره يبقى كما هو. لا يمكن التراجع.',
      deleted: 'حُذف الحساب.',
      // **«حساب بلا دخول» ليس حالة منتَج** (قرار صاحبة المنصة، 2026-08-28): كل
      // حساب يُنشأ عبر التسجيل ببريد Google، والقاصر يدخل ببريد وليّ أمره. ما
      // يبقى فعلاً هو حساب هُيّئ من طرف الإدارة ولم يُسجَّل الدخول إليه بعد،
      // فيقول النص ذلك بدل أن يعلن حالةً لا وجود لها.
      noEmail: 'في انتظار أول تسجيل دخول',
      editTitle: 'تعديل بيانات المستخدم',
      colName: 'الاسم',
      colNickname: 'الكنية',
      colReferenceCode: 'الرمز المرجعي',
      colRoles: 'الأدوار',
      colStatus: 'الحالة',
      colPhone: 'الهاتف',
      searchPlaceholder: 'اسم أو كنية أو هاتف أو بريد أو رمز مرجعي',
      searchHint: 'حرفان على الأقل.',
      allRoles: 'الكل',
      allStatuses: 'الكل',
      allBranches: 'الكل',
      // حساب بلا دور يستطيع الدخول ولا يصل إلى شيء — تُذكر الحالة لا تُخفى.
      noRoles: 'بلا دور',
      platformOwner: 'مالكة المنصة',
      platformOwnerRolesProtected:
        'يبقى دور المشرفة العامة بنطاق كل الفروع محميًا ما دامت هذه المستخدمة مالكة المنصة. يمكن إضافة أدوار أخرى أو تعديلها وحذفها كالمعتاد.',
      platformOwnerProtected:
        'هذا حساب مالكة المنصة. يُرجى نقل ملكية المنصة إلى مشرفة عامة عالمية نشطة قبل إيقافه أو حذفه أو إزالة دور المشرفة العامة العالمي.',
      transferOwnership: 'نقل ملكية المنصة',
      transferOwnershipTitle: 'تأكيد نقل ملكية المنصة',
      transferOwnershipBody:
        'ستصبح «{name}» مالكة المنصة الوحيدة. ستبقى المالكة الحالية مشرفة عامة، ولن يُحذف أو يُوقف أي حساب تلقائيًا.',
      ownershipTransferred: 'تم نقل ملكية المنصة. بقيت المالكة السابقة مشرفة عامة.',
      ownerTargetIneligible:
        'يجب أن تكون المالكة الجديدة حسابًا نشطًا قائمًا يحمل دور المشرفة العامة بنطاق كل الفروع.',
      ownerTransferSelf: 'هذا الحساب يملك المنصة بالفعل.',
      noRolesWarning: 'هذا الحساب بلا أي دور. سيتمكن صاحبه من الدخول دون الوصول إلى أي شيء.',
      // R71 audit — this dictionary had drifted from `role.*` above: «أستاذة»
      // for a مؤطرة and a second spelling of every other label. One concept,
      // one set of words; the association's own, which §2.1 already uses.
      role: {
        super_admin: 'مشرفة عامة',
        admin: 'مسؤولة',
        teacher: 'مؤطِّرة',
        student: 'مستفيد(ة)',
        parent: 'ولي أمر',
      },
      status: {
        pending: 'بانتظار الموافقة',
        active: 'نشط',
        suspended: 'موقوف',
        rejected: 'مرفوض',
      },
      email: 'بريد Google',
      branchScope: 'نطاق الفرع',
      branchScopeHint: '«كل الفروع» تعني صلاحية غير مقيدة بفرع، لا غياب الفرع.',
      // الأدوار صارت قسماً داخل نموذج التعديل، لا نافذة منفصلة (2026-08-28).
      rolesHeading: 'الأدوار',
      // الحفظ كان يرفض بصمت عندما تكون الحقول المطلوبة فارغة (2026-08-28).
      fixFieldsFirst: 'يرجى إكمال الحقول المطلوبة قبل الحفظ.',
      assignRoles: 'الأدوار',
      rolesTitle: 'أدوار {name}',
      addRole: 'إضافة دور',
      // R169 §2 — said, because the old belief («بعد تسجيل دخول جديد») was wrong.
      rolesSaved: 'تم حفظ الأدوار. تظهر لصاحب(ة) الحساب عند فتح أي صفحة أو تحديثها — دون تسجيل دخول جديد — ويصلها إشعار بذلك.',
      suspend: 'إيقاف الحساب',
      suspendTitle: 'إيقاف حساب {name}',
      // ما تحتاج المسؤولة معرفته قبل التأكيد: الإيقاف ينهي الجلسات فورًا.
      suspendBody: 'سيتم إنهاء كل جلسات هذا الحساب فورًا، ولن يتمكن صاحبه من الدخول حتى إعادة تفعيله.',
      suspendReason: 'سبب الإيقاف',
      suspendReasonHint: 'يُسجَّل في سجل التدقيق، وهو الأثر الوحيد لسبب سحب الوصول.',
      suspended: 'تم إيقاف الحساب وإنهاء جلساته.',
      reactivate: 'إعادة التفعيل',
      reactivateTitle: 'إعادة تفعيل الحساب',
      reactivateBody: 'سيعود حساب «{name}» إلى الحالة النشطة. تبقى الجلسات السابقة منتهية، فيلزم تسجيل الدخول من جديد.',
      reactivated: 'تمت إعادة تفعيل الحساب.',
      lastSuperAdmin: 'تعذّر التنفيذ: هذه آخر مديرة عامة نشطة. يُرجى تعيين مديرة عامة أخرى أولًا.',
      selfSuspension: 'لا يمكن للمستخدم إيقاف حسابه الخاص.',
      invalidTransition: 'حالة الحساب لا تسمح بهذا الإجراء.',
      forbidden: 'هذا الإجراء خارج صلاحيات هذا الحساب. إسناد أدوار الإدارة للمديرة العامة وحدها.',
      notFound: 'هذا المستخدم غير موجود أو خارج نطاق الصلاحية.',
    },
    levels: {
      // §8 — الأعداد كانت تُطلب من الخادم ولا تُعرض، فيبدو المستوى المُهيَّأ
      // كالمستوى الفارغ تماماً.
      colGroups: 'المجموعات',
      colSubjects: 'المواد',
      colDefaultVisibility: 'الظهور الافتراضي',
      // NEW L — وصف المستوى.
      colDescription: 'الوصف',
      descriptionHint: 'جملة قصيرة تُعرّف بالمستوى — تظهر تحت الاسم. اختيارية.',
      caption: 'المستويات',
      create: 'إضافة مستوى',
      editTitle: 'تعديل المستوى',
      colName: 'الاسم',
      colCategory: 'الفئة',
      colGender: 'الفئة المستهدفة',
      colStudents: 'المستفيدون والمستفيدات',
      allCategories: 'الكل',
      gender: {
        any: 'الجميع',
        girls_only: 'الإناث فقط',
        boys_only: 'الذكور فقط',
      },
      genderHint: 'يحدَّد هنا لا في الاسم، حتى يتمكن النظام من التحقق منه عند التسجيل.',
      // المراجعة 180 §4/§6 — سنّ المستوى، ودوره في «رحلة التعلّم» على الصفحة الرئيسية.
      colAge: 'السن',
      journeyRoleLabel: 'دور المستوى في مسار التعلّم',
      journeyRole: {
        step: 'مرحلة في المسار (الافتراضي)',
        preparatory: 'برنامج تمهيدي يُلتحق منه بالمستوى الأول',
      },
      journeyRoleHint:
        'المرحلة العادية هي الدرجة التالية في مسار الفئة. البرنامج التمهيدي (كمحو الأمية) يقود إلى المستوى الأول للفئة ولا يُشترط للالتحاق المباشر به.',
      // المراجعة 233 — مساران متوازيان في الفئة، ومستويات الالتحاق.
      trackLabel: 'المسار داخل الفئة',
      colTrack: 'المسار',
      entryBadge: 'مستوى التحاق',
      track: {
        none: 'بدون',
        younger: 'صغار',
        older: 'كبار',
      },
      trackHint: 'مستويات المسار الواحد تتتابع فيما بينها، وتُعرض في صفحة البرامج مسارًا مستقلًا.',
      acceptsNewcomers: 'يستقبل الملتحقين الجدد',
      acceptsNewcomersHint: 'يُقترح هذا المستوى عند قبول ملتحق جديد؛ وتُنبَّه الإدارة إن اختارت غيره.',
      firstGroupBranch: 'فرع «المجموعة 1»',
      firstGroupHint:
        'الفرع لا يُحفظ في المستوى؛ هو مكان المجموعة الأولى التي تُنشأ معه، إذ لا يمكن تسجيل أحد في مستوى بلا مجموعة.',
      branchRequired: 'يُرجى اختيار فرع للمجموعة الأولى.',
      categoryHint: 'الفئة التي ينتمي إليها المستوى.',
      // المراجعة 181 §1 — يمكن نقل المستوى إلى فئة أخرى؛ يُدرج آخرَ ترتيبها حتى يُسحب.
      categoryMoveHint: 'يمكن نقل المستوى إلى فئة أخرى؛ ينتقل معه مستفيدوه ومستفيداته ومجموعاته وحصصه، ويُدرج في آخر ترتيب الفئة الجديدة حتى يُعاد ترتيبه.',
      // المراجعة 181 §6 — مقرر الحفظ بالأحزاب، كما تحسبه الجمعية.
      hizbLabel: 'مقرر الحفظ بالأحزاب (اختياري)',
      hizbHint: 'عدد الأحزاب المقرّرة في هذا المستوى، يظهر في «برامجنا التعليمية». السور نفسها تُضبط من «مقرر الحفظ».',
      hizbInvalid: 'يُرجى إدخال عدد صحيح بين 0 و60.',
      manageSubjects: 'مواد المستوى',
      // صفر هنا يعني أن المستوى لا يمكن أن يستقبل محتوى ولا جدول حصص — تُذكر
      // الحالة بكلمة لا برقم صامت.
      // The link's accessible name: a bare «0» is not a usable link name, and
      // the action belongs in the name rather than in the cell (WCAG 2.4.4).
      created: 'تمّ إنشاء المستوى. يمكن إنشاء مجموعة له عند الحاجة إلى تقسيمه.',
      createdWithGroup: 'تم إنشاء المستوى، ومعه «{group}» في فرع {branch}.',
      deleted: 'تم حذف المستوى ومجموعاته الفارغة.',
      deleteTitle: 'حذف المستوى',
      deleteBody: 'سيتم حذف المستوى «{name}» ومجموعاته الفارغة معه.',
      deleteBodyEnrolled:
        'المستوى «{name}» يضم تسجيلات {n} من المستفيدين والمستفيدات، ولا يمكن حذفه قبل نقلها إلى مستوى آخر.',
      thisLevel: 'هذا المستوى',
      thisItem: 'هذا العنصر',
      deleteBlocked:
        'تعذّر الحذف: ما زالت هناك تسجيلات أو حلقات أو جداول أو اختبارات أو محتوى مرتبط بهذا المستوى.',
    },
    enrollments: {
      // الصفحة صارت مستفيدة-في-كل-سطر (2026-08-28).
      enrol: 'تسجيل',
      notEnrolled: 'غير مسجَّل(ة) بعد',
      placementsTitle: 'تسجيلات {name}',
      // القرار 167 §3 — زرّ واحد ونافذة واحدة لكل تسجيلات المستفيدة.
      manage: 'إدارة التسجيلات',
      manageLede:
        'كل تسجيلات المستفيد(ة) في مكان واحد: تعديل التوزيع داخل المستوى، أو إنهاء تسجيل، أو التسجيل في مستوى آخر، أو تسجيل إتمام مستوى وتأكيد شهادته.',
      manageEmpty: 'لا يوجد للمستفيد(ة) تسجيل في أي مستوى بعد.',
      addAnother: 'تسجيل في مستوى آخر',
      addFirst: 'تسجيل في مستوى',
      completionLoadFailed: 'تعذّر تحميل حالة إتمام المستويات.',
      completion: {
        heading: 'إتمام المستوى',
        met: 'استُوفيت شروط إتمام المستوى',
        completed: 'أتمّ(ت) المستوى',
        completedOn: 'بتاريخ {date} — سجّلته {by}.',
        noSyllabus:
          'لا يمكن التحقق من شروط الإتمام: لم يُحدَّد «مقرر الحفظ» لهذا المستوى بعد. يمكن تسجيل الإتمام مع العلم بذلك.',
        unmetLead: 'لم تُستوفَ شروط إتمام هذا المستوى بعد:',
        unmetMemorisation: 'الحفظ: {done} من {total} سورة مكتملة',
        unmetExams: 'اختبارات التفسير: أُجري {done} من {total}',
        markedWhileUnmet: 'سُجِّل الإتمام مع العلم بأن الشروط لم تكن مستوفاة حينها.',
        mark: 'تسجيل إتمام المستوى',
        markTitle: 'تسجيل إتمام المستوى',
        markBodyMet: 'شروط إتمام هذا المستوى مستوفاة لدى {name}. هل يُسجَّل الإتمام؟',
        markBodyUnmet:
          'شروط إتمام هذا المستوى غير مستوفاة بعد لدى {name}. يمكن تسجيل الإتمام رغم ذلك، وسيُحفَظ في السجل أن الشروط لم تكن مستوفاة عند التسجيل. تأكيد المتابعة؟',
        marked: 'تم تسجيل إتمام المستوى. الشهادة لا تظهر للمستفيد(ة) إلا بعد تأكيدها.',
        unmark: 'إلغاء تسجيل الإتمام',
        unmarkTitle: 'إلغاء تسجيل إتمام المستوى',
        unmarkBody: 'يُلغى تسجيل الإتمام فقط؛ الحفظ والاختبارات والنقاط لا تتأثر. يُحفَظ الإلغاء في سجل التدقيق.',
        unmarked: 'أُلغي تسجيل إتمام المستوى.',
        certificateHidden: 'الشهادة غير ظاهرة للمستفيد(ة) بعد.',
        certificateShown: 'الشهادة رقم {number} ظاهرة في لوحة المستفيد(ة) منذ {date}.',
        issue: 'تأكيد إظهار الشهادة',
        issueTitle: 'تأكيد إظهار الشهادة',
        issueBody:
          'ستظهر شهادة إتمام هذا المستوى في لوحة {name} (وفي لوحة وليّ الأمر إن وُجد)، ويمكن تحميلها بصيغة PDF.',
        issued: 'الشهادة ظاهرة الآن في لوحة المستفيد(ة).',
        withdraw: 'سحب الشهادة',
        withdrawTitle: 'سحب الشهادة',
        withdrawBody: 'تختفي الشهادة من لوحة المستفيد(ة). يبقى تسجيل الإتمام ورقم الشهادة محفوظين، ويمكن تأكيدها من جديد.',
        withdrawn: 'سُحبت الشهادة من لوحة المستفيد(ة).',
        refusedCertificateIssued: 'الشهادة ظاهرة للمستفيد(ة). يُرجى سحب الشهادة أولًا ثم إلغاء تسجيل الإتمام.',
      },
      enrolling: 'تسجيل {name}',
      // The `＋` is the shared Add button's now (`variant="add"`), not this
      // string's: a glyph typed into a label is a glyph one screen can forget.
      add: 'تسجيل مستفيد(ة)',
      student: 'المستفيد(ة)',
      searchHint: 'البحث بالاسم…',
      // تعديل التسجيل يغيّر التوزيع داخل التسجيل، لا هويّته.
      identityFixed:
        'المستوى والمقر لا يُعدَّلان هنا. لنقل المستفيد(ة) إلى مستوى أو مقر آخر: يُنهى هذا التسجيل ثم يُنشأ تسجيل جديد.',
      // الاتجاه: المستفيدة أولاً، ثم المستويات المتاحة لها (R27 + BR-21).
      // المستوى المسجَّلة فيه أصلاً لا يُعرَض، وباقي المستويات تبقى متاحة.
      levelsForStudent: 'تُعرَض المستويات المتاحة للمستفيد(ة).',
      noLevelsForStudent: 'لا يوجد مستوى متاح للمستفيد(ة) حالياً.',
      branch: 'المقر',
      caption: 'تسجيلات المستفيدين والمستفيدات',
      searchPlaceholder: 'البحث باسم المستفيد(ة)…',
      filterLevel: 'تصفية بالمستوى',
      allLevels: 'الكل',
      noGroup: 'المستوى مباشرة',
      /**
       * R122 — التسجيل صار مرتبطاً بفصل دراسي، فينتهي بانتهائه بدل أن يبقى
       * سارياً إلى أن يحذفه أحد.
       */
      periodLabel: 'الفصل الدراسي',
      semester: 'الفصل {n}',
      periodPlaceholder: 'اختيار…',
      periodHint: 'التسجيل يخصّ هذا الفصل، وينتهي بانتهائه تلقائياً.',
      periodNone:
        'لم تُسجَّل بعد أي فصول دراسية. على المشرفة العامة إدخال فصول السنة الدراسية أولاً.',
      periodNoneCurrent:
        'لا فصل دراسي مسجَّل يغطي تاريخ اليوم. يُرجى اختيار فصل من القائمة، أو طلب تسجيل الفصل الحالي من المشرفة العامة.',
      periodRequired: 'يرجى اختيار الفصل الدراسي قبل الحفظ.',
      // المراجعة 271 — التسجيل لسنة دراسية كاملة هو المعتاد، ولفصل واحد استثناءً.
      termLegend: 'مدة التسجيل',
      termYear: 'السنة الدراسية كاملة',
      termSemester: 'فصل دراسي واحد',
      yearLabel: 'السنة الدراسية',
      yearHint: 'التسجيل يشمل كل فصول هذه السنة، بما فيها فصل يُضاف لاحقًا.',
      yearRequired: 'يرجى اختيار السنة الدراسية قبل الحفظ.',
      wholeYear: '(السنة كاملة)',
      periodColumn: 'الفصل',
      periodUnrecorded: 'غير مسجَّل',
      currentBadge: 'جارٍ',
      endedBadge: 'منتهٍ',
      levelRequired: 'يرجى اختيار المستوى قبل الحفظ.',
      branchUnknown:
        'تعذّر تحديد مقرّ المستفيد(ة). يُرجى اختيار مجموعة، أو إضافة مقرّ من تعديل بيانات المستخدم.',
      levelOnly: 'بدون',
      // The internal revision number is gone. It said «بعد المراجعة 66» — a
      // number no reader of this screen can look up, and the platform's own
      // rule is that engineering references never reach a user-facing surface.
      // What replaces it is the MEANING that revision carries.
      groupHint: 'يُختار «بدون» للتسجيل في المستوى مباشرة.',
      enrolled: 'تم التسجيل.',
      genderRestricted: 'هذا المستوى مخصَّص لجنس واحد، ولا يمكن تسجيل المستفيد(ة) فيه.',
      alreadyInGroup: 'للمستفيد(ة) تسجيل في مجموعة أخرى من هذا المستوى.',
      already: 'للمستفيد(ة) تسجيل في هذا المستوى أصلًا.',
      outOfScope: 'المستوى أو المقر أو المجموعة خارج نطاق الصلاحية.',
      circles: 'الحلقات',
      noCircles: 'لا حلقات',
      editTitle: 'تعديل التسجيل',
      updated: 'حُدِّث التسجيل.',
      levelFixed:
        'المستوى لا يُعدَّل هنا: التسجيل هو ارتباط المستفيد(ة) بمستوى بعينه، فالانتقال إلى مستوى آخر يكون بإنهاء هذا التسجيل وإنشاء غيره.',
      seatsWarning: 'تغيير المجموعة يُخرج المستفيد(ة) من الحلقات المسنَدة في هذا المستوى.',

      // ── الحلقات داخل نموذج التسجيل ──────────────────────────────────────
      // The circles are offered in the placement form because that is where a
      // مستفيدة's placement is decided. They remain a SEPARATE relationship:
      // the form makes two calls in order, and nothing links a group to a
      // circle (§4.4c).
      circlesOptional: 'الحلقات (اختيارية)',
      circlesHint:
        'الحلقة تقسيم للمادة داخل المستوى، ومستقلة تمامًا عن المجموعة: يمكن الجمع للمستفيد(ة) بين مجموعة وحلقات موادّ مختلفة. تُترك فارغة إن كانت المادة تُدرَّس للمستوى كاملاً.',
      circlesPickLevel: 'يُرجى اختيار المستوى أولًا لعرض حلقاته.',
      circlesNone: 'لا توجد حلقات في هذا المستوى — تُدرَّس مواده للمستوى كاملاً.',
      enrolledWithCircles: 'تم التسجيل، وتمّ إسناد المستفيد(ة) إلى {n} حلقة.',
      enrolledCirclesPartly:
        'تم التسجيل، لكن تعذّر إسناد المستفيد(ة) إلى بعض الحلقات. يُرجى إتمام الإسناد من صفحة حلقات المواد.',
      updatedCirclesPartly:
        'حُدِّث التسجيل، لكن تعذّر تعديل بعض الحلقات. يُرجى مراجعتها من صفحة حلقات المواد.',
      // R66 — الفرع صار عمودًا على التسجيل نفسه، فالمستفيدة المسجّلة في المستوى
      // مباشرة لها فرع أيضًا. أما مع المجموعة فالفرع فرعُها (§7).
      branchHint: 'مقر المستفيد(ة) في هذا المستوى. يُعدَّل هنا لأن التسجيل في المستوى مباشرة.',
      branchFromGroup: 'المقر مأخوذ من المجموعة المختارة، فلا يُعدَّل هنا.',

      // ── إنهاء التسجيل ───────────────────────────────────────────────────
      // Audited 2026-08-17: the implementation matches the SRS. What was
      // missing was the distinction between MOVING a placement and ENDING the
      // enrolment, so the copy now names both, and states what is kept — a
      // reader deciding on an irreversible-sounding action deserves to know it
      // is recoverable, and from where.
      end: 'إنهاء التسجيل',
      endTitle: 'إنهاء تسجيل المستفيد(ة) في هذا المستوى',
      endBody:
        'ينتهي هذا التسجيل وحده: هذا المستوى في هذا المقر. حساب المستفيد(ة) يبقى في المنصّة، وتبقى التسجيلات في المستويات الأخرى كما هي.',
      endKeptTitle: 'ما يبقى محفوظًا',
      endKept:
        'حساب المستفيد(ة) لا يُحذف · التسجيلات في المستويات الأخرى تبقى · نقاط الاختبارات وسجل الحفظ لا تُحذف · السجل يُنقل إلى سلة المحذوفات ويمكن للمشرفة العامة استرجاعه · يُسجَّل الإجراء في سجل المراجعة باسم من نفّذه.',
      endRemovedTitle: 'ما ينتهي',
      endRemoved:
        'عضوية هذا المستوى في هذا المقر · مقعد المجموعة الإدارية ومقاعد حلقات موادّ هذا المستوى تُخلى · ظهور المستفيد(ة) في نطاق اختبارات المستوى وجداوله.',
      endNextTitle: 'وبعد الإنهاء',
      endNext:
        'يمكن تسجيل المستفيد(ة) من جديد في أيّ مستوى أو مقر عبر «تسجيل مستفيد(ة)». وهذه هي طريقة النقل إلى مستوى أو مقر آخر، لأنّ المستوى والمقر جزء من هويّة التسجيل نفسه ولا يُعدَّلان.',
      ended: 'أُنهي التسجيل.',
    },
    grades: {
      // The page lists exams and opens one; the lede describes the page, not
      // whichever sheet happens to be open (2026-08-17).
      lede: 'نقاط اختبارات المستفيدين والمستفيدات. النقطة من {scale} والحفظ مسودة حتى النشر.',
      ledeList: 'نقاط اختبارات المستفيدين والمستفيدات. يُفتح الاختبار لإدخال نقاطه؛ لكل اختبار نقطته القصوى.',
      caption: 'الاختبارات ونقاطها',
      // **The exam table's own column headers** (2026-08-17). The table was
      // reading `admin.schedules.title`, `admin.exams.date` and
      // `admin.exams.audience` — none of which exist, so `t()` rendered the keys
      // themselves as headers. `admin.exams` is not a namespace at all
      // (`teacher.exams` is), and `admin.schedules` has `subject` but no `title`.
      // The headers belong to `admin.grades`, which owns this table.
      colDate: 'التاريخ',
      colAudience: 'الفئة المعنية',
      exam: 'الاختبار',
      examSummary: 'بيانات الاختبار',
      // `حلقات المواد` established it and this screen adopts it: the primary
      // action names where scheduling actually lives rather than pretending
      // this page owns it (§20 rule 16 — no invented capability).
      scheduleExam: 'جدولة اختبار',
      scheduleHint: 'تُجدول الاختبارات في صفحة الجدولة، ثم تُدخل نقاطها هنا.',
      backToList: 'كل الاختبارات',
      // R136 — «إنشاء نسخة في بناء الاختبارات» من اختبار مُجدوَل: نسخة مسودة
      // مستقلة، بلا جمهور ولا إجابات ولا نقاط، تُفتح في بناء الاختبارات.
      reuseAsDraft: 'إنشاء نسخة في بناء الاختبارات',
      reuseAsDraftFailed: 'تعذّر إنشاء النسخة.',
      // Owner-reported, 2026-09-15 — تفتح لوحة الإجابات نفسها التي يفتحها بناء
      // الاختبارات، لا شاشة جديدة (مبدأ ر70.1: تنفيذ واحد، مدخلان).
      viewResponses: 'عرض الإجابات',
      // Owner-reported, 2026-09-16 — whether she actually sent answers, a
      // DIFFERENT axis from `status` below (the grade's own draft/published
      // state). Gates «عرض الإجابات»: a row that reads `stateInProgress`
      // (`assessments.stateInProgress`/`stateSubmitted`, the SAME two labels
      // the retired inbox table used) shows no button at all.
      submissionStatus: 'حالة الإجابة',
      filterLevel: 'تصفية بالمستوى',
      allLevels: 'الكل',
      searchPlaceholder: 'البحث بعنوان الاختبار…',
      empty: 'لا توجد اختبارات في النطاق المتاح بعد. تُجدول الاختبارات في صفحة الجدولة.',
      open: 'النقاط',
      student: 'المستفيد(ة)',
      mark: 'النقطة (من {scale})',
      absent: 'غائب(ة)',
      status: 'الحالة',
      // `passed` / `failed` are deliberately GONE from this catalogue (Owner
      // decision, 2026-08-17). `Grade.passed` and BR-12's override remain in
      // the model and still decide retakes and progression; what is removed is
      // labelling a مستفيدة «راسبة» on a grade sheet. A guard asserts the two
      // keys stay absent, because re-adding them is a one-line regression.
      statusDraft: 'مسودة',
      statusPublished: 'منشورة',
      wholeLevel: 'المستوى كامل',
      // R136 (H1) — الفئات الثلاث الأخرى من فئات R125 الخمس، معروضة بلا تسمية
      // الحصة أو المستفيدة بعينها (نفس اختيار خصوصية التقويم).
      audienceSession: 'حصة محددة',
      audienceStudent: 'مستفيد(ة) واحد(ة)',
      recordedLate: 'سُجّل لاحقًا',
      save: 'حفظ كمسودة',
      publish: 'نشر النقاط',
      republish: 'إعادة النشر',
      saved: 'حُفظت النقاط كمسودة.',
      savedWithAbsent: 'حُفظت النقاط كمسودة. سُجّل غياب {n} من المستفيدين والمستفيدات بنقطة صفر.',
      published: 'نُشرت نقاط {n} من المستفيدين والمستفيدات.',
      republished: 'أُعيد نشر نقاط {n} من المستفيدين والمستفيدات.',
      noStudents:
        'لا يوجد مستفيدون ولا مستفيدات في نطاق هذا الاختبار. نطاقه هو التسجيلات في مستواه بمقره — أو مجموعته إن حُدّدت — فإن لم يوجد أيّ تسجيل هناك تبقى الورقة فارغة.',
      noStudentsAction: 'إدارة التسجيلات',
      nothingToPublish: 'لا توجد نقاط لنشرها. يُرجى حفظ النقاط كمسودة أولًا.',
      notInAudience: 'أحد المستفيدين أو إحدى المستفيدات خارج نطاق هذا الاختبار.',
      versionConflict: 'عُدّلت النقاط من جهة أخرى. يُرجى إعادة تحميل الصفحة.',
      outOfScope: 'هذا الاختبار خارج نطاق التدريس المسنَد.',
      // اختبار أُنشئ قبل R58 فلا يحمل مقرّاً ولا مادة. جمهور الاختبار هو
      // «مستفيدات المستوى في مقرّ الاختبار»، وبلا مقرّ لا معنى له — ولذلك يُرفض
      // بدل أن يُحَلّ على الشبكة كلّها فتظهر مستفيدات مقرّات أخرى.
      examIncomplete:
        'هذا الاختبار لا يحمل مقرّاً ولا مادة (أُنشئ قبل تحديث النظام)، ولذلك تعذّر تحديد المستفيدين والمستفيدات في نطاقه. يُرجى تعديل الاختبار من الجدولة وتحديد المقرّ والمادة، ثم إعادة فتح النقاط.',
      // Owner-reported, 2026-09-16 — the per-student «عرض الإجابات» dialog.
      noSubmissionYet: 'لم تُقدَّم إجابة بعد.',
      noAnswerYet: 'لا توجد إجابة عن هذا السؤال.',
      totalOverride: 'أو إدخال نقطة إجمالية مباشرة',
      totalOverrideHint:
        'إن أُدخلت نقطة لكل سؤال أعلاه فسيُستخدم مجموعها عند الحفظ، وتُتجاهل هذه الخانة. لإدخال نقطة إجمالية مباشرة بدل ذلك، تُترك نقاط الأسئلة كلها فارغة.',
    },
    quran: {
    },
    levelSurahs: {
      lede: 'السور المقرّرة على كل مستوى، وإتمام المستفيدين والمستفيدات لها. إتمام المستوى يعني تغطية كل سورة مقرّرة بنسبة 100%.',
      // The table (2026-08-17): every Level and its Surahs on arrival, rather
      // than an accordion whose Surahs appeared only once a Level was opened.
      caption: 'مقرّر الحفظ لكل مستوى',
      colLevel: 'المستوى',
      colSurahs: 'السور المقرّرة',
      searchPlaceholder: 'البحث باسم المستوى أو الفئة…',
      filterCategory: 'تصفية بالفئة',
      allCategories: 'الكل',
      noneYet: 'لا مقرّر بعد',
      syllabus: 'السور المقرّرة',
      configure: 'تعديل المقرّر',
      configureTitle: 'السور المقرّرة على المستوى',
      configureHint: 'تُختار هنا السور التي يشملها مقرّر الحفظ في هذا المستوى.',
      saved: 'حُفظ المقرّر.',
      superAdminOnly: 'تعديل المقرّر من صلاحيات المشرفة العامة.',
      // المراجعة 232 — سورة البقرة كاملة أو أحد جزأيها (رواية ورش).
      baqaraPart: 'سورة البقرة',
      baqaraWhole: 'السورة كاملة',
      baqaraHint: 'يُدرَّس الجزء الأول في سنة والجزء الثاني في السنة التي تليها؛ ويُحسب الإتمام على آيات الجزء وحده.',
    },
    levelSubjects: {
      // R172 §1 — مواد تُدرَّس لكل مستويات الفئة، حاضرها وما يُضاف لاحقًا، بعمل واحد.
      wholeCategoryCaption: 'مواد لكل مستويات الفئة',
      colWholeCategorySubjects: 'المواد المشتركة لكل مستويات الفئة',
      wholeCategoryHint:
        'مادة تُدرَّس هنا تصل إلى كل مستويات الفئة، الموجودة الآن وما يُضاف لاحقًا؛ وتُعرض عند الجدولة ورفع المحتوى مع الفئة كلها دون اختيار مستوى.',
      manageWholeCategoryTitle: 'مواد الفئة كلها',
      wholeCategoryAddHint: 'تُختار هنا المواد التي تُدرَّس لكل مستويات هذه الفئة.',
      lede: 'المواد التي تُدرَّس في هذا المستوى. المادة غير المسندة هنا لا يمكن إنشاء حلقة أو جدول لها.',
      // The dropdown gate is gone: the page lists every Level with its Subjects
      // (2026-08-17). What remains is the TABLE's vocabulary.
      caption: 'مواد كل مستوى',
      colLevel: 'المستوى',
      colSubjects: 'المواد المُدرَّسة',
      searchPlaceholder: 'البحث باسم المستوى أو المادة…',
      filterCategory: 'تصفية بالفئة',
      allCategories: 'الكل',
      noneYet: 'لا مواد بعد',
      manage: 'تعديل المواد',
      manageTitle: 'مواد المستوى',
      saved: 'حُفظت مواد المستوى.',
      superAdminOnly: 'تعديل مواد المستوى من صلاحيات المشرفة العامة.',
      organiseHint: 'تقسيم المادة إلى حلقات يتم في',
      // Names WHICH subject was refused: this is a set-at-a-time control, so
      // «تعذّرت إحدى الإزالات» would leave the reader to find out which by trying.
      removeBlockedNamed:
        'حُفظت المواد، لكن تعذّرت إزالة: {names} — لأن لها حلقات أو جداول في هذا المستوى. يُرجى إزالة الحلقات أولًا.',
      addHint: 'المادة المسندة تُدرَّس لكل المستوى ما لم تُقسَّم إلى حلقات.',
      empty: 'لا تُدرَّس في هذا المستوى أي مادة بعد. يُرجى إسناد مادة قبل إنشاء الحلقات أو الجداول.',
    },
    groups: {
      thisItem: 'هذه المجموعة',
      caption: 'المجموعات الإدارية',
      create: 'إضافة مجموعة',
      editTitle: 'تعديل المجموعة',
      colName: 'الاسم',
      // Same concept and same word as حلقات المواد uses (§4.4c) — a group's
      // members and a circle's members are both مستفيدات.
      colMembers: 'المستفيدون والمستفيدات',
      colLevel: 'المستوى',
      colBranch: 'الفرع',
      // States the consequence: these are re-creations, not edits.
      fixedAfterCreate: 'المستوى والفرع يُحدَّدان عند الإنشاء ولا يُعدَّلان — النقل إعادة إنشاء.',
      roster: 'المستفيدون والمستفيدات',
      rosterTitle: 'المستفيدون والمستفيدات في المجموعة',
      rosterEmpty: 'لا يوجد مستفيدون ولا مستفيدات في هذه المجموعة.',
      rosterCurrent: 'المسجَّلون والمسجَّلات في المجموعة',
      // The picker shows its candidates on opening and the search NARROWS them.
      // It used to return nothing until two characters had been typed, so a
      // reader who did not already know a name had no way in (2026-08-17).
      findStudent: 'إضافة مستفيد(ة) إلى المجموعة',
      // R170 §19 — المستفيدات أولًا، والجميع عند الطلب.
      findStudentHintEveryone: 'تُعرض هنا كل الحسابات النشطة، لا المستفيدون والمستفيدات فقط.',
      showEveryone: 'إظهار الجميع',
      showEveryoneHint: 'بدون تأشير يُعرض المستفيدون والمستفيدات فقط (كل حساب سبق قبوله بصفة مستفيد(ة)).',
      findStudentHint:
        'يُعرض المستفيدون والمستفيدات (كل حساب سبق قبوله بصفة مستفيد(ة))، باستثناء من في المجموعة أصلًا. يمكن كتابة بعض الحروف لتصفية القائمة.',
      noCandidates: 'لا توجد حسابات نشطة يمكن إضافتها.',
      enrol: 'تسجيل',
      unenrol: 'إخراج',
      alreadyInLevel: 'للمستفيد(ة) تسجيل في مجموعة أخرى داخل نفس المستوى. النقل يتم بالإخراج منها أولاً.',
      deleteTitle: 'حذف المجموعة',
      deleteBody: 'لا يمكن حذف مجموعة تضم مستفيدين أو مستفيدات أو يستهدفها جدول حصص.',
      // Each refusal names its own cause — "فشل الحفظ" would hide which.
      // هاتان الرسالتان كانتا خاصّتين بهذه الشاشة وحدها، مقابل `details.reason`.
      // صار الرفض يمرّ عبر `blocked_by` كبقيّة الحذوفات، فتُسمّى التبعيات بأسمائها
      // وعددها في نفس الحوار بدل جملة عامة. أُبقيتا للتوافق مع أي نداء قديم.
      refused_ENROLMENTS_EXIST: 'لا يمكن الحذف: المجموعة تضم مستفيدين ومستفيدات.',
      refused_SCHEDULES_EXIST: 'لا يمكن الحذف: يستهدف هذه المجموعة جدول حصص.',
      // R66 retired `LAST_GROUP_IN_LEVEL`; the server can no longer send it, so
      // the string it would have rendered is gone with it.
    },
    subjectOrg: {
      title: 'حلقات مادة «{subject}»',
      lede: 'داخل مستوى «{level}». تُنشأ الحلقة فقط عند الحاجة إلى تقسيم المستوى؛ وبدونها تُدرَّس المادة للمستوى كاملاً.',
      // The `＋` is the shared Add button's (`variant="add"`), not this string's.
      create: 'إضافة حلقة',
      editTitle: 'تعديل الحلقة',

      caption: 'حلقات المواد',
      colCircle: 'الحلقة',
      colLevel: 'المستوى',
      colSubject: 'المادة',
      colMembers: 'المستفيدون والمستفيدات',
      searchPlaceholder: 'البحث باسم الحلقة أو المستوى أو المادة…',
      filterCategory: 'تصفية بالفئة',
      allCategories: 'الكل',
      filterLevel: 'تصفية بالمستوى',
      allLevels: 'الكل',
      filterSubject: 'تصفية بالمادة',
      allSubjects: 'الكل',
      // R172 §15 — each branch has its list of circles, as it has of groups.
      filterBranch: 'تصفية بالفرع',
      allBranches: 'الكل',
      empty: 'لا توجد حلقات بعد. تُدرَّس كل مادة للمستوى كاملاً حتى تُنشأ لها حلقات.',
      // **«المستفيدات» replaced «تفاصيل المستوى»** (Owner decision, 2026-08-17):
      // the row is a CIRCLE, and its roster is what an administrator comes to
      // this table to manage — the same act «مستفيدات المجموعة» performs for an
      // Administrative Group, on the independent relationship a circle is.
      //
      // Named `membersAction` because `members` is already taken by the
      // «{n} مستفيدة» count inside `SubjectCircles` — a label and an action are
      // different strings and the catalogue must not make one stand for both.
      membersAction: 'المستفيدون والمستفيدات',
      membersTitle: 'المستفيدون والمستفيدات في الحلقة',
      membersCurrent: 'المسجَّلون والمسجَّلات في هذه الحلقة',
      membersEmpty: 'لا يوجد مستفيدون ولا مستفيدات في هذه الحلقة بعد.',
      addMember: 'إضافة مستفيد(ة) إلى الحلقة',
      addMemberHint:
        'تُعرض هنا التسجيلات في مستوى الحلقة التي بلا حلقة في هذه المادة. وإذا كانت للمستفيد(ة) حلقة أخرى في المادة نفسها، فالنقل يكون بالإخراج منها أولًا — والحلقة مستقلة عن المجموعة الإدارية تمامًا.',
      noCandidates: 'لكل المسجَّلين والمسجَّلات في هذا المستوى حلقة في هذه المادة.',
      memberAdded: 'تمّ إسناد المستفيد(ة) إلى الحلقة.',
      memberRemoved: 'تمّ إخراج المستفيد(ة) من الحلقة.',
      // **الفرع هو الذي أُنشئت فيه الحلقة (R172 §15)، والمؤطِّرة ليست عمودًا هنا،
      // وهذا مقصود**: الفرع يحدّد مكان الحلقة لا سلطتها (فالمستوى يمتد على
      // الفروع، والإسناد يُقيَّد بفرع تسجيل المستفيدة)، والتأطير خصيصة جدول الحصص
      // لا خصيصة الحلقة.
      columnsNote:
        'الفرع هو الذي أُنشئت فيه الحلقة، كما تُنشأ المجموعة في فرع؛ والإسناد يُقيَّد بفرع تسجيل المستفيد(ة). والتأطير يُحدَّد في جدول الحصص، لا في الحلقة.',
      backToCircles: 'كل الحلقات',
      circlesPickLevelFirst: 'يُرجى اختيار المستوى أولًا',
      noLevels: 'لا توجد مستويات بعد.',
      noGroups: 'هذا المستوى غير مقسّم إلى مجموعات.',
      groupsElsewhere: 'تُدار المجموعات في',
      noSubjects: 'لا تُدرَّس في هذا المستوى أي مادة، فلا توجد مادة تُقسَّم إلى حلقات. يُرجى إسناد مادة إلى المستوى أولًا.',
      assignSubjects: 'مواد المستوى',
      // A different claim from "everyone is placed": the question does not apply.
      notSplit: 'هذه المادة تُدرَّس للمستوى كاملاً — لا يوجد تقسيم، ولا مستفيدون ولا مستفيدات بلا حلقة.',
      unassignedTitle: 'مستفيدون ومستفيدات بلا حلقة',
      unassignedLede: 'مسجَّلون ومسجَّلات في المستوى بلا حلقة في هذه المادة — أي بلا حصص فيها.',
      allPlaced: 'تمّ توزيع كل المستفيدين والمستفيدات على الحلقات.',
      placeIn: 'إسناد إلى حلقة…',
      groupsTitle: 'الحلقات',
      members: { one: 'مستفيد(ة) واحد(ة)', two: 'اثنان من المستفيدين والمستفيدات', few: '{n} مستفيدين ومستفيدات', many: '{n} من المستفيدين والمستفيدات' },
      deleteTitle: 'حذف الحلقة',
      deleteBody: 'سيعود المستفيدون والمستفيدات في الحلقة إلى قائمة «بلا حلقة».',
      deleted: 'حُذفت الحلقة. أُعيد {n} من المستفيدين والمستفيدات إلى قائمة «بلا حلقة».',
      refusedSchedules: 'لا يمكن الحذف: يستهدف هذه الحلقة جدول حصص.',
      alreadySplit: 'للمستفيد(ة) حلقة أخرى في المادة نفسها. الإسناد يتم بالإخراج منها أولاً.',
      notEnrolled: 'لا يوجد تسجيل للمستفيد(ة) في هذا المستوى — التسجيل يسبق الإسناد.',
      notInLevel: 'هذه المادة غير مسندة إلى هذا المستوى.',
    },
    schedules: {
      // §8 — الجدول كان يعرض التوقيت بلا تاريخ، فلا يجيب عن «متى؟».
      date: 'التاريخ',
      venue: 'المكان',
      staffCount: 'المؤطِّرات',
      lede: 'جداول الحصص المتكرّرة: المادة، نمط التدريس وهدفه، الفرع والقاعة، الأوقات والتكرار.',
      caption: 'جداول الحصص',
      subject: 'المادة',
      mode: 'نمط التدريس',
      branch: 'الفرع',
      room: 'القاعة',
      time: 'التوقيت',
      recurrence: 'التكرار',
      staff: 'الأطر',
      noRoom: 'بدون',
      // §2 — تحل محل قائمة الأطر القابلة للتعديل عندما تُنشئ المؤطّرة حصتها
      // الخاصة: الخادم يشترط أن تكون هي المؤطّرة المسجَّلة، فلا معنى لعرض
      // اختيار سيُرفض دائمًا.
      staffLockedToSelf: 'تُسنَد هذه الحصة إلى الحساب الحالي بصفة المؤطّرة المسؤولة.',
      mode_entire_level: 'المستوى كامل',
      mode_administrative_group: 'مجموعة إدارية',
      // Owner-reported, 2026-09-16 — SRS Revision 155, the admin UI.
      mode_multi_dimension: 'أبعاد متعددة',
      mode_teaching_group: 'حلقة مادة',
      create: 'إضافة جدول',
      editTitle: 'تعديل الجدول',
      // المراجعة 254 — «الهدف» صار ثلاثة أعمدة.
      colLevel: 'المستوى',
      colCircle: 'الحلقة',
      colGroup: 'المجموعة',
      year: 'السنة الدراسية',
      start: 'من (سا:د)',
      end: 'إلى (سا:د)',
      weekdays: 'أيام الأسبوع',
      teacher: 'المؤطّرة المسؤولة',
      // BR-23 و§20 قاعدة 22: السعة تُعلِم ولا تمنع — تُعرض ولا يُرفض بها حجز.
      roomCapacityHint: 'سعة القاعة {n} — للعلم فقط، ولا يُرفض بها أي حجز.',
      assistants: 'المؤطّرات المساعدات',
      // §4.4c: وصول المساعدة إلى المستفيدات مطابق لوصول المؤطّرة؛ الفرق في
      // الموقع لا في الصلاحية.
      assistantsHint: 'اختياري. للمساعدة الوصول نفسه إلى المستفيدين والمستفيدات، ويبقى الفرق في الموقع.',
      // **R90 — the planning appraisal's words.** One string per warning kind,
      // never composed from fragments: a sentence assembled at runtime is one
      // that ends up half translated. They describe the PROFILE and refuse
      // nothing — «لم تُسجَّل» is deliberately not «غير متاحة», because somebody
      // who has declared nothing is not somebody who is busy.
      warnSubject: 'المادة غير مذكورة في ملفها',
      warnCategory: 'الفئة غير مذكورة في ملفها',
      warnUnavailable: 'غير متاحة في هذا الوقت',
      warnAvailabilityModeUnknown: 'طريقة التأطير غير محددة لهذه الفترة',
      warnNoAvailability: 'لم تُسجَّل أوقاتها بعد',
      warnConflict: 'لديها حصة متعارضة',
      warnIndeterminate: 'تعذّر تقدير التفرغ لهذا التكرار',
      warnNoProfile: 'لم تُسجَّل بيانات تخطيط',
      warnUnknown: 'ملاحظة على ملفها',
      // The marker on an option, so a concern is visible BEFORE the choice.
      warnMark: 'ملاحظة',
      warnMarkNoProfile: 'بلا ملف',
      // **R91 — staffing has periods now.** The words say *from* and *until*
      // rather than naming a database column, and a blank date is explained
      // rather than left to guess: «من بداية الحصة» is the commonest answer.
      staffing: 'المؤطّرات وفتراتهن',
      staffingHint:
        'كل سطر إسناد بمدّته. لتعويض مؤقّت: تُحدَّد نهاية إسناد المؤطّرة الأولى، وتُضاف المؤطّرة البديلة بمدّة التعويض، ثم سطر جديد لعودة الأولى.',
      noStaffing: 'لم تُسنَد أي مؤطّرة بعد.',
      addStaffing: 'إضافة إسناد',
      staffMember: 'المؤطّرة',
      staffPosition: 'الصفة',
      positionTeacher: 'مؤطّرة مسؤولة',
      positionAssistant: 'مؤطّرة مساعدة',
      effectiveFrom: 'من تاريخ',
      effectiveUntil: 'إلى تاريخ',
      effectiveFromHint: 'يُترك فارغًا ليبدأ الإسناد مع بداية الحصة.',
      effectiveUntilHint: 'يُترك فارغًا ليستمر إلى نهاية الحصة.',
      // §6 — واحدة مسؤولة في التاريخ الواحد؛ والمساعدات بلا عدد.
      overlappingMain: 'لا يمكن أن تكون مؤطّرتان مسؤولتين في تواريخ متداخلة. يُرجى تعديل المدد.',
      overlappingAssignment: 'لهذه المؤطّرة إسنادان متداخلان في هذه الحصة. يُرجى تعديل المدد.',
      // «شخص واحد بموقع واحد». الرسالة القديمة كانت «هذا العنصر موجود مسبقاً»
      // وهي جملة عن الاختبار، والاختبار سليم: مؤطِّرة واحدة أُسندت مرتين.
      noLevelTeachesSubject:
        'لا يوجد مستوى تُدرَّس فيه هذه المادة، فلا أحد تصل إليه الحصة. يُرجى إضافة المادة إلى مستوى من «المستويات»، أو اختيار مستوى أو مجموعة أو حلقة.',
      // R155's rule, in the administrator's words (2026-09-22): the Level, then what to do.
      subjectNotInLevel:
        'المستوى «{level}» لا تُدرَّس فيه مادة «{subject}». يُرجى إزالته من المستويات المختارة، أو إضافة المادة إلى مواده من «المستويات» أولًا.',
      examStaffDuplicate:
        'لا يمكن إسناد المؤطِّرة نفسها مرتين للاختبار نفسه: تُختار مسؤولةً أو مساعدةً، لا الاثنين معاً.',
      staffPeriodOutside: 'مدّة الإسناد خارج فترة الحصة كلّها.',
      periodReversed: 'تاريخ النهاية سابق لتاريخ البداية.',
      fixedAfterCreate:
        'المادة ونمط التدريس وهدفه والفرع والسنة تُحدَّد عند الإنشاء ولا تُعدَّل — تغييرها يعيد توجيه حصص مُولّدة سابقاً.',
      clash: 'القاعة أو إحدى المؤطّرات مرتبطة بحصة أخرى في الوقت نفسه. يُرجى اختيار توقيت أو قاعة أخرى.',
      // المراجعة 179 §11 — التعارض بالاسم: ما الذي حُجز، لأي حصة، ومتى.
      clashRoom: 'القاعة «{room}» محجوزة يوم {date} ({from}–{to}) لـ«{title}».',
      clashPerson: '{name} مرتبطة بـ«{title}» يوم {date} ({from}–{to}).',
      clashMore: 'وتعارضات أخرى: {count}.',
      clashRemedy: 'يُرجى اختيار توقيت أو قاعة أخرى.',
      writeTitle: 'أثر الحفظ على الحصص',
      writeSummary: 'حصص مُنشأة: {created} — حصص محدَّثة: {resynced}.',
      protectedLede: 'حصص لم تُمَس لأنها تحمل عملاً فعلياً:',
      // القائمة الفارغة هنا نتيجة عادية ومطمئنة: لم يُستثنَ شيء لأن لا شيء احتاج استثناء.
      protectedNone: 'لم تُستثنَ أي حصة — لم تكن أي منها تحمل عملاً فعلياً.',
      recurrence_weekly: 'أسبوعي',
      recurrence_multiple_weekdays: 'عدة أيام في الأسبوع',
      recurrence_biweekly_alternating: 'كل أسبوعين',
      recurrence_none: 'مرة واحدة',
      day_monday: 'الاثنين',
      day_tuesday: 'الثلاثاء',
      day_wednesday: 'الأربعاء',
      day_thursday: 'الخميس',
      day_friday: 'الجمعة',
      day_saturday: 'السبت',
      day_sunday: 'الأحد',
      viewConflicts: 'عرض التعارضات',
      viewSessions: 'الحصص',
      viewRoster: 'عرض المستفيدين والمستفيدات',
      remove: 'حذف الجدول',
      conflictsTitle: 'التعارضات',
      // Says what was compared, because "no conflicts" from a rule comparison
      // and from a real session comparison are not the same assurance.
      conflictsEmpty: 'لا توجد تعارضات في الحصص المُولّدة.',
      conflictsLede: 'محسوبة على الحصص المُولّدة فعلياً، لا على قواعد التكرار.',
      conflictKind_room: 'القاعة',
      conflictKind_teacher: 'المؤطّرة المسؤولة',
      conflictKind_assistant: 'المؤطّرة المساعدة',
      rosterTitle: 'المستفيدون والمستفيدات',
      // The property that matters: it is recomputed, not stored.
      rosterLede: 'محسوبة الآن من نمط التدريس وهدفه — ليست لائحة محفوظة.',
      rosterEmpty: 'لا يوجد مستفيدون ولا مستفيدات في هذا الجدول حالياً.',
      deleteTitle: 'حذف جدول الحصص',
      deleteBody: 'ستُحذف الحصص المستقبلية غير المحمية. الحصص التي تحمل عملاً فعلياً تبقى.',
      deleted: 'حُذف الجدول. حصص محذوفة: {removed} — حصص محفوظة: {retained}.',
    },
    dashboard: {
      title: 'لوحة التحكم',
    },
    branches: {
      create: 'إضافة مقر',
      editTitle: 'تعديل المقر',
      tableCaption: 'قائمة مقرات الجمعية',
      searchPlaceholder: 'البحث بالاسم أو العنوان أو الهاتف…',
      colName: 'اسم المقر',
      colAddress: 'العنوان',
      colStart: 'تاريخ بدء العمل',
      phone: 'الهاتف',
      // NEW I — رقم ثانٍ لا رقم بديل: كثير من المقرات تنشر خطاً ثابتاً ومحمولاً.
      phoneSecondary: 'هاتف ثانٍ',
      phoneSecondaryHint: 'اختياري. رقم إضافي يُنشر مع الأول — مثلاً خط ثابت ومحمول.',
      email: 'البريد الإلكتروني',
      openingHours: 'أوقات العمل',
      mapsUrl: 'رابط الخريطة',
      mapOpen: 'فتح الخريطة',
      addressHint: '5 أحرف على الأقل. يظهر هذا العنوان للزوار في الصفحة الرئيسية.',
      // §7: free text, displayed verbatim and NEVER parsed — the hint says so,
      // because the next reader will otherwise expect a weekday grid.
      openingHoursHint: 'نص حر بعدة أسطر، يُعرض كما هو ولا يُحلَّل. يُعدَّل في رمضان أو في الأسابيع الاستثنائية.',
      mapsUrlHint: 'رابط كامل يبدأ بـ https://',
      urlHttps: 'يجب أن يبدأ الرابط بـ https://',
      addressShort: 'العنوان قصير جداً (5 أحرف على الأقل).',
      startHint: 'قبل هذا التاريخ لا تظهر أنشطة المقر في الجدول.',
      deleteTitle: 'حذف المقر',
      deleteBody: 'سيتم حذف «{name}». يمكن استرجاعه خلال سبعة أيام.',
      // TD-5: deletion is prohibited while rooms or groups reference the branch.
      // **Superseded by the shared `BlockedNotice`** (NEW A): it guessed
      // «قاعات أو حلقات» while the real blockers were a group and a schedule,
      // and named no counts. The dependencies now come from `blocked_by`.
      thisBranch: 'هذا المقر',
      thisRoom: 'هذه القاعة',
      // القاعات خلف كل فرع لا كقائمة مستقلة: القاعة لا معنى لها خارج فرعها.
      rooms: 'القاعات',
      roomsTitle: 'قاعات {branch}',
      roomsEmpty: 'لا توجد قاعات في هذا الفرع بعد. الجدول الذي يحدد قاعة يحتاج إلى واحدة على الأقل.',
      roomAdd: 'إضافة قاعة',
      roomRename: 'تعديل اسم القاعة',
      // القرار 169 §3 — السعة للعلم فقط: تظهر عند الجدولة ولا يُرفض بها أي حجز.
      roomCapacity: 'سعة القاعة (عدد الأشخاص)',
      roomCapacityFieldHint: 'اختياري، وللعلم فقط: تظهر بجانب القاعة عند الجدولة ولا يُرفض بها أي حجز.',
      roomCapacityInvalid: 'يُرجى كتابة عدد صحيح موجب، أو ترك الحقل فارغًا.',
      roomCapacityShort: 'السعة {n}',
      roomBlocked: 'لا يمكن حذف هذه القاعة لأن جداول أو حصص ما زالت تحجزها.',
      roomDeleteTitle: 'حذف القاعة',
      roomDeleteBody: 'سيتم حذف قاعة «{name}». لا يمكن الحذف ما دامت جداول أو حصص تحجزها.',
    },
    // R132 — مراجعة طلبات تحويل الحساب إلى حساب مستقل (المديرة العامة فقط).
    selfManagedClaims: {
      title: 'طلبات الحساب المستقل',
      lede: 'طلبات حساب دخول خاص بعد بلوغ 18، من المستفيدين والمستفيدات. يُرجى التحقّق من هوية صاحب(ة) الطلب بالطريقة المعتادة قبل الموافقة.',
      beneficiary: 'المستفيد(ة)',
      code: 'رقم التسجيل',
      email: 'بريد Google المطلوب',
      requestedAt: 'تاريخ الطلب',
      approve: 'الموافقة والربط',
      approveTitle: 'الموافقة على الطلب',
      approveBody: 'سيُربط بريد Google المذكور بحساب «{name}» نفسه، ويبقى السجل التعليمي كما هو. لا تتم الموافقة إلا بعد التأكد من الهوية.',
      reject: 'رفض الطلب',
      rejectTitle: 'رفض الطلب',
      rejectReason: 'سبب الرفض',
      approved: 'تمت الموافقة وربط الحساب.',
      rejected: 'رُفض الطلب وسُجّل السبب.',
      failed: 'تعذّر تنفيذ القرار. يُرجى تحديث الصفحة وإعادة المحاولة.',
    },
    // §5.6 / §14.2 — طلبات الانضمام. The queue is deliberately unscoped by
    // branch (Revision 29), so the lede says who it covers rather than implying
    // a scope the data does not carry.
    // القرار 169 §11 — ما يتعطّل بصمت، يُقال لمن تستطيع أن تفعل شيئًا بشأنه.
    operations: {
      quiet: 'لا شيء يحتاج إلى تدخّل الآن.',
      attention: 'يوجد ما يحتاج إلى متابعة. يُرجى إبلاغ المسؤول التقني بالأرقام أدناه.',
      checkedAt: '(آخر فحص: {at})',
      refresh: 'تحديث',
      jobsTitle: 'المهام الخلفية',
      jobsFailed: 'مهام فشلت نهائيًا',
      jobsFailedHint: 'مهمة استنفدت محاولاتها ولن تُعاد وحدها — مثل تسجيل حصة لم يصل إلى المكتبة. تحتاج إلى تدخّل تقني.',
      jobsLate: 'مهام متأخرة أكثر من عشر دقائق',
      jobsLateHint: 'مهمة كان يجب أن تبدأ ولم تبدأ. إن استمر العدد فالعامل الخلفي متوقف على الأغلب.',
      queuesHint: 'أين يقع ذلك (أسماء تقنية تفيد المسؤول التقني):',
      queueCounts: 'فشلت {failed} · متأخرة {late}',
      storageTitle: 'ملفات في انتظار الإزالة من التخزين',
      storagePending: 'عمليات إزالة لم تكتمل',
      storagePendingHint: 'طبيعي أن يكون العدد أكبر من صفر لوقت قصير بعد حذف ملف أو استبداله.',
      storageFailed: 'عمليات إزالة فشلت أو تأخرت',
      storageFailedHint: 'الملف محذوف من المنصة لكنه ما زال في التخزين. لا يراه أحد، لكنه يشغل مساحة ويجب أن يُزال.',
      storageUnknown: 'عمليات نقل نتيجتها غير معروفة',
      storageUnknownHint: 'انقطع الاتصال بالتخزين أثناء نقل ملف فلم يُعرف هل اكتمل. لا يُحذف شيء حتى يتأكد المسؤول التقني.',
      hostTitle: 'النسخ الاحتياطي وشهادة الأمان',
      hostNotVisible:
        'لا تظهر هذه الشاشة حالة النسخ الاحتياطي ولا تاريخ انتهاء شهادة الأمان (HTTPS): كلاهما يُراقَب على الخادم نفسه ولا يصل إليه التطبيق. الأصفار أعلاه لا تقول شيئًا عنهما.',
    },
    // المراجعة 278 — «الإحصائيات»: مجاميع فقط، لا يظهر فيها اسم أحد.
    statistics: {
      lede: 'كيف تُستعمَل المنصة: الزيارات والصفحات والعناصر والأماكن والأجهزة، بالمجاميع فقط ودون اسم أيّ شخص.',
      period: 'الفترة',
      from: 'من',
      to: 'إلى',
      audience: 'الزوار',
      retry: 'إعادة المحاولة',
      preset: {
        '7': 'آخر 7 أيام',
        '30': 'آخر 30 يومًا',
        '90': 'آخر 90 يومًا',
        '365': 'آخر 12 شهرًا',
        custom: 'فترة مخصّصة',
      },
      audienceOption: {
        all: 'الكل',
        anonymous: 'زوار دون تسجيل الدخول',
        signed_in: 'المسجَّلون دخولهم',
        super_admin: 'المشرفات العامات',
        admin: 'المسؤولات',
        teacher: 'المؤطِّرات',
        parent: 'أولياء الأمور',
        student: 'المستفيدون والمستفيدات',
      },
      none: 'لا شيء في هذه الفترة.',
      overview: 'نظرة عامة',
      visits: 'الزيارات',
      visitsHint: 'زيارة واحدة = نافذة متصفح واحدة، من فتحها إلى إغلاقها.',
      pageViews: 'الصفحات المفتوحة',
      pagesPerVisit: 'صفحات في الزيارة الواحدة',
      avgTime: 'متوسط الوقت على الصفحة',
      seconds: '{n} ث',
      bounce: 'زيارات من صفحة واحدة',
      bounceHint: 'نسبة الزيارات التي لم تتجاوز صفحتها الأولى.',
      signedInVisits: 'زيارات بعد تسجيل الدخول',
      daily: 'الزيارات يومًا بيوم',
      dailyHint: 'كل عمود يوم واحد؛ الجزء الداكن منه زيارات بعد تسجيل الدخول.',
      dailyChart: 'رسم الزيارات اليومية',
      showTable: 'عرض الأرقام',
      hours: 'أوقات الاستعمال',
      hoursHint: 'الصفحات المفتوحة حسب اليوم والساعة بتوقيت المغرب؛ كلما كان المربع أدكن كان الاستعمال أكثر.',
      hoursChart: 'رسم الاستعمال حسب اليوم والساعة',
      busiest: 'أكثر الأوقات استعمالًا:',
      pages: 'الصفحات',
      pagesHint: 'كم مرة فُتحت كل صفحة، وكم بقيت ظاهرة على الشاشة، وإلى أيّ حدّ نُزل فيها.',
      components: 'العناصر: ما يُضغط عليه وما لا يُضغط عليه',
      componentsHint: '«ظهر» عدد الزيارات التي رأت العنصر، و«ضُغط عليه» عدد الزيارات التي ضغطت عليه. عنصر يظهر كثيرًا ولا يُضغط عليه قد لا يحتاج إليه أحد.',
      allPages: 'كل الصفحات',
      neverClicked: 'ما لم يُضغط عليه قطّ',
      rowComponent: '{kind} داخل صف من جدول',
      searches: 'عمليات البحث',
      content: 'المحتوى: التسجيلات والملفات',
      contentHint: 'كم مرة شُغّل كل تسجيل، وفُتح كل ملف، ونُزّل.',
      removedContent: '(محتوى محذوف)',
      places: 'من أين',
      placesHint: 'البلد والمدينة مستخرَجان من عنوان الاتصال لحظة الزيارة، ولا يُحفظ العنوان نفسه.',
      countries: 'البلدان',
      cities: 'المدن',
      unknownPlace: 'غير معروف',
      devices: 'الأجهزة',
      deviceType: 'نوع الجهاز',
      system: 'نظام التشغيل',
      browserLabel: 'المتصفح',
      sources: 'مصادر الزيارات',
      sourcesHint: '«مباشرة»: رابط مكتوب أو محفوظ، أو تطبيق لا يذكر مصدره (كثيرًا ما يكون واتساب).',
      sourceKind: 'نوع المصدر',
      sourceHosts: 'المواقع المُحيلة',
      landing: 'صفحة الدخول إلى الموقع',
      people: 'المستخدمون، بالمجاميع',
      peopleHint: 'الحسابات وتسجيلات الدخول من سجلات المنصة نفسها.',
      byRole: 'الزيارات حسب الدور',
      accounts: 'الحسابات وتسجيل الدخول',
      byBranch: 'حسب المقر',
      byCategory: 'حسب الفئة',
      byLevel: 'حسب المستوى',
      actions: 'ما أُنجز في المنصة',
      actionsHint: 'كل عملية حفظ أو تعديل أو حذف مسجَّلة في سجل المنصة، وعدد الأشخاص الذين قاموا بها.',
      monthly: 'مجاميع الأشهر الأقدم',
      monthlyHint: 'تُحفظ التفاصيل سنتين، ثم تبقى المجاميع الشهرية وحدها.',
      // المراجعة 278 — استبعاد زيارات القارئ نفسه من الإحصائيات.
      mine: {
        title: 'زياراتي',
        counted: 'زيارات هذا الحساب وهذا الجهاز تُحتسب في الإحصائيات.',
        deviceCounted: 'زيارات هذا الحساب مستبعدة، لكن هذا الجهاز ما زال يُحتسب حين يُتصفَّح دون تسجيل الدخول.',
        excluded: 'زيارات هذا الحساب وهذا الجهاز مستبعدة من الإحصائيات.',
        hint: 'يُضغط الزر مرة واحدة على كل جهاز يُتصفَّح منه الموقع (الهاتف والحاسوب)، ليشمل الاستبعاد التصفّح قبل تسجيل الدخول أيضًا. ما احتُسب قبل ذلك يبقى في المجاميع.',
        exclude: 'استبعاد زياراتي من الإحصائيات',
        include: 'إعادة احتساب زياراتي',
      },
      col: {
        day: 'اليوم',
        visits: 'الزيارات',
        pageViews: 'الصفحات المفتوحة',
        signedIn: 'بعد تسجيل الدخول',
        signIns: 'تسجيلات الدخول',
        page: 'الصفحة',
        avgTime: 'متوسط الوقت',
        scroll: 'متوسط النزول',
        component: 'العنصر',
        shown: 'ظهر',
        clickedVisits: 'ضُغط عليه',
        clicks: 'عدد الضغطات',
        rate: 'نسبة الضغط',
        term: 'ما بُحث عنه',
        count: 'العدد',
        title: 'العنوان',
        plays: 'تشغيل',
        opens: 'فتح',
        downloads: 'تنزيل',
        city: 'المدينة',
        country: 'البلد',
        role: 'الدور',
        accounts: 'الحسابات',
        signed7: 'دخلت في آخر 7 أيام',
        signed30: 'دخلت في آخر 30 يومًا',
        signedPeriod: 'دخلت في الفترة',
        notIn12: 'لم تدخل منذ سنة',
        area: 'المجال',
        action: 'العملية',
        people: 'الأشخاص',
        month: 'الشهر',
        dimension: 'ما يُعدّ',
        key: 'القيمة',
      },
      page: {
        landing: 'الصفحة الرئيسية',
        calendar: 'الجدول الزمني',
        resources: 'المحتوى التعليمي',
        login: 'تسجيل الدخول',
        register: 'التسجيل',
        privacy: 'سياسة الخصوصية',
        terms: 'شروط الاستعمال',
        profile: 'الحساب',
        classroom: 'الحصة عن بُعد',
        studentHome: 'لوحة المستفيد(ة)',
        teacherHome: 'لوحة المؤطِّرة',
        adminHome: 'لوحة التحكم',
      },
      kind: {
        link: 'رابط',
        button: 'زر',
        tab: 'تبويب',
        menu: 'عنصر قائمة',
        switch: 'مفتاح',
        select: 'قائمة اختيار',
        disclosure: 'قسم قابل للفتح',
        input: 'خانة كتابة',
        search: 'خانة بحث',
        checkbox: 'خانة اختيار',
        radio: 'اختيار من متعدد',
      },
      area: {
        attendance: 'الحضور',
        quran: 'الحفظ',
        content: 'المحتوى',
        session: 'الحصص',
        schedule: 'الجدولة',
        enrollment: 'التسجيلات',
        assessment: 'الاختبارات عن بُعد',
        grade: 'النقط',
        exam: 'الاختبارات',
        user: 'الحسابات',
        event: 'الأنشطة',
        approval: 'طلبات الانضمام',
        consent: 'الموافقات',
        recording: 'التسجيلات الصوتية',
        circle: 'الحلقات',
        group: 'المجموعات',
        other: 'أخرى',
      },
      device: {
        mobile: 'هاتف',
        tablet: 'لوحي',
        desktop: 'حاسوب',
      },
      os: {
        other: 'غير ذلك',
      },
      browser: {
        other: 'غير ذلك',
      },
      source: {
        direct: 'مباشرة',
        search: 'محركات البحث',
        social: 'الشبكات الاجتماعية',
        messaging: 'تطبيقات المراسلة',
        qr: 'رمز QR',
        internal: 'من داخل الموقع',
        other: 'مواقع أخرى',
      },
      dimension: {
        visits: 'الزيارات',
        country: 'البلد',
        city: 'المدينة',
        device: 'الجهاز',
        os: 'نظام التشغيل',
        browser: 'المتصفح',
        source: 'المصدر',
        role: 'الدور',
        page: 'الصفحة',
        click: 'الضغط على عنصر',
        shown: 'ظهور عنصر',
        search: 'البحث',
        play: 'التشغيل',
        open: 'الفتح',
        download: 'التنزيل',
      },
    },
    approvals: {
      tableCaption: 'طلبات الانضمام في انتظار القرار',
      colApplicants: 'المعنيّون بالطلب',
      colType: 'نوع الطلب',
      colBundle: 'ما سيتغيّر عند الموافقة',
      // Revision 39 — what the applicant ASKED FOR, not where they are placed.
      colBranch: 'المقر المطلوب',
      // R49 — the stage the applicant asked for. The key was used by the table
      // and the filter and was never in the catalog, so `t()` fell back to
      // returning the PATH and both rendered `admin.approvals.colRequested`.
      colRequested: 'الصفة المطلوبة',
      colFraming: 'تفضيل التأطير',
      branchNone: 'غير مذكور',
      filterBranch: 'المقر',
      filterAllBranches: 'الكل',
      colSubmitted: 'تاريخ الإرسال',
      filterType: 'نوع الطلب',
      filterAll: 'الكل',
      typeRegistration: 'تسجيل جديد',
      typeChild: 'طلب تسجيل ابن/ابنة',
      // R68 / §4.3 — a minor now has her own حساب. The links keep working until
      // an administrator decides, which is what "غير معطِّلة" has to convey.
      typeIdentityReview: 'مراجعة: أصبح للمستفيد(ة) حساب خاص',
      childTitle: 'البتّ في طلب تسجيل الأبناء',
      childBody: 'يُبتّ في كل ابن/ابنة على حدة؛ يمكن قبول واحد ورفض آخر في الطلب نفسه.',
      childOutcome: 'القرار',
      childUndecided: 'دون قرار الآن',
      childReason: 'سبب الرفض',
      childReasonHint: 'يُبلَّغ ولي الأمر بهذا السبب، ولذلك فهو من لائحة محدَّدة.',
      childReason_duplicate_application: 'طلب مكرَّر',
      childReason_insufficient_information: 'معطيات غير كافية',
      childReason_not_eligible: 'لا تنطبق الشروط',
      childReason_other: 'سبب آخر',
      childDecided: 'تمّ البتّ في {n} من الطلبات.',
      childPartial: 'تمّ البتّ في {n} فقط؛ لم تُلغَ القرارات التي تمّت.',
      typeLink: 'ربط ابن',
      role: {
        applicant: 'مقدّم الطلب',
        child: 'الابن/الابنة',
        parent: 'ولي الأمر',
      },
      // Stated in records, not adjectives: an administrator approving a bundle
      // is approving people, and needs to know how many.
      bundleChildren: '{n} ابن/ابنة',
      bundleLinks: '{n} رابط أسري',
      bundleJoin: ' و',
      bundleSolo: 'مقدّم الطلب وحده',
      approve: 'موافقة',
      reject: 'رفض',
      approveTitle: 'الموافقة على الطلب',
      approveBody: 'سيتم تفعيل الحسابات التالية دفعة واحدة: {names}.',
      rejectTitle: 'رفض الطلب',
      rejectBody: 'سيتم رفض طلب: {names}.',
      // §5.6: a rejection requires a reason; the server refuses without one and
      // TD-8 writes it to the audit log.
      reasonLabel: 'سبب الرفض',
      reasonHint: 'يُسجَّل السبب في سجل المراجعة (500 حرف كحد أقصى).',
      // R170 §11 — إبلاغ المتقدّمة بالسبب اختياريٌّ وقرارٌ يُتَّخذ كل مرة.
      shareReason: 'إبلاغ صاحب(ة) الطلب بهذا السبب',
      shareReasonHint: 'بدون تأشير يُبلَّغ صاحب(ة) الطلب بالرفض فقط. عند التأشير يظهر هذا النص حرفيًّا في «حسابي».',
      approved: 'تمت الموافقة — تم تفعيل {n} سجل.',
      rejected: 'تم الرفض — تم تحديث {n} سجل.',
      alreadyDecided: 'تم البتّ في هذا الطلب من قِبل مشرف آخر. حُدِّثت القائمة.',
      roleForbidden: 'إسناد أدوار الإدارة للمديرة العامة وحدها. يمكن الموافقة دون إسناد دور.',
      noCurrentPeriod:
        'لا يوجد فصل دراسي مسجَّل يغطي تاريخ اليوم، فلا يمكن إتمام الموافقة. على المشرفة العامة تسجيل الفصل الدراسي الحالي أولاً (الفصول الدراسية).',
      staffTitle: 'الموافقة على طلب {names}',
      staffBody: 'طلب صاحب الحساب صفة «{role}». الصفة تُمنح الآن، لا تُمنح بالطلب.',
      grantRole: 'الدور الممنوح',
      grantRoleHint: 'مقترح من الطلب، وقابل للتعديل — القرار قرارك.',
      grantScopeHint: 'نطاق الصلاحية، وهو غير الفرع الذي طلبه صاحب الحساب.',
      chooseGrantScope: 'اختيار نطاق الصلاحية…',
      approveWithRole: 'الموافقة مع إسناد الدور',
      approveWithoutRole: 'الموافقة دون دور',
      // §4.1 (المراجعة 43): الموافقة هي الإسناد نفسه، لا خطوة تالية له.
      placeTitle: 'الموافقة وإسناد المستوى',
      placeBody:
        'الموافقة تُدخل المستفيد(ة) إلى المدرسة فعليًا: يتمّ الإسناد إلى مستوى ومجموعة في المعاملة نفسها. حساب مقبول بلا إسناد يعني شخصًا قُبل ثم فُقد.',
      placeGroup: 'المجموعة',
      // R66.5 — a Level with no subdivision is placed by naming the branch.
      placeBranch: 'المقر',
      placeBranchHint: 'هذا المستوى غير مقسَّم إلى مجموعات، فيُسجَّل الطفل مباشرةً في المقر المختار.',
      // المراجعة 233 — الملتحق الجديد يبدأ من مستوى التحاق.
      notEntryLevel: 'هذا المستوى لا يستقبل الملتحقين الجدد عادةً؛ يُبلَغ بعد إتمام المستوى الذي قبله. يمكن التسجيل فيه إن قررت الإدارة ذلك.',
      placeNoGroups: 'لا توجد مجموعة حية في هذا المستوى، فلا يمكن الإسناد إليه.',
      anyCategory: 'الكل',
      categoryRequested: 'الفئة المطلوبة: {category}. المستوى الأول منها مقترح، ويمكن تغييره.',
      categoryNotStated: 'لم تُسجَّل فئة في هذا الطلب، فلا يوجد اقتراح.',
      decisionFailed: 'تعذّر تنفيذ القرار. يرجى المحاولة من جديد.',
      viewDetails: 'عرض التفاصيل',
      detailsTitle: 'تفاصيل طلب التسجيل',
      parentDetails: 'بيانات صاحب(ة) الحساب / وليّ الأمر',
      email: 'البريد الإلكتروني',
      dataConsent: 'الموافقة على معالجة البيانات',
      mediaConsent: 'الموافقة على نشر الصوت أو الصورة',
      consentVersion: 'نسخة نص الموافقة',
      consentAt: 'وقت تسجيل الموافقة',
      consentGranted: 'موافقة',
      consentRefused: 'غير موافقة',
      notProvided: 'غير مذكور',
      reviewUnavailable: 'تم البتّ في هذا الطلب أو لم يعد متاحاً للمراجعة.',
      // القرار 168 §1 — استمارة واحدة قد تطلب عدّة صفات، ويُبتّ في كل صفة على حدة.
      roleKind: {
        student: 'مستفيد(ة)',
        guardian: 'وليّ أمر (تسجيل الأبناء)',
        teaching: 'هيئة التدريس والمساعدة في التدريس',
        administration: 'هيئة الإدارة والمساعدة في الإدارة',
      },
      roleStatus: {
        pending: 'في انتظار القرار',
        approved: 'مقبول',
        declined: 'مرفوض',
      },
      reviewRoles: 'البتّ في الصفات المطلوبة',
      reviewTitle: 'طلبات {names}',
      reviewBody:
        'لكل صفة قرار مستقل: قبول صفة لا يعني قبول غيرها، ورفض صفة لا يُسقط ما قُبل. يُفعَّل الحساب عند أول قبول، ولا يُرفض إلا إذا رُفضت الصفات كلها.',
      reviewAdministrationOnly: 'تبتّ في هذا الطلب مديرة النظام وحدها.',
      reviewGuardianHint: 'بعد قبولها يظهر كل ابن/ابنة في طلب مستقل يُبتّ فيه على حدة.',
      firstTimeYes: 'التصريح: أول التحاق بالجمعية.',
      firstTimeNo: 'التصريح: سبق الالتحاق بالجمعية.',
      circleWishes: 'حلقات الحفظ المرتَّبة في الطلب، من الأنسب إلى الأقل مناسبة:',
      circleWishesHint: 'رغبة يُستأنس بها، وليست حجزًا لمقعد: الإسناد قرارك.',
      roleApproveTitle: 'قبول: {role}',
      roleApproveBody: 'سيتم قبول {names} بصفة «{role}».',
      roleDeclineTitle: 'رفض: {role}',
      roleDeclineBody: 'سيُرفض طلب {names} لصفة «{role}» وحدها، وتبقى الطلبات الأخرى على حالها.',
      roleApproved: 'تم قبول «{role}».',
      roleDeclined: 'تم رفض «{role}».',
      accountNowActive: 'الحساب مفعَّل الآن.',
      accountNowRejected: 'رُفضت كل الصفات المطلوبة، فرُفض الحساب.',
      grantRoleYours: 'الطلب لا يحدّد الدور ولا نطاقه — تحديدهما قرارك.',
      superAdminUnscoped: 'صلاحية المشرفة العامة تشمل كل المقرات دائمًا.',
    },
    // §5.6 / Revision 42 — Platform Settings, first iteration.
    /**
     * **صيغ نص الموافقة القانوني** (R119) — the versioned legal wording.
     *
     * **No engineering reference anywhere in this block** (rule M): no setting
     * key, no `§`, no revision number, and **no hash or database identifier** —
     * the Owner's instruction is that an administrator manages wordings and
     * their own labels, never a digest or a UUID.
     */
    consentText: {
      title: 'نص الموافقة القانوني',
      lede: 'النصّ الذي تتمّ الموافقة عليه عند تسجيل كلّ مستفيد(ة). يُحفظ بنصّه الكامل مع كلّ موافقة، فلا يمكن تعديل صيغة سبق العمل بها — كلّ تعديل يعني صيغة جديدة.',
      inForce: 'الصيغة المعمول بها',
      draft: 'مسوّدة',
      superseded: 'صيغة سابقة',
      // Rule AH — the page-level condition. This is the state in which no
      // registration can be accepted at all, so it says that, not «لا توجد».
      noneActive:
        'لا توجد صيغة معمول بها، ولذلك لا يمكن استقبال أي طلب تسجيل. يُرجى إنشاء صيغة وكتابة نصّها ثم اعتمادها.',
      add: 'صيغة جديدة',
      addTitle: 'صيغة جديدة لنص الموافقة',
      editTitle: 'تعديل المسوّدة',
      labelField: 'معرّف الصيغة',
      labelHint: 'اسم يُختار للتمييز بين الصيغ، مثال: صيغة 2026-09. يظهر مع كلّ موافقة مسجَّلة.',
      bodyField: 'نصّ الموافقة بالعربية',
      bodyHint:
        'يُعرض على المستفيد(ة) كما هو، حرفاً بحرف. تُحفظ الفقرات والأسطر كما تُكتب لأنها جزء من النصّ المعتمد.',
      saved: 'تم حفظ المسوّدة. لن تُعرض على أحد قبل اعتمادها.',
      activate: 'اعتماد هذه الصيغة',
      activateTitle: 'اعتماد صيغة نص الموافقة',
      activateBody:
        'ستصبح «{label}» هي الصيغة التي تُعرض عند كلّ تسجيل جديد وتُحفظ مع كلّ موافقة. الصيغة المعمول بها حالياً تصير صيغة سابقة، ويبقى نصّها محفوظاً كما هو.',
      activateConfirm: 'اعتماد',
      activated: 'تم اعتماد الصيغة. تُعرض من الآن عند كلّ تسجيل جديد.',
      activatedOn: 'معمول بها منذ {date}',
      neverActivated: 'لم تُعتمد بعد',
      usedCount: 'مسجَّلة مع {count} موافقة',
      // Rule AF — the rule as a fact, not a disabled button somebody hunts for
      // the permission to enable.
      immutable:
        'لا تُعدَّل هذه الصيغة لأنها عُرضت على أشخاص ووُوفق عليها. أي تغيير في النصّ يكون بإنشاء صيغة جديدة واعتمادها.',
      historyTitle: 'الصيغ السابقة',
      historyHint: 'محفوظة بنصّها الكامل للاطّلاع فقط. لا تُحذف ولا تُعدَّل.',
      errLabelTaken: 'هذا المعرّف مستعمل في صيغة أخرى. يُرجى اختيار معرّف آخر.',
      errImmutable: 'هذه الصيغة سبق العمل بها فلا تُعدَّل. يُرجى إنشاء صيغة جديدة بالنصّ المعدَّل.',
    },
    // R138 §12/§13 — the versioned Privacy Policy and Terms of Use. Generic
    // wording shared by both kinds, with `{doc}` naming which one — the same
    // structure `consentText` above uses, minus the parts specific to
    // registration consent (no usage count: nothing else references a
    // LegalDocument row by foreign key).
    legalDocuments: {
      privacyPolicyTitle: 'سياسة الخصوصية',
      termsOfUseTitle: 'شروط الاستعمال',
      lede: 'النصّ المعروض للزوار في {doc}. كل تعديل يعني صيغة جديدة — لا تُعدَّل صيغة سبق اعتمادها.',
      inForce: 'الصيغة المعمول بها',
      draft: 'مسوّدة',
      superseded: 'صيغة سابقة',
      noneActive:
        'لا توجد صيغة معمول بها لـ{doc}، ولذلك لا تعرض صفحته العامة أي نص. يُرجى إنشاء صيغة وكتابة نصّها ثم اعتمادها.',
      add: 'صيغة جديدة',
      addTitle: 'صيغة جديدة لـ{doc}',
      editTitle: 'تعديل المسوّدة',
      labelField: 'معرّف الصيغة',
      labelHint: 'اسم يُختار للتمييز بين صيغ {doc}، مثال: v1.0-2026-09.',
      bodyField: 'النص بالعربية',
      bodyHint: 'يُعرض على كل زائر كما هو، حرفاً بحرف. تُحفظ الفقرات والأسطر كما تُكتب.',
      saved: 'تم حفظ المسوّدة. لن تُعرض للزوار قبل اعتمادها.',
      activate: 'اعتماد هذه الصيغة',
      activateTitle: 'اعتماد صيغة',
      activateBody:
        'ستصبح «{label}» هي صيغة {doc} المعروضة لكل زائر. الصيغة المعمول بها حالياً تصير صيغة سابقة، ويبقى نصّها محفوظاً كما هو.',
      activateConfirm: 'اعتماد',
      activated: 'تم اعتماد الصيغة. تُعرض من الآن لكل زائر.',
      activatedOn: 'معمول بها منذ {date}',
      neverActivated: 'لم تُعتمد بعد',
      immutable: 'لا تُعدَّل هذه الصيغة لأنها عُرضت للزوار. أي تغيير في النصّ يكون بإنشاء صيغة جديدة واعتمادها.',
      historyTitle: 'الصيغ السابقة',
      historyHint: 'محفوظة بنصّها الكامل للاطّلاع فقط. لا تُحذف ولا تُعدَّل.',
      errLabelTaken: 'هذا المعرّف مستعمل في صيغة أخرى من {doc}. يُرجى اختيار معرّف آخر.',
      errImmutable: 'هذه الصيغة سبق العمل بها فلا تُعدَّل. يُرجى إنشاء صيغة جديدة بالنصّ المعدَّل.',
    },
    settings: {
      /**
       * **R119 retired `consentVersionLabel`/`consentVersionHint`.** They
       * labelled a free-text box holding a version *string* whose relationship
       * to the Arabic wording was nothing but discipline. The wording is now a
       * stored version, managed under `admin.consentText.*` below.
       */
      notConfigured: 'غير مضبوط — التسجيل متوقف',
      current: 'القيمة الحالية: {value}',
      saved: 'تم حفظ الإعداد وتسجيله في سجل المراجعة.',
      notConfiguredAny: 'لا توجد إعدادات قابلة للتحرير حالياً.',
      // R81 — سُلّم النقاط وحدّ النجاح أُلغيا: النقطة القصوى صارت خاصية الاختبار
      // نفسه، ولا حدّ نجاح في هذه المرحلة. المفتاحان حُذفا من السجل ومن قاعدة
      // البيانات معًا حتى لا يبقى إعداد يوحي بميزة لم تعد موجودة.
      errEmpty: 'لا يمكن ترك القيمة فارغة.',
      errRejected: 'لم يقبل الخادم هذه القيمة. يرجى مراجعتها.',
    },
    hijri: {
      title: 'التقويم الهجري',
      yearLabel: 'السنة الهجرية',
      yearHint: 'من 1300 إلى 1600.',
      tableCaption: 'أشهر السنة الهجرية وتواريخ بدايتها الميلادية',
      colMonth: 'الشهر',
      colStart: 'تاريخ البداية الميلادي',
      colStatus: 'الحالة',
      record: 'تسجيل',
      recorded: 'تم تسجيل بداية الشهر.',
      publish: 'نشر أشهر السنة',
      published: 'تم نشر الأشهر',
      // «تعبئة» لا «استيراد رسمي»: أمّ القرى تقويم محسوب، والمغرب يعلن بالرؤية.
      // النتيجة تذكر العددين لأنّ «لم يُضف شيء» و«أُضيف اثنا عشر» يبدوان سواءً
      // على جدول يُعاد تحميله في الحالتين.
      import: 'تعبئة من تقويم أمّ القرى',
      imported: 'أُضيف {imported} شهراً، وتُرك {skipped} كما هو (لا يُعدَّل شهر مسجَّل).',
      importFailed: 'تعذّرت التعبئة من تقويم أمّ القرى.',
      publishFailed: 'تعذّر النشر — قد لا توجد أشهر في وضع المسودة.',
      conflict: 'عدّل مشرف آخر هذا الشهر أثناء عملك. تم تحديث البيانات — يرجى المراجعة وإعادة التسجيل.',
      notRecorded: 'لم يُسجَّل',
      statusDraft: 'مسودة',
      statusPublished: 'منشور',
      draftWarning: 'توجد أشهر في وضع المسودة لا تظهر في المنصة حتى تُنشر.',
      tailBadge: 'آخر شهر مسجَّل',
      // The boundary that explains a half-labelled month on the public calendar.
      tailWarning:
        'الشهر الأخير المسجَّل يظهر 29 يوماً فقط حتى يُسجَّل الشهر الذي يليه — فمعرفة بداية الشهر لا تحدد نهايته.',
    },
  },
  states: {
    // §14.4 — a path the sitemap does not define. Never a blank page.
    notFoundTitle: 'الصفحة غير موجودة',
    notFoundBody: 'لا يوجد شيء على هذا العنوان. ربما تغيّر الرابط أو كُتب خطأً.',
    // Distinct from "not found": the section EXISTS in the sitemap, it is not
    // built yet — and saying which is more useful than saying neither.
    pendingScreenTitle: 'هذا القسم قيد الإعداد',
    pendingScreenBody: 'لم تُبنَ واجهة هذا القسم بعد. ستكون متاحة في مرحلة لاحقة.',
    // §14.4 — every page implements all of these. Forgetting empty states is
    // named there as the most common failure mode.
    /**
     * نصوص الأخطاء الموحّدة (§2، قرار المالكة 2026-08-26).
     *
     * لكل حالة جملة تقول **ما الذي حدث** وجملة تقول **ما العمل**، لأنّ
     * «حدث خطأ» تترك القارئة بلا خطوة تالية. ولا تظهر هنا أيّ تفاصيل تقنية:
     * لا مسار، ولا استثناء، ولا اسم جدول — الخادم لا يرسلها أصلًا (TD-3.8)
     * وهذه الواجهة لا تخترعها.
     */
    err: {
      /**
       * TD-5 — a deletion refused because something still USES the record.
       *
       * The association's own words for what `blocked_by` names as table keys;
       * a reader must never meet «groups» or «course_schedules» on screen.
       * Deliberately bare nouns: the list renders «مجموعات إدارية (1)», which
       * sidesteps Arabic dual/plural agreement entirely and stays truthful for
       * any count.
       */
      // الحذف على عنصر اختفى بالفعل ليس فشلاً: المطلوب حاصل. كانت الشاشات تقول
      // «تعذّر الحذف»، وهو عكس ما جرى، فتبدو الزرّ معطّلاً وهو يعمل.
      alreadyDeleted: 'هذا العنصر محذوف أصلاً. حُدِّثت القائمة.',
      blockedBy: {
        rooms: 'قاعات',
        groups: 'مجموعات إدارية',
        courseSchedules: 'جداول حصص',
        sessions: 'حصص',
        levels: 'مستويات',
        subjects: 'مواد',
        teachingGroups: 'حلقات مواد',
        exams: 'اختبارات',
        grades: 'نقاط مسجّلة',
        content: 'محتوى تعليمي',
        events: 'أنشطة',
        enrollments: 'تسجيلات مستفيدين ومستفيدات',
        pendingRequests: 'طلبات قيد المراجعة',
        periods: 'فصول دراسية',
      },
      /** `{item}` is the record's own word — «هذا المقر», «هذه القاعة». */
      blockedLead: 'لا يمكن حذف {item} لأنه مستخدم حالياً.',
      /** **Says plainly that refreshing is not the answer.** The server's
       *  generic STATE_CONFLICT sentence advises exactly that, and following it
       *  changes nothing — which is what made the action look broken. */
      blockedHint: 'يُرجى إزالة الارتباطات التالية أولاً ثم إعادة المحاولة. تحديث الصفحة لن يغيّر هذه الحالة.',
      blockedClose: 'إغلاق',
      unauthenticatedTitle: 'انتهت الجلسة',
      unauthenticatedBody: 'لم تعد الجلسة صالحة. يُرجى تسجيل الدخول من جديد للمتابعة.',
      forbiddenTitle: 'ليست لديك صلاحية',
      forbiddenBody: 'هذا القسم ليس ضمن صلاحيات هذا الحساب. يمكن طلب الوصول إليه من المشرفة عند الحاجة.',
      notFoundTitle: 'الصفحة غير موجودة',
      notFoundBody: 'لا يوجد شيء على هذا العنوان. ربما تغيّر الرابط أو كُتب خطأً.',
      conflictTitle: 'تغيّرت البيانات',
      conflictBody: 'عدّلت مستخدمة أخرى هذا العنصر أثناء عملك. يُرجى تحديث الصفحة ثم إعادة المحاولة.',
      rateLimitedTitle: 'محاولات كثيرة',
      rateLimitedBody: 'تم بلوغ الحدّ المسموح به مؤقتًا. يُرجى الانتظار قليلًا ثم إعادة المحاولة.',
      unavailableTitle: 'المحتوى غير متاح',
      unavailableBody: 'لم يعد هذا العنصر متاحًا. قد يكون حُذف أو تغيّرت صلاحيات الاطّلاع عليه.',
      offlineTitle: 'تعذّر الاتصال',
      offlineBody: 'لم يصل الطلب إلى الخادم. يُرجى التحقّق من الاتصال بالإنترنت ثم إعادة المحاولة.',
      serverTitle: 'خطأ في الخادم',
      serverBody: 'حدث خلل من جهتنا، لا من جهتك. يُرجى المحاولة بعد قليل، وإن تكرّر الخطأ فيُرجى إبلاغ المشرفة بالرمز أدناه.',
      unknownTitle: 'حدث خطأ غير متوقع',
      unknownBody: 'لم نتمكّن من إتمام العملية. يُرجى إعادة المحاولة، وإن تكرّر الخطأ فيُرجى إبلاغ المشرفة بالرمز أدناه.',
      code: 'الرمز',
      serverRef: 'معرّف الطلب',
      localRef: 'مرجع البلاغ',
      localRefHint: 'لم يصل الطلب إلى الخادم، فهذا مرجع محلّي للبلاغ لا معرّف طلب.',
      retry: 'إعادة المحاولة',
      back: 'رجوع',
      home: 'الصفحة الرئيسية',
      signIn: 'تسجيل الدخول',
    },
    loading: 'جارٍ التحميل…',
    empty: 'لا توجد عناصر بعد.',
    error: 'حدث خطأ أثناء تحميل البيانات.',
    noResults: 'لا توجد نتائج مطابقة للتصفية.',
    clearFilters: 'إزالة التصفية',
    noPermission: 'ليست لديك صلاحية لعرض هذه الصفحة.',
    offlineRetry: 'تعذّر الاتصال. إعادة المحاولة؟',
    requestId: 'رقم الطلب',
    notBuiltTitle: 'هذه الصفحة قيد الإنجاز',
    notBuiltBody: 'نعمل حالياً على إعداد هذا القسم، وسيكون متاحاً قريباً بإذن الله.',
  },
  // ── مفردات النطاق الدراسي (§4.4b, §4.4c, R43) ──────────────────────────
  //
  // مكان واحد لأسماء الحقول ولما تقوله القوائم حين تفرغ. الفرق بين «اختاري
  // المستوى أولًا» و«لا مواد مسندة إلى هذا المستوى» فرق حقيقي: الأولى تعليمة،
  // والثانية حقيقة عن المنهاج تُصلَح من شاشة أخرى.
  scope: {
    category: 'الفئة',
    level: 'المستوى',
    // R172 §1 — يُعرض في خانة المستوى: «الفئة — كل مستويات الفئة».
    wholeCategory: 'كل مستويات الفئة',
    // المراجعة 238 — المسار داخل الفئة («صغار» / «كبار»): يضيّق قائمة المستويات، ولا يختار منها شيئًا.
    trackLabel: 'المسار',
    track: { younger: 'صغار', older: 'كبار' },
    subject: 'المادة',
    branch: 'الفرع',
    academicYear: 'السنة الدراسية',
    group: 'الحلقة',
    // القرار 198 §3 — السورة تُضيِّق المستويات والمواد وتضيق بها.
    surah: 'السورة',
    choose: 'اختيار…',
    all: {
      categoryId: 'الكل',
      levelId: 'الكل',
      subjectId: 'الكل',
      branchId: 'الكل',
      academicYearId: 'الكل',
      groupId: 'الكل',
      surahId: 'الكل',
    },
    // القرار 198 §3 — كل قائمة تضيق بما اختير في غيرها، فالفراغ يعني «لا شيء يطابق».
    empty: {
      categoryId: 'لا فئة تطابق الاختيارات',
      levelId: 'لا مستوى يطابق الاختيارات',
      subjectId: 'لا مادة تطابق الاختيارات',
      // R172 §11 — «كل مستويات الفئة» مختارة ولا مادة مسندة إلى الفئة كلها.
      wholeCategorySubject: 'لا مادة مسندة إلى الفئة كلها بعد',
      branchId: 'لا توجد فروع',
      academicYearId: 'لا توجد سنوات دراسية',
      groupId: 'لا حلقة تطابق الاختيارات',
      surahId: 'لا سورة تطابق الاختيارات',
    },
    // تُعرض حين يكون المستوى بلا مواد، وتدلّ على الشاشة التي تُسند المواد.
    assignSubjectsHint:
      'لا تُدرَّس في هذا المستوى أي مادة بعد. لإسناد المواد إليه يُرجى فتح «المستويات»، ثم اختيار «مواد المستوى» من إجراءات المستوى.',
    // R172 §1 — «كل مستويات الفئة» مختارة ولا مادة مسندة إلى الفئة كلها بعد.
    assignWholeCategorySubjectsHint:
      'لا مادة مسندة إلى هذه الفئة كلها بعد. يُرجى فتح «مواد المستوى» ثم جدول «مواد لكل مستويات الفئة» وإسناد المادة (مثل الفقه أو السيرة النبوية) إلى الفئة، وستُعرض هنا.',
  },
  // القرار 167 §4 — تثبيت المنصة كتطبيق من المتصفح.
  install: {
    button: 'تثبيت التطبيق',
    title: 'تثبيت بذور الأمل على جهازك',
    note: 'التطبيق هو المنصة نفسها: يفتح من أيقونة على شاشتك دون شريط المتصفح، ويحتاج إلى الإنترنت كالموقع تمامًا.',
    // المراجعة 244 — مثبَّت على الجهاز ومفتوح في المتصفح: المتصفح لا يعرض التثبيت.
    installed: 'التطبيق مثبَّت على هذا الجهاز: يُفتح من أيقونة «بذور الأمل» على الشاشة الرئيسية أو في قائمة التطبيقات.',
    ios: {
      lede: 'على iPhone وiPad يتم التثبيت من متصفح Safari:',
      step1: 'الضغط على زر «مشاركة» في شريط Safari (مربّع يخرج منه سهم إلى الأعلى).',
      step2: 'تمرير القائمة إلى الأسفل واختيار «إضافة إلى الشاشة الرئيسية».',
      step3: 'الضغط على «إضافة». ستظهر أيقونة بذور الأمل على شاشتك.',
    },
    manual: {
      lede: 'يتم التثبيت من قائمة المتصفح:',
      step1: 'فتح قائمة المتصفح (النقاط الثلاث ⋮ في أعلى الشاشة أو أسفلها).',
      step2: 'اختيار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».',
      step3: 'تأكيد التثبيت. ستظهر أيقونة بذور الأمل على شاشتك.',
    },
  },
  content: {
    edit: {
      title: 'تعديل عنصر المحتوى',
      // القاعدة AX: النموذج يقول ما الذي سيُحفَظ. الملف ليس من بينه.
      fileUnchanged: 'يُعدَّل وصف العنصر فقط؛ الملف نفسه لا يُرفَع من جديد.',
      // القرار 167 §5.
      wholeCategory: 'لكل مستويات الفئة',
      wholeCategoryHint:
        'يصير العنصر متاحًا لجميع مستويات فئة المستوى المختار — الحالية والتي تُضاف لاحقًا — ويظهر في قسم «كل مستويات الفئة» من المحتوى التعليمي. لا يتغيّر مستوى الظهور ولا الملف.',
      // القرار 169 §10 — قد ينتمي التسجيل (أو أي ملف) إلى عدة مستويات.
      additionalLevels: 'مستويات أخرى ينتمي إليها',
      additionalLevelsEmpty: 'بدون',
      additionalLevelsHint:
        'المستوى أعلاه هو مستوى الملف الأصلي. تُضاف هنا المستويات الأخرى التي يخصّها — تسجيل حصة جمعت مستويين مثلًا — فيراه المستفيدون والمستفيدات فيها أيضًا إن كان خاصًّا. يجب أن تُدرَّس المادة في كل مستوى مختار.',
      // القرار 170 §3 — تحذير بجانب الاختيار، لا قفل: لا يُفرض شيء، والقرار قرارها.
      consentWarning:
        'تنبيه: في هذا التسجيل مستفيد(ة) واحد(ة) على الأقل بلا موافقة وليّ الأمر على نشر الصوت/الصورة. مستوى الظهور يبقى كما يُختار هنا، ويُستحسن جعله «خاصًّا».',
      objectMissing:
        'تعذّر العثور على الملف المخزَّن لهذا العنصر، فلم يُغيَّر مستوى الظهور. بقيّة البيانات لم تُمسّ.',
      storageMoveFailed:
        'تعذّر نقل الملف إلى مكانه الجديد، فلم يُحفَظ تغيير مستوى الظهور. الملف الأصلي سليم.',
      concurrent: 'عُدِّل هذا العنصر من مكان آخر أثناء الحفظ. يُرجى إعادة تحميل الصفحة ثم المحاولة مجدداً.',
      unknownLevel: 'المستوى المختار غير موجود.',
      unknownSubject: 'المادة المختارة غير موجودة.',
    },
    // The /content-unavailable page (§3.1) — a stale public link to content
    // whose visibility changed.
    unavailableTitle: 'تغيّرت صلاحية الوصول إلى هذا المحتوى',
    unavailableBody:
      'تغيّرت صلاحية الوصول إلى هذا المحتوى — يرجى تسجيل الدخول أو التواصل مع إدارة الفرع.',

    // The educational library (§5.2, §4.9).

    title: 'المحتوى التعليمي',
    // القرار 167 §5 — ما أُعِدّ لكل مستويات الفئة، لا لمستوى واحد.
    wholeCategory: {
      title: 'كل مستويات الفئة',
      lede: 'تسجيلات ومواد موجَّهة إلى جميع مستويات {category}.',
      badge: 'لكل مستويات الفئة',
    },
    globalScope: 'كل الفروع',
    openItem: 'عرض المحتوى',
    download: 'تنزيل الملف',
    // Presentation classes, not file extensions (§14.6): the label tells a reader
    // what will happen when they open the item.
    kind: {
      pdf: 'ملف PDF',
      video: 'فيديو',
      audio: 'تسجيل صوتي',
      image: 'صورة',
      document: 'مستند',
    },
    // Binary units as Arabic words, so a size does not force a direction
    // override inside RTL text.
    sizeUnits: ['بايت', 'كيلوبايت', 'ميغابايت', 'غيغابايت'],
    countItems: { one: 'مادة', two: 'مادتان', many: 'مواد' },
    countYears: { one: 'سنة دراسية', two: 'سنتان دراسيتان', many: 'سنوات دراسية' },
    // شاشة إدارة المحتوى (§5.5, §5.6) — الرفع والحذف.
    caption: 'المحتوى التعليمي المرفوع',
    allLevels: 'كل المستويات',
    allSubjects: 'كل المواد',
    chooseLevelFirst: 'يُرجى اختيار المستوى أولًا',
    levelTeachesNothing: 'لا مواد مسندة إلى هذا المستوى',
    uploaded: 'تم رفع الملف.',
    deleted: 'تم حذف المادة. يمكن استرجاعها من سلة المحذوفات خلال سبعة أيام.',
    deleteFailed: 'تعذّر الحذف. يرجى إعادة المحاولة.',
    deleteTitle: 'حذف المادة',
    deleteBody:
      'سيتم حذف «{title}» وحفظ نسخة منها في سلة المحذوفات مدة سبعة أيام قبل الحذف النهائي.',
    col: {
      title: 'العنوان',
      kind: 'النوع',
      visibility: 'الظهور',
      branch: 'الفرع',
      level: 'المستوى',
      subject: 'المادة',
      year: 'السنة الدراسية',
      published: 'تاريخ النشر',
    },
      // القرار 170 §3 — شارة التحذير بجانب مستوى الظهور.
      consentBadge: 'بلا موافقة نشر',
    visibility: {
      public: 'عام',
      private: 'خاص',
      hidden: 'مخفي',
    },
    // المراجعة 259 — أجزاء العنوان التي لا تُحفظ إلا فيه.
    titleParts: {
      format: 'الصيغة',
      formatNone: 'بدون',
      page: 'رقم الصفحة',
      session: 'رقم الحصة',
      part: 'رقم الجزء',
      hint: 'تُكوِّن هذه الحقول العنوان ولا تُحفظ إلا فيه؛ وتغييرها يعيد كتابة العنوان.',
    },
    // القرار 265 — الحصة التي يُرفق بها العنصر، من نموذجه نفسه.
    session: {
      label: 'الحصة',
      none: 'بدون',
      hint: 'يُرفق العنصر بالحصة عند الحفظ، ويُختم عنوانه بتاريخها.',
      empty: 'لا حصص توافق الاختيارات أعلاه.',
      chooseScope: 'اختيار المستوى والسنة الدراسية أولًا.',
    },
    upload: {
      action: 'رفع ملف',
      // R177 §7 — سورة واحدة اختيارية، تُعرض فقط لمادة تُدرَّس بالسور.
      surah: 'السورة',
      // R178 §4 — العنوان يُنشأ من الاختيارات ويبقى قابلًا للتعديل.
      titleSuggested: 'يُنشأ تلقائيًا من اختياراتك، ويمكن تعديله.',
      surahHint: 'اختياري: إن كان المحتوى عن سورة واحدة، تُجمَّع به في «المحتوى التعليمي».',
      // المراجعة 259 — جزء سورة البقرة (كما في «مقرر الحفظ»).
      surahPart: 'جزء سورة البقرة',
      surahPartWhole: 'السورة كاملة',
      noSurah: 'بدون',
      file: 'الملف',
      // القرار 198 §1 — عدة ملفات في رفع واحد، لكل منها عنوانه ووصفه.
      files: 'الملفات',
      // القرار 263 — حقل اختيار الملفات بالعربية.
      chooseFile: 'اختيار ملف',
      chooseFiles: 'اختيار الملفات',
      noFileChosen: 'لم يُختر أي ملف',
      filesChosen: 'الملفات المختارة: {count}',
      removeFile: 'إزالة الملف',
      // القرار 198 §2 — لا خيار «بدون فرع»: عدم اختيار أي فرع يعني كل الفروع.
      noBranch: 'الكل',
      // القرار 217 — «كل الفروع» صريحة: عنصر واحد تحت «كل الفروع».
      allBranches: 'كل الفروع',
      title: 'العنوان',
      description: 'الوصف',
      retry: 'إعادة المحاولة',
      // TD-9: السقوف والأنواع المقبولة، مذكورة قبل الاختيار لا بعد الرفض (القرار 206: 500 ميغابايت لكل ملف).
      limits:
        'كل ملف حتى 500 ميغابايت. الأنواع المقبولة: PDF وصور وصوت (MP3 وM4A وOGG وWAV) ومستندات Office. الفيديو غير مقبول.',
      // §4.9: المسجّل داخل التطبيق مؤجَّل — التسجيل يتم بتطبيق الهاتف ثم يُرفع.
      recordingGuidance:
        'للتسجيل الصوتي: يُسجَّل الدرس بتطبيق التسجيل في الهاتف ثم يُرفع الملف هنا. يُفضَّل التسجيل الأحادي بجودة منخفضة، وتقسيم الحصص الطويلة إلى ملفات أقصر.',
      // R99.12: «التسجيلات» صارت تُحدَّد بالمصدر لا بنوع الملف، فلا بدّ أن
      // تستطيع المؤطِّرة أن تقول إنّ ما ترفعه تسجيلٌ لحصة — وإلّا صار تسجيل
      // الهاتف مادةً مرفقة بعد هذه المراجعة.
      isRecording: 'هذا تسجيل حصة',
      isRecordingHint:
        'يظهر ضمن «التسجيلات» في صفحة الحصة بدل «المواد المرفقة». الفيديو يبقى غير مقبول هنا.',
      // الاستبدال يغيّر الملف وحده (R53)، فالنطاق والظهور يبقيان للسجل نفسه.
      // يُعرضان معطَّلين لا مخفيّين: «هذا ثابت» هو بالضبط ما يعجز الحقل المخفيّ
      // عن قوله.
      keepsScope: 'الاستبدال يغيّر الملف فقط؛ النطاق والظهور يبقيان كما هما.',
      // القاعدة هنا R43: المادة والمستوى معًا، ولا يقبل الخادم اقترانًا غير مسند.
      // الرسالة تدلّ على الشاشة التي تُصلح الحال بدل الاكتفاء بالرفض.
      //
      // **كانت تُحيل إلى شاشة «الفئات والمواد»، وهي إحالة خاطئة مرّتين:** تلك
      // الشاشة قُسمت إلى «الفئات» و«المواد» في R55، وقد صارتا اليوم تحت «الإدارة»
      // وللمشرف العام وحده — فكانت الرسالة ترسل المؤطِّرة إلى باب مغلق. والأهمّ
      // أنّ إسناد المادة إلى مستوى يتمّ أصلًا في «مواد المستوى»، لا في قائمة
      // المواد المرجعية.
      levelTeachesNothing:
        'لا توجد مواد مسندة إلى هذا المستوى. تُسنَد المواد من شاشة «مواد المستوى» داخل المستويات، ثم يُستأنف الرفع.',
      teacherNeedsBranch: 'يُرجى اختيار الفرع الذي يخصّه هذا المحتوى.',
      stage: {
        // القرار 199 §1 — لكل ملف شريطه منذ بدء الرفع.
        queued: 'في الانتظار',
        preparing: 'جارٍ التحضير…',
        finalising: 'جارٍ التحقّق من الملف…',
        done: 'تم الرفع',
      },
      // كل رسالة تقابل قاعدة يطبّقها الخادم — «فشل الرفع» وحدها تُخفي ما يلزم فعله.
      globalForbidden: 'لا يمكن للمؤطّرات نشر محتوى بدون فرع. يُرجى اختيار فرع.',
      branchForbidden: 'هذا الفرع خارج نطاق الحصص التي يؤطّرها هذا الحساب.',
      subjectNotAtLevel: 'هذه المادة غير مسندة إلى هذا المستوى.',
      tooLarge: 'حجم الملف يتجاوز الحدّ المسموح به.',
      quotaExhausted: 'تم تجاوز عدد الملفات المسموح برفعها في الساعة. يرجى المحاولة لاحقًا.',
      typeRejected: 'نوع الملف غير مقبول، أو أنّ محتواه لا يطابق امتداده.',
      incomplete: 'لم يكتمل رفع الملف. يرجى إعادة المحاولة.',
      networkFailed: 'تعذّر الرفع بعد عدة محاولات بسبب انقطاع الاتصال. يُرجى إعادة المحاولة.',
      // القرار 199 §1 — تُعاد المحاولة تلقائيًا عند انقطاع الاتصال.
      // المراجعة 261 — لا يُعرف عند الإعادة أهو الاتصال أم الخادم.
      retrying: 'تعذّر الإرسال — تُعاد المحاولة تلقائيًا…',
      serverFailed: 'تعذّر حفظ الملف على الخادم الآن، والاتصال سليم. يُرجى إبلاغ المسؤول التقني ثم إعادة المحاولة.',
      overall: 'تم رفع {done} من {total}',
      failed: 'تعذّر رفع الملف. يرجى إعادة المحاولة.',
    },
    filtersLabel: 'تصفية المحتوى',
    searchLabel: 'البحث',
    searchPlaceholder: 'البحث في العناوين…',
    yearLabel: 'السنة الدراسية',
    allYears: 'الكل',
    branchLabel: 'الفرع',
    allBranches: 'الكل',
    typeLabel: 'النوع',
    allTypes: 'الكل',
    // 2026-09-25 (the Owner) — the whole library on one page, filtered on
    // every axis; «الكل» is the one word for «no filter» platform-wide.
    categoryLabel: 'الفئة',
    levelFilterLabel: 'المستوى',
    subjectLabel: 'المادة',
    all: 'الكل',
    noSubject: 'بدون مادة',
    subjectGroupLabel: 'المادة: {subject}',
    // R177 §7 — عنوان مجموعة السورة داخل المادة.
    surahGroupLabel: 'سورة {surah}',
    // القرار 196 — قراءة المكتبة حسب السورة: لمن تريد دراسة سورة لا تتبّع مستوى.
    views: {
      label: 'طريقة العرض',
      // القرار 203 — نظرة شاملة من آدم عليه السلام إلى اليوم (للحسابات المسجّلة؛ «مسيرة البشرية» قبل القرار 204).
      // القرار 217 — الألسنة الثلاثة تبدأ بـ«حسب».
      // المراجعة 256 — بلا «حسب»: الخط الزمني للسياق، ثم التفسير، ثم ما يُقسَّم بالمستوى، ثم العام.
      history: 'الخط الزمني',
      bySurah: 'تفسير',
      byLevel: 'محتوى المستويات',
      byCategory: 'محتوى عام',
    },
    // المراجعة 256 — «محتوى عام» بحسب المادة: المواد المشتركة في كل المستويات والدورات الموسمية.
    generalIndexLabel: 'المواد',
    generalNoSubject: 'عام',
    generalEmpty: 'لا يوجد محتوى عام بعد.',
    generalListen: 'التسجيلات',
    generalRest: 'الملفات',
    // المراجعة 258 — ترتيب تسجيلات مادة في «محتوى عام» (للإدارة).
    generalOrder: 'ترتيب التسجيلات',
    generalOrderTitle: 'ترتيب تسجيلات {subject}',
    generalOrderHint: 'يُنقَل التسجيل بالسحب أو بالسهمين ↑ و↓، ويُحفظ كل نقل فورًا؛ وبهذا الترتيب تُعرض التسجيلات للجميع.',
    generalOrderColumn: 'التسجيل',
    history: {
      timeline: 'الخط الزمني',
      gregorian: 'ميلادي',
      hijri: 'هجري',
      trailLabel: 'موضع العرض',
      erasTitle: 'العصور الكبرى',
      // القرار 212 — «مرحلة النبوة»، و«خلافة على منهاج النبوة» عصرٌ قائم بذاته.
      era: { prophets: 'عهد الأنبياء والرسل', seal: 'مرحلة النبوة', rashidun: 'خلافة على منهاج النبوة', ummah: 'امتداد الأمة' },
      // القرار 204 — محاور السورة مرسومةً شجرةً تُفتح فروعها بالضغط.
      diagram: {
        openAll: 'فتح الكل',
        closeAll: 'طيّ الكل',
        // القرار 223 — الخطاطة كاملة، كل فروعها مفتوحة، صورةً PNG.
        downloadImage: 'تحميل صورة',
      },
      // القرار 205 — الخط الثالث: الغزوات تحت المرحلة المدنية.
      expeditions: 'غزوات في القرآن الكريم',
      // القرار 205 — «اليوم» آخر محطة في المسيرة: جدول الجمعية اليوم.
      today: {
        title: 'اليوم في بذور الأمل',
        lede: 'وصلت المسيرة إلى اليوم… وهذا جدول بذور الأمل: سطرٌ صغير يُكتب الآن في قصة البشرية الكبيرة.',
        loading: 'جارٍ تحميل جدول اليوم…',
        error: 'تعذّر تحميل جدول اليوم الآن. يُرجى إعادة المحاولة لاحقًا.',
        empty: 'لا مواعيد في جدول اليوم — صفحةٌ هادئة من المسيرة.',
        allDay: 'طوال اليوم',
        calendar: 'فتح الجدول الزمني كاملًا',
      },
    },
    // المراجعة 247 — صور المطبوع التي تظهر بجانب تسجيل واحد أثناء الاستماع إليه.
    slides: {
      action: 'صفحات المطبوع',
      title: 'صفحات المطبوع لهذا التسجيل',
      hint: 'تظهر هذه الصور بجانب التسجيل في «تفسير» أثناء الاستماع إليه، بهذا الترتيب. أمّا صفحات حصةٍ كاملة فتُرفق بالحصة نفسها من «مواد الحصة».',
      none: 'لا صفحات لهذا التسجيل بعد.',
      pageTitle: 'صفحة من المطبوع',
      linkExisting: 'إضافة صورة من المكتبة',
      add: 'إضافة',
      noImages: 'لا صور أخرى لهذه السورة في هذا المستوى.',
      upload: 'رفع صور',
      remove: 'إزالة',
      removeHint: 'الإزالة تفصل الصورة عن التسجيل ولا تحذفها من المكتبة.',
      failed: 'تعذّر حفظ صفحات المطبوع. يُرجى إعادة المحاولة.',
    },
    bySurah: {
      indexLabel: 'السور التي لها محتوى',
      empty: 'لا يوجد بعد محتوى مرتبط بسورة. يمكن الاطّلاع على المحتوى «محتوى المستويات».',
      play: 'استماع',
      // القرار 265 — كلمة بجانب أيقونة التحميل.
      downloadLabel: 'تحميل',
      share: 'مشاركة',
      shareCopied: 'تم نسخ الرابط',
      shareFailed: 'تعذّر نسخ الرابط',
      unavailable: 'تعذّر تشغيل هذا الدرس الآن. يُرجى إعادة المحاولة لاحقًا.',
      // المراجعة 239 — المشغّل: إيقاف/تشغيل، الرجوع 10 ثوانٍ، والمتابعة إلى التالي.
      pause: 'إيقاف مؤقت',
      back10: 'الرجوع 10 ثوانٍ',
      // المراجعة 260 — والتقدّم 10 ثوانٍ، بجانبه.
      forward10: 'التقدّم 10 ثوانٍ',
      seek: 'موضع الاستماع',
      autoNext: 'تشغيل التالي تلقائيًا',
      // المراجعة 239 — فتح الأقسام وطيّها.
      openAll: 'فتح الكل',
      closeAll: 'طيّ الكل',
      // المراجعة 240 — نوع السورة لكل سورة، إلى أن يُرفع مطبوعها.
      typeLabel: 'نوع السورة',
      revelation: { makki: 'مكية', madani: 'مدنية' },
      // المراجعة 247 — حسب السنة الدراسية، وصفحات المطبوع بجانب ما يُستمع إليه.
      year: 'السنة الدراسية {year}',
      trackSlides: 'صفحات المطبوع لهذا التسجيل',
      sessionSlides: 'صفحات المطبوع لهذه الحصة',
      slidePrev: 'الصفحة السابقة',
      slideNext: 'الصفحة التالية',
      // القرار 212 — صفحة السورة الواحدة، بالترتيب المطلوب. المراجعة 239 — «خطاطة السورة» عنوان واحد، و«مطبوع» بدل «شرائح».
      section: {
        // المراجعة 250 — تفاصيل السورة قسمٌ يُفتح ويُطوى كسائر الأقسام.
        profile: 'خصائص السورة',
        // المراجعة 243 — «خطاطات السورة» عنوان القسم؛ الخطاطة الأولى تبقى «خطاطة السورة».
        diagrams: 'خطاطات السورة',
        listen: 'تسجيلات الدروس',
        slides: 'مطبوعات الدروس',
        // المراجعة 242 — كل ما سوى التسجيلات والمطبوعات (ومنه الرسوم والمرئيات).
        read: 'ملخصات ومذكرات',
      },
    },
    // المراجعة 241 — اختبارات الفهم لتسجيلات السورة (الفاتحة أولًا).
    quiz: {
      open: 'اختبار الفهم',
      final: 'الاختبار الشامل',
      question: 'السؤال {n} من {total}',
      next: 'التالي',
      finish: 'النتيجة',
      again: 'إعادة المحاولة',
      close: 'إغلاق',
      right: 'إجابة صحيحة.',
      wrong: 'ليست هذه الإجابة.',
      score: '{n} من {total}',
      best: 'أفضل نتيجة: {n}/{total}',
      verdict: {
        great: 'ممتاز! فهمٌ متين لما شُرح.',
        good: 'جيد، وبقيت نقاط تستحق المراجعة.',
        review: 'يُستحسن الاستماع إلى الدرس مرة أخرى، ثم المحاولة من جديد.',
      },
    },
    // القرار 217 — بطاقة المستوى تُطوى وتُفتح.
    shelf: { fold: 'طيّ', unfold: 'فتح' },
    // القرار 215 — من أعدّ المحتوى، وبأي صفة.
    author: {
      // القرار 217 — قائمة واحدة قابلة للبحث: المؤطِّرات أولًا، والبحث في كل الأشخاص.
      label: 'صاحب المحتوى',
      none: 'بدون',
      searchHint: 'تظهر المؤطِّرات؛ ولغيرهن يُكتب حرفان من الاسم على الأقل.',
      role: {
        teacher: 'تأطير',
        assistant: 'مساعدة في التأطير',
        admin: 'الإدارة',
        student: 'مستفيد(ة)',
        guardian: 'وليّ الأمر',
      },
    },
    // القرار 199 §8 — المعدود يوافق العدد.
    itemCount: { one: 'عنصر واحد', two: 'عنصران', few: '{n} عناصر', many: '{n} عنصرًا' },
    previewTitle: 'معاينة المحتوى',
    previewError: 'تعذّر تحميل المعاينة.',
    // Deliberately distinct from an error: nothing is wrong, the file simply
    // cannot be served yet.
    previewUnavailable: 'المعاينة غير متاحة بعد لهذا الملف.',
    // §4.9 — «المحتوى مرجوع إليه، لا مملوك»: النشرة الواحدة تُرجع إليها كل حصة
    // تستعملها. هذا هو الشقّ الثاني من الجملة (2026-08-17).
    usedInSessions: 'الحصص التي تستعمل هذا المحتوى',
    previewDownloadOnly: 'هذا النوع من الملفات يُنزَّل ولا يُعرض داخل المنصة.',
    previewUnsupported: 'متصفحك لا يدعم تشغيل هذا الملف — يمكن تنزيله.',
    // المراجعة 184 §6 — متصفحات الهاتف لا تعرض PDF داخل الصفحة؛ يُفتح في عارض الجهاز.
    // المراجعة 190 §5 — يُرسم الملف داخل الصفحة صفحةً صفحة (المراجعة 243: بلا «فتح الملف»).
    // المراجعة 250 — ما يظهر إلى أن تظهر الصفحة الأولى.
    previewPdfOpening: 'جارٍ فتح الملف…',
  },
} as const;

export type Catalog = typeof ar;
