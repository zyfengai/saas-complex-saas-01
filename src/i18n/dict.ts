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

  common: {
    notAllowed: "صلاحيتك لا تسمح بهذا الإجراء.",
    empty: "غير مربوط بعد",
    emptyBody: "هذا القسم جزء من الأساس ولم تُربط بياناته بعد.",
    permissions: "صلاحياتك",
  },
};

export const dictionaries: Record<Lang, Dict> = { en, ar };
