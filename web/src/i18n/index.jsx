// Minimal EN/AR dictionary + context. Arabic switches the document to RTL.
import { createContext, useContext, useEffect, useState } from 'react';

const dict = {
  en: {
    appName: 'Pioneer Medical Lab', dashboard: 'Dashboard', patients: 'Patients', results: 'Results',
    testsCatalog: 'Test Catalog', suppliers: 'Suppliers', finance: 'Finance', labels: 'Labels',
    templates: 'Templates', audit: 'Audit Log', settings: 'Settings', logout: 'Log out',
    login: 'Sign in', username: 'Username', password: 'Password', pin: 'PIN',
    pinPrompt: 'Enter your PIN to continue', pinHint: 'PIN expires after 2 minutes of inactivity',
    verify: 'Verify', cancel: 'Cancel', save: 'Save', search: 'Search', add: 'Add', edit: 'Edit',
    delete: 'Delete', print: 'Print', close: 'Close', confirm: 'Confirm', name: 'Name', actions: 'Actions',
    newPatient: 'Register Patient', firstNameAr: 'First name (Arabic)', firstNameEn: 'First name (English)',
    lastName: 'Family name', motherName: "Mother's name", spouseName: "Spouse's name",
    dob: 'Date of birth', visitDate: 'Visit date', referringDoctor: 'Referring doctor', phone: 'Phone',
    notes: 'Notes', balance: 'Balance', paid: 'Paid', total: 'Total', receipt: 'Receipt',
    addTest: 'Add test', price: 'Price', payNow: 'Record payment', amount: 'Amount', currency: 'Currency',
    method: 'Method', cash: 'Cash', card: 'Card', transfer: 'Transfer',
    cancelTest: 'Cancel test', cancelReason: 'Cancellation reason', refund: 'Refund', credit: 'Keep as credit',
    status: 'Status', pending: 'Pending', in_progress: 'In progress', completed: 'Completed', delivered: 'Delivered',
    uploadResult: 'Upload result', approve: 'Approve', deliver: 'Mark delivered', history: 'History',
    resultValues: 'Result values', file: 'File', approvedBy: 'Approved by',
    payable: 'Payable', recordPayment: 'Record payment', ledger: 'Ledger', contact: 'Contact',
    revenue: 'Revenue', profit: 'Profit', expenses: 'Expenses', expenseType: 'Expense type',
    monthlyRevenue: 'Monthly revenue', annualRevenue: 'Annual revenue', supplierDebts: 'Supplier debts',
    patientDebts: 'Patient debts', year: 'Year', month: 'Month', date: 'Date', type: 'Type',
    printLabels: 'Print labels', labelSize: 'Label size', tube: 'Tube (50×25mm)', container: 'Container (60×35mm)',
    slide: 'Slide (7×5cm)', copies: 'Copies', collectionDate: 'Collection date',
    uploadTemplate: 'Upload template', uploadedBy: 'Uploaded by', deletedFiles: 'Deleted files',
    hardDelete: 'Delete permanently', deletedBy: 'Deleted by', deletedAt: 'Deleted at',
    users: 'Users', role: 'Role', newPassword: 'New password', newPin: 'New PIN', createUser: 'Create user',
    labSettings: 'Lab settings', exchangeRate: 'USD → IQD rate', active: 'Active', inactive: 'Inactive',
    familyMembers: 'Family members', addFamilyMember: 'Add family member', mainPatient: 'Main patient',
    sendWhatsApp: 'Send WhatsApp', sendEmail: 'Send email', notifyBlocked: 'Balance must be zero before notifying the patient.',
    noResults: 'Nothing found', loading: 'Loading…', expectedDays: 'Ready in (days)', provider: 'Provider',
    internal: 'In-house', external: 'Referred', pmpPrice: 'Lab cost (PMP)', catalogPrice: 'Patient price',
    restrictedFinance: 'You see revenue totals only. Full financial reports are restricted to the administrator.',
    pinFresh: 'PIN active', pinExpired: 'PIN expired — verify before sensitive actions',
    langToggle: 'العربية', today: 'Today', viewReceipt: 'View receipt', voidPayment: 'Void',
    duplicatePayment: 'Only one payment per patient per day is allowed.',
    selectPatient: 'Select a patient', testName: 'Test', supplier: 'Supplier',
    deletionLog: 'Deletion log', object: 'Object', detail: 'Detail', actor: 'Actor', time: 'Time',
    dashboardToday: "Today's visits", openBalances: 'Open balances', pendingResults: 'Pending results',
    readyToDeliver: 'Ready to deliver', recentPayments: 'Recent payments', quickActions: 'Quick actions'
  },
  ar: {
    appName: 'مختبر بايونير الطبي', dashboard: 'لوحة التحكم', patients: 'المرضى', results: 'النتائج',
    testsCatalog: 'دليل الفحوصات', suppliers: 'الموردون', finance: 'المالية', labels: 'الملصقات',
    templates: 'القوالب', audit: 'سجل التدقيق', settings: 'الإعدادات', logout: 'تسجيل الخروج',
    login: 'تسجيل الدخول', username: 'اسم المستخدم', password: 'كلمة المرور', pin: 'الرمز السري',
    pinPrompt: 'أدخل الرمز السري للمتابعة', pinHint: 'تنتهي صلاحية الرمز بعد دقيقتين من عدم النشاط',
    verify: 'تحقق', cancel: 'إلغاء', save: 'حفظ', search: 'بحث', add: 'إضافة', edit: 'تعديل',
    delete: 'حذف', print: 'طباعة', close: 'إغلاق', confirm: 'تأكيد', name: 'الاسم', actions: 'إجراءات',
    newPatient: 'تسجيل مريض', firstNameAr: 'الاسم الأول (عربي)', firstNameEn: 'الاسم الأول (إنجليزي)',
    lastName: 'اسم العائلة', motherName: 'اسم الأم', spouseName: 'اسم الزوج/الزوجة',
    dob: 'تاريخ الميلاد', visitDate: 'تاريخ الزيارة', referringDoctor: 'الطبيب المحوّل', phone: 'الهاتف',
    notes: 'ملاحظات', balance: 'الرصيد المتبقي', paid: 'المدفوع', total: 'المجموع', receipt: 'إيصال',
    addTest: 'إضافة فحص', price: 'السعر', payNow: 'تسجيل دفعة', amount: 'المبلغ', currency: 'العملة',
    method: 'طريقة الدفع', cash: 'نقداً', card: 'بطاقة', transfer: 'تحويل',
    cancelTest: 'إلغاء الفحص', cancelReason: 'سبب الإلغاء', refund: 'استرداد', credit: 'الاحتفاظ كرصيد',
    status: 'الحالة', pending: 'قيد الانتظار', in_progress: 'قيد التنفيذ', completed: 'مكتمل', delivered: 'تم التسليم',
    uploadResult: 'رفع النتيجة', approve: 'اعتماد', deliver: 'تسليم', history: 'السجل',
    resultValues: 'قيم النتيجة', file: 'الملف', approvedBy: 'اعتُمد من',
    payable: 'مستحق', recordPayment: 'تسجيل دفعة', ledger: 'دفتر الحساب', contact: 'الاتصال',
    revenue: 'الإيرادات', profit: 'الربح', expenses: 'المصاريف', expenseType: 'نوع المصروف',
    monthlyRevenue: 'الإيراد الشهري', annualRevenue: 'الإيراد السنوي', supplierDebts: 'ديون الموردين',
    patientDebts: 'ديون المرضى', year: 'السنة', month: 'الشهر', date: 'التاريخ', type: 'النوع',
    printLabels: 'طباعة الملصقات', labelSize: 'حجم الملصق', tube: 'أنبوب (50×25مم)', container: 'وعاء (60×35مم)',
    slide: 'شريحة (7×5سم)', copies: 'النسخ', collectionDate: 'تاريخ السحب',
    uploadTemplate: 'رفع قالب', uploadedBy: 'رُفع بواسطة', deletedFiles: 'الملفات المحذوفة',
    hardDelete: 'حذف نهائي', deletedBy: 'حُذف بواسطة', deletedAt: 'تاريخ الحذف',
    users: 'المستخدمون', role: 'الدور', newPassword: 'كلمة مرور جديدة', newPin: 'رمز سري جديد', createUser: 'إنشاء مستخدم',
    labSettings: 'إعدادات المختبر', exchangeRate: 'سعر الصرف USD → IQD', active: 'مفعّل', inactive: 'معطّل',
    familyMembers: 'أفراد العائلة', addFamilyMember: 'إضافة فرد عائلة', mainPatient: 'المريض الرئيسي',
    sendWhatsApp: 'إرسال واتساب', sendEmail: 'إرسال بريد', notifyBlocked: 'يجب أن يكون الرصيد صفراً قبل إشعار المريض.',
    noResults: 'لا توجد نتائج', loading: 'جارٍ التحميل…', expectedDays: 'جاهز خلال (أيام)', provider: 'المزوّد',
    internal: 'داخلي', external: 'محوّل', pmpPrice: 'كلفة المختبر', catalogPrice: 'سعر المريض',
    restrictedFinance: 'ترى مجاميع الإيرادات فقط. التقارير المالية الكاملة مخصصة للمدير.',
    pinFresh: 'الرمز فعّال', pinExpired: 'انتهت صلاحية الرمز — تحقق قبل الإجراءات الحساسة',
    langToggle: 'English', today: 'اليوم', viewReceipt: 'عرض الإيصال', voidPayment: 'إبطال',
    duplicatePayment: 'يُسمح بدفعة واحدة فقط لكل مريض في اليوم.',
    selectPatient: 'اختر مريضاً', testName: 'الفحص', supplier: 'المورد',
    deletionLog: 'سجل الحذف', object: 'العنصر', detail: 'التفاصيل', actor: 'المنفّذ', time: 'الوقت',
    dashboardToday: 'زيارات اليوم', openBalances: 'أرصدة مفتوحة', pendingResults: 'نتائج معلّقة',
    readyToDeliver: 'جاهزة للتسليم', recentPayments: 'مدفوعات حديثة', quickActions: 'إجراءات سريعة'
  }
};

const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('pl_lang') || 'en');
  useEffect(() => {
    localStorage.setItem('pl_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);
  const t = (key) => dict[lang][key] ?? dict.en[key] ?? key;
  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}
export const useLang = () => useContext(LangContext);
