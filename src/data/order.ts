export type OrderStage =
  | "registered"
  | "sampleCollected"
  | "inProgress"
  | "resultEntered"
  | "reviewed";

export const ORDER_STAGES: OrderStage[] = [
  "registered",
  "sampleCollected",
  "inProgress",
  "resultEntered",
  "reviewed",
];

export type LineItem = {
  id: string;
  name: string;
  nameAr: string;
  qty: number;
  unitPrice: number;
};

export type PaymentMethod = "cash" | "card" | "transfer";

export type Payment = {
  id: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  at: string;
};

export type LabOrder = {
  id: string;
  patientName: string;
  patientNameAr: string;
  patientId: string;
  age: number;
  sex: "male" | "female";
  referringDoctor: string;
  referringDoctorAr: string;
  fileNumber: string;
  stageTimes: Partial<Record<OrderStage, string>>;
  currentStage: OrderStage;
  items: LineItem[];
  payments: Payment[];
};

export const SEED_ORDER: LabOrder = {
  id: "ORD-24-0512-07",
  patientName: "Ahmad K. Al-Hassan",
  patientNameAr: "أحمد ك. الحسن",
  patientId: "P-24-078563",
  age: 34,
  sex: "male",
  referringDoctor: "Dr. Lina Darwish",
  referringDoctorAr: "د. لينا درويش",
  fileNumber: "F-2024-19872",
  stageTimes: {
    registered: "2024-05-12T09:15:00",
    sampleCollected: "2024-05-12T09:42:00",
    inProgress: "2024-05-12T10:10:00",
  },
  currentStage: "inProgress",
  items: [
    {
      id: "T-CBC",
      name: "Complete Blood Count (CBC)",
      nameAr: "صورة دم كاملة (CBC)",
      qty: 1,
      unitPrice: 45,
    },
    {
      id: "T-LFT",
      name: "Liver Function Test (LFT)",
      nameAr: "وظائف الكبد (LFT)",
      qty: 1,
      unitPrice: 65,
    },
    {
      id: "T-VITD",
      name: "Vitamin D (25-OH)",
      nameAr: "فيتامين د (25-OH)",
      qty: 1,
      unitPrice: 80,
    },
    {
      id: "T-FERR",
      name: "Serum Ferritin",
      nameAr: "الفيريتين في المصل",
      qty: 1,
      unitPrice: 55,
    },
  ],
  payments: [
    {
      id: "PM-001",
      amount: 150,
      method: "cash",
      reference: "",
      at: "2024-05-12T09:20:00",
    },
  ],
};

export function subtotalOf(order: LabOrder): number {
  return order.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
}

export function paidOf(order: LabOrder): number {
  return order.payments.reduce((sum, payment) => sum + payment.amount, 0);
}

export function balanceOf(order: LabOrder): number {
  return Math.max(0, subtotalOf(order) - paidOf(order));
}

/** Which permission is required to move the order into a given stage. */
export const STAGE_PERMISSION = {
  registered: "orders.create",
  sampleCollected: "orders.create",
  inProgress: "results.enter",
  resultEntered: "results.enter",
  reviewed: "results.review",
} as const;
