export const LANGS = ["en", "ar"] as const;
export type Lang = (typeof LANGS)[number];

export const en = {
  brandLine1: "Laboratory",
  brandLine2: "Management",

  nav: {
    dashboard: "Dashboard",
    orders: "Orders",
    results: "Results",
    patients: "Patients",
    inventory: "Inventory",
    reports: "Reports",
  },

  topbar: {
    language: "Language",
    sessionTimeout: "Session locks after inactivity",
    lockNow: "Lock now",
    signOut: "Sign out",
    security: "Password & PIN settings",
    signedInAs: "Signed in as",
  },

  roles: {
    super_admin: "Super admin",
    sub_admin: "Sub admin",
    technician: "Technician",
    doctor: "Doctor",
    staff: "Lab staff",
  },

  gate: {
    systemTitle: "Laboratory access",
    systemSubtitle: "Enter the system password to open this workstation.",
    systemLabel: "System password",
    systemAction: "Unlock system",
    systemError: "That system password is not correct.",

    pinTitle: "Personal PIN",
    pinSubtitle: "Select your name, then enter your own PIN.",
    pinLabel: "Enter PIN",
    pinAction: "Enter",
    pinError: "Incorrect PIN.",
    pinNotStored: "Your PIN is never stored by this browser or by the system.",
    changeUser: "Change user",
    attemptsLeft: "attempts left before this workstation locks",

    lockedTitle: "Session locked",
    lockedSubtitle:
      "The workstation was idle for two minutes. Enter your PIN to continue.",
    lockedAction: "Unlock",
    stillHere: "Still working?",
  },

  patient: {
    patientId: "Patient ID",
    ageSex: "Age / Sex",
    referringDoctor: "Referring doctor",
    fileNumber: "File number",
    collectPayment: "Collect payment",
    years: "years",
    male: "Male",
    female: "Female",
  },

  timeline: {
    registered: "Registered",
    sampleCollected: "Sample collected",
    inProgress: "In progress",
    resultEntered: "Result entered",
    reviewed: "Reviewed",
    advance: "Advance to",
    advanced: "Order moved forward.",
  },

  receipt: {
    testInvestigation: "Test / Investigation",
    qty: "Qty",
    unitPrice: "Unit price",
    amount: "Amount",
    subtotal: "Subtotal",
    paidAmount: "Paid amount",
    balanceDue: "Balance due",
    settled: "Settled in full",
  },

  payment: {
    title: "Collect payment",
    subtitle: "Record a payment against this order.",
    amount: "Amount received",
    method: "Method",
    cash: "Cash",
    card: "Card",
    transfer: "Bank transfer",
    reference: "Reference",
    referencePlaceholder: "Optional receipt or transfer number",
    confirm: "Record payment",
    cancel: "Cancel",
    outstanding: "Outstanding",
    tooMuch: "Amount is larger than the balance due.",
    invalid: "Enter an amount greater than zero.",
    recorded: "Payment recorded.",
  },

  security: {
    title: "Password & PIN settings",
    subtitle:
      "Only Admin Ibrahim can change the system password or reset a PIN.",
    systemSection: "System password",
    currentPassword: "Current password",
    newPassword: "New password",
    confirmPassword: "Confirm new password",
    savePassword: "Update system password",
    pinSection: "Personal PINs",
    resetPin: "Set new PIN",
    newPin: "New PIN",
    save: "Save",
    cancel: "Cancel",
    passwordUpdated: "System password updated.",
    pinUpdated: "PIN updated.",
    mismatch: "The two passwords do not match.",
    tooShort: "Use at least 8 characters.",
    pinLength: "A PIN must be exactly 4 digits.",
    wrongCurrent: "Current password is not correct.",
    close: "Close",
  },

  patients: {
    title: "Patients",
    register: "Register patient",
    searchLabel: "Search patients",
    searchPlaceholder:
      "Patient number, name, mother, spouse, doctor or receipt number",
    resultCount: "records, most recent visit first",
    noResults: "No patient matches this search.",
    noResultsHint: "Try a patient number, a family name, or a receipt number.",
    emptyRoster: "No patients registered yet.",

    number: "Patient no.",
    nameArabic: "Name in Arabic",
    nameEnglish: "Name in English",
    givenName: "First name",
    surname: "Surname",
    motherName: "Mother's name",
    spouseName: "Spouse's name",
    dob: "Date of birth",
    visitDate: "Visit date",
    referringDoctor: "Referring doctor",
    age: "Age",
    years: "yrs",
    registeredOn: "Registered",

    autoTranslated: "Translated automatically — edit if needed",
    autoNumber: "The patient number is generated on save",

    charges: "Charges",
    paymentDetails: "Payment details",
    receiptNo: "Receipt no.",
    method: "Method",
    paidOn: "Date",
    amount: "Amount",
    totalCharges: "Total charges",
    totalPaid: "Total paid",
    balance: "Remaining balance",
    noCharges: "No tests charged to this patient yet.",
    noPayments: "No payments recorded yet.",

    edit: "Edit",
    delete: "Delete",
    save: "Save patient",
    saveChanges: "Save changes",
    cancel: "Cancel",
    editTitle: "Edit patient",
    editSubtitle: "The patient number cannot be changed.",
    registerSubtitle:
      "Type the Arabic name and the English spelling fills in automatically.",
    deleteTitle: "Delete patient",
    deleteBody:
      "This removes the patient record together with its payment history. This cannot be undone.",
    confirmDelete: "Delete permanently",
    created: "Patient registered",
    updated: "Patient updated.",
    deleted: "Patient deleted.",
    requiredGiven: "Enter the patient's first name.",
    requiredSurname: "Enter the surname.",
    requiredVisit: "Enter the visit date.",

    addTests: "Tests & payment",
    price: "Price",
    expectedRelease: "Expected release",
    pending: "Not set",
  },

  visit: {
    title: "Tests and payment",
    subtitle: "Book the tests for this visit and take the payment.",

    catalog: "Test catalogue",
    searchPlaceholder: "Test name, code or provider",
    noTests: "No test in the catalogue matches this search.",
    test: "Test",
    provider: "Provider",
    providerPrice: "Provider price",
    pmpPrice: "PMP price",
    add: "Add",
    added: "Added",

    selected: "Tests on this visit",
    noneSelected: "No test chosen yet — search the catalogue above.",
    priceApplied: "Price applied",
    expectedRelease: "Expected release",
    remove: "Remove",
    catalogNote:
      "Catalogue prices are a reference only. Type the price actually agreed and the date the result is expected.",
    rateNote: "Dollars are booked at the house rate of 1,480 IQD.",
    testsTotal: "Tests on this visit",

    payment: "Payment",
    paymentDate: "Payment date",
    paymentAmount: "Amount received",
    method: "Method",
    receiptHint: "The receipt number is issued when the visit is saved.",
    skipHint: "Leave the amount empty to book the tests without a receipt.",

    outstandingBefore: "Outstanding before",
    newBalance: "Remaining balance",

    duplicateTitle: "A receipt was already issued on this date",
    duplicateBody:
      "A patient may only be receipted once per day. Choose another date or edit the existing receipt.",

    requirePrice: "Enter the price applied for every test.",
    requireAmount: "Enter an amount greater than zero.",
    tooMuch: "The amount is larger than the outstanding balance.",
    requireSomething: "Add at least one test, or enter a payment.",

    save: "Save visit",
    cancel: "Cancel",
    saved: "Visit saved",
    savedWithReceipt: "Visit saved — receipt",
  },

  common: {
    notAllowed: "Your role does not allow this action.",
    empty: "Not connected yet",
    emptyBody:
      "This section is part of the foundation and has no data wired in yet.",
    permissions: "Your permissions",
  },
};

