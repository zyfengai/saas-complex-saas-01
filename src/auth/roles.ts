export type Role =
  | "super_admin"
  | "sub_admin"
  | "technician"
  | "doctor"
  | "staff";

export type Permission =
  | "patients.view"
  | "patients.manage"
  | "orders.view"
  | "orders.create"
  | "results.view"
  | "results.enter"
  | "results.upload"
  | "results.review"
  | "payments.collect"
  | "payments.refund"
  | "suppliers.view"
  | "suppliers.settle"
  | "finance.view"
  | "finance.profit"
  | "finance.manage"
  | "expenses.view"
  | "expenses.manage"
  | "inventory.view"
  | "inventory.manage"
  | "reports.view"
  | "users.view"
  | "users.manage"
  | "security.manage";

const ALL_PERMISSIONS: Permission[] = [
  "patients.view",
  "patients.manage",
  "orders.view",
  "orders.create",
  "results.view",
  "results.enter",
  "results.upload",
  "results.review",
  "payments.collect",
  "payments.refund",
  "suppliers.view",
  "suppliers.settle",
  "finance.view",
  "finance.profit",
  "finance.manage",
  "expenses.view",
  "expenses.manage",
  "inventory.view",
  "inventory.manage",
  "reports.view",
  "users.view",
  "users.manage",
  "security.manage",
];

/**
 * Admin Ibrahim (super_admin) holds every permission, including the exclusive
 * right to change the system password and any user's PIN.
 *
 * Lab-to-lab prices and settlement work reach the sub-admin and the front desk
 * (`suppliers.*`), because they are the ones who pay the performing labs. The
 * margin those prices imply stays behind `finance.profit`, which only Admin
 * Ibrahim holds.
 *
 * The trading report follows the same line. `reports.view` opens the page and
 * shows takings, running costs and what is owed either way — the figures the
 * sub-admin needs to run the desk. Cost of work, margin and every profit
 * number sit behind `finance.profit` and are Admin Ibrahim's alone. The bench,
 * the doctor and the front desk get no trading figures at all.
 */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  super_admin: ALL_PERMISSIONS,
  sub_admin: [
    "patients.view",
    "patients.manage",
    "orders.view",
    "orders.create",
    "results.view",
    "payments.collect",
    "suppliers.view",
    "suppliers.settle",
    "finance.view",
    "expenses.view",
    "expenses.manage",
    "inventory.view",
    "reports.view",
    "users.view",
  ],
  technician: [
    "patients.view",
    "orders.view",
    "results.view",
    "results.enter",
    "results.upload",
    "inventory.view",
  ],
  doctor: ["patients.view", "orders.view", "results.view", "results.review"],
  staff: [
    "patients.view",
    "patients.manage",
    "orders.view",
    "orders.create",
    "results.view",
    "payments.collect",
    "suppliers.view",
    "suppliers.settle",
  ],
};

export function roleCan(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export type LabUser = {
  id: string;
  name: string;
  nameAr: string;
  role: Role;
};

/** Seed roster. Admin Ibrahim is the only super admin. */
export const USERS: LabUser[] = [
  {
    id: "U-01",
    name: "Admin Ibrahim",
    nameAr: "المدير إبراهيم",
    role: "super_admin",
  },
  { id: "U-02", name: "Nadia Haddad", nameAr: "نادية حداد", role: "sub_admin" },
  { id: "U-03", name: "Omar Saleh", nameAr: "عمر صالح", role: "technician" },
  {
    id: "U-04",
    name: "Dr. Lina Darwish",
    nameAr: "د. لينا درويش",
    role: "doctor",
  },
  { id: "U-05", name: "Rana Aziz", nameAr: "رنا عزيز", role: "staff" },
];

export const DEFAULT_PINS: Record<string, string> = {
  "U-01": "4821",
  "U-02": "2749",
  "U-03": "5163",
  "U-04": "3072",
  "U-05": "6410",
};

export const DEFAULT_SYSTEM_PASSWORD = "lab-access-2024";