export type Dict = typeof en;

export const ar: Dict = {
  brandLine1: "إدارة",
  brandLine2: "المختبر",

  nav: {
    dashboard: "لوحة المتابعة",
    orders: "الطلبات",
    results: "النتائج",
    patients: "المرضى",
    inventory: "المخزون",
    reports: "التقارير",
  },

  topbar: {
    language: "اللغة",
    sessionTimeout: "يُقفل الحساب بعد فترة من عدم الاستخدام",
    lockNow: "إقفال الآن",
    signOut: "تسجيل الخروج",
    security: "إعدادات كلمة المرور والرمز",
    signedInAs: "المستخدم الحالي",
  },

  roles: {
    super_admin: "المدير العام",
    sub_admin: "مدير فرعي",
    technician: "فني مختبر",
    doctor: "طبيب",
    staff: "موظف مختبر",
  },

  gate: {
    systemTitle: "الدخول إلى المختبر",
    systemSubtitle: "أدخل كلمة مرور النظام لفتح محطة العمل هذه.",
    systemLabel: "كلمة مرور النظام",
    systemAction: "فتح النظام",
    systemError: "كلمة مرور النظام غير صحيحة.",

    pinTitle: "الرمز الشخصي",
    pinSubtitle: "اختر اسمك ثم أدخل رمزك الشخصي.",
    pinLabel: "أدخل الرمز",
    pinAction: "دخول",
    pinError: "الرمز غير صحيح.",
    pinNotStored: "لا يحفظ المتصفح ولا النظام رمزك الشخصي إطلاقًا.",
    changeUser: "تغيير المستخدم",
    attemptsLeft: "محاولات متبقية قبل إقفال محطة العمل",

    lockedTitle: "الجلسة مقفلة",
    lockedSubtitle:
      "بقيت محطة العمل دون استخدام لمدة دقيقتين. أدخل رمزك للمتابعة.",
    lockedAction: "إلغاء القفل",
    stillHere: "ما زلت تعمل؟",
  },

  patient: {
    patientId: "رقم المريض",
    ageSex: "العمر / الجنس",
    referringDoctor: "الطبيب المحوِّل",
    fileNumber: "رقم الملف",
    collectPayment: "تحصيل الدفعة",
    years: "سنة",
    male: "ذكر",
    female: "أنثى",
  },

  timeline: {
    registered: "تم التسجيل",
    sampleCollected: "تم سحب العينة",
    inProgress: "قيد التنفيذ",
    resultEntered: "تم إدخال النتيجة",
    reviewed: "تمت المراجعة",
    advance: "الانتقال إلى",
    advanced: "تم تقديم الطلب خطوة.",
  },

  receipt: {
    testInvestigation: "الفحص / التحليل",
    qty: "العدد",
    unitPrice: "سعر الوحدة",
    amount: "المبلغ",
    subtotal: "المجموع",
    paidAmount: "المبلغ المدفوع",
    balanceDue: "الرصيد المستحق",
    settled: "تم السداد بالكامل",
  },

  payment: {
    title: "تحصيل الدفعة",
    subtitle: "سجّل دفعة على هذا الطلب.",
    amount: "المبلغ المستلم",
    method: "طريقة الدفع",
    cash: "نقدًا",
    card: "بطاقة",
    transfer: "حوالة بنكية",
    reference: "المرجع",
    referencePlaceholder: "رقم الإيصال أو الحوالة (اختياري)",
    confirm: "تسجيل الدفعة",
    cancel: "إلغاء",
    outstanding: "المتبقي",
    tooMuch: "المبلغ أكبر من الرصيد المستحق.",
    invalid: "أدخل مبلغًا أكبر من صفر.",
    recorded: "تم تسجيل الدفعة.",
  },

  security: {
    title: "إعدادات كلمة المرور والرمز",
    subtitle:
      "المدير إبراهيم وحده يستطيع تغيير كلمة مرور النظام أو إعادة ضبط الرموز.",
    systemSection: "كلمة مرور النظام",
    currentPassword: "كلمة المرور الحالية",
    newPassword: "كلمة المرور الجديدة",
    confirmPassword: "تأكيد كلمة المرور الجديدة",
    savePassword: "تحديث كلمة مرور النظام",
    pinSection: "الرموز الشخصية",
    resetPin: "تعيين رمز جديد",
    newPin: "الرمز الجديد",
    save: "حفظ",
    cancel: "إلغاء",
    passwordUpdated: "تم تحديث كلمة مرور النظام.",
    pinUpdated: "تم تحديث الرمز.",
    mismatch: "كلمتا المرور غير متطابقتين.",
    tooShort: "استخدم 8 أحرف على الأقل.",
    pinLength: "يجب أن يتكوّن الرمز من 4 أرقام بالضبط.",
    wrongCurrent: "كلمة المرور الحالية غير صحيحة.",
    close: "إغلاق",
  },

  patients: {
    title: "المرضى",
    register: "تسجيل مريض",
    searchLabel: "البحث عن المرضى",
    searchPlaceholder:
      "رقم المريض أو الاسم أو الأم أو الزوج أو الطبيب أو رقم الإيصال",
    resultCount: "سجل، مرتبة من الأحدث زيارة",
    noResults: "لا يوجد مريض مطابق لهذا البحث.",
    noResultsHint: "جرّب رقم المريض أو اسم العائلة أو رقم الإيصال.",
    emptyRoster: "لا يوجد مرضى مسجلون بعد.",

    number: "رقم المريض",
    nameArabic: "الاسم بالعربية",
    nameEnglish: "الاسم بالإنجليزية",
    givenName: "الاسم الأول",
    surname: "اسم العائلة",
    motherName: "اسم الأم",
    spouseName: "اسم الزوج / الزوجة",
    dob: "تاريخ الميلاد",
    visitDate: "تاريخ الزيارة",
    referringDoctor: "الطبيب المحوِّل",
    age: "العمر",
    years: "سنة",
    registeredOn: "تاريخ التسجيل",

    autoTranslated: "تُرجم تلقائيًا — يمكنك تعديله",
    autoNumber: "يُنشأ رقم المريض عند الحفظ",

    charges: "الرسوم",
    paymentDetails: "تفاصيل الدفع",
    receiptNo: "رقم الإيصال",
    method: "طريقة الدفع",
    paidOn: "التاريخ",
    amount: "المبلغ",
    totalCharges: "إجمالي الرسوم",
    totalPaid: "إجمالي المدفوع",
    balance: "الرصيد المتبقي",
    noCharges: "لم تُسجَّل فحوصات على هذا المريض بعد.",
    noPayments: "لم تُسجَّل دفعات بعد.",

    edit: "تعديل",
    delete: "حذف",
    save: "حفظ المريض",
    saveChanges: "حفظ التعديلات",
    cancel: "إلغاء",
    editTitle: "تعديل بيانات المريض",
    editSubtitle: "لا يمكن تغيير رقم المريض.",
    registerSubtitle: "اكتب الاسم بالعربية ويُملأ الاسم بالإنجليزية تلقائيًا.",
    deleteTitle: "حذف المريض",
    deleteBody:
      "سيؤدي هذا إلى حذف سجل المريض مع سجل مدفوعاته. لا يمكن التراجع عن هذا الإجراء.",
    confirmDelete: "حذف نهائيًا",
    created: "تم تسجيل المريض",
    updated: "تم تحديث بيانات المريض.",
    deleted: "تم حذف المريض.",
    requiredGiven: "أدخل الاسم الأول للمريض.",
    requiredSurname: "أدخل اسم العائلة.",
    requiredVisit: "أدخل تاريخ الزيارة.",

    addTests: "الفحوصات والدفع",
    price: "السعر",
    expectedRelease: "تاريخ الإصدار المتوقع",
    pending: "غير محدد",
  },

  visit: {
    title: "الفحوصات والدفع",
    subtitle: "اختر فحوصات هذه الزيارة واستلم الدفعة.",

    catalog: "دليل الفحوصات",
    searchPlaceholder: "اسم الفحص أو رمزه أو الجهة المنفِّذة",
    noTests: "لا يوجد فحص مطابق لهذا البحث في الدليل.",
    test: "الفحص",
    provider: "الجهة المنفِّذة",
    providerPrice: "سعر الجهة",
    pmpPrice: "سعر PMP",
    add: "إضافة",
    added: "مضاف",

    selected: "فحوصات هذه الزيارة",
    noneSelected: "لم يُختر أي فحص بعد — ابحث في الدليل أعلاه.",
    priceApplied: "السعر المعتمد",
    expectedRelease: "تاريخ الإصدار المتوقع",
    remove: "إزالة",
    catalogNote:
      "أسعار الدليل للاسترشاد فقط. أدخل السعر المتفق عليه فعليًا وتاريخ صدور النتيجة المتوقع.",
    rateNote: "يُحتسب الدولار بسعر ثابت قدره 1,480 دينارًا.",
    testsTotal: "فحوصات هذه الزيارة",

    payment: "الدفع",
    paymentDate: "تاريخ الدفع",
    paymentAmount: "المبلغ المستلم",
    method: "طريقة الدفع",
    receiptHint: "يُصدر رقم الإيصال عند حفظ الزيارة.",
    skipHint: "اترك المبلغ فارغًا لتسجيل الفحوصات دون إيصال.",

    outstandingBefore: "الرصيد قبل الدفع",
    newBalance: "الرصيد المتبقي",

    duplicateTitle: "صدر إيصال بهذا التاريخ من قبل",
    duplicateBody:
      "لا يُسمح بأكثر من إيصال واحد للمريض في اليوم الواحد. اختر تاريخًا آخر أو عدّل الإيصال القائم.",

    requirePrice: "أدخل السعر المعتمد لكل فحص.",
    requireAmount: "أدخل مبلغًا أكبر من صفر.",
    tooMuch: "المبلغ أكبر من الرصيد المستحق.",
    requireSomething: "أضف فحصًا واحدًا على الأقل أو أدخل دفعة.",

    save: "حفظ الزيارة",
    cancel: "إلغاء",
    saved: "تم حفظ الزيارة",
    savedWithReceipt: "تم حفظ الزيارة — الإيصال",
  },

  common: {
    notAllowed: "صلاحيتك لا تسمح بهذا الإجراء.",
    empty: "غير مربوط بعد",
    emptyBody: "هذا القسم جزء من الأساس ولم تُربط بياناته بعد.",
    permissions: "صلاحياتك",
  },
};

export const dictionaries: Record<Lang, Dict> = { en, ar };
