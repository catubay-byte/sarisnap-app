export type ProductCategory =
  | 'Inumin'
  | 'De-lata'
  | 'Noodles at Kape'
  | 'Chichirya'
  | 'Pansarili'
  | 'Iba pa';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Inumin',
  'De-lata',
  'Noodles at Kape',
  'Chichirya',
  'Pansarili',
  'Iba pa',
];

export type PaymentMethod = 'cash' | 'gcash' | 'maya' | 'utang';
export type SubscriptionPlanId = 'Free' | 'Basic' | 'Standard' | 'Premium';
export type BillingCycleMonths = 1 | 3 | 6 | 12;
export type SubscriptionStatus = 'free' | 'trial' | 'active' | 'expired';
export type SubscriptionMethod = 'gcash' | 'maya' | 'play_store' | 'none';
export type RestockStatus = 'Naka-order' | 'Papunta na' | 'Natanggap na';

export type ExpenseCategory =
  | 'Kuryente at Tubig'
  | 'Renta'
  | 'Pamasahe'
  | 'Paninda'
  | 'Iba pa';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Kuryente at Tubig',
  'Renta',
  'Pamasahe',
  'Paninda',
  'Iba pa',
];

export type StaffRole = 'Kahera' | 'Bantay' | 'Tagapamahala';

export interface PlanDefinition {
  id: SubscriptionPlanId;
  name: string;
  price: number;
  tagline: string;
  features: string[];
  highlighted?: boolean;
}

export interface BillingCycleOption {
  months: BillingCycleMonths;
  label: string;
  shortLabel: string;
}

export interface PlanCapabilities {
  maxProducts: number;
  hasFullInventory: boolean;
  hasExpenses: boolean;
  hasUtang: boolean;
  hasRestock: boolean;
  hasReports: boolean;
  hasStaffAccounts: boolean;
  hasGcashTracker: boolean;
  hasAdvancedRestockAnalytics: boolean;
}

export interface StoreProfile {
  ownerId: string;
  storeName: string;
  ownerName: string;
  gcashNumber: string;
  mayaNumber: string;
  barangay: string;
  subscriptionStatus: SubscriptionStatus;
  subscriptionPlan: SubscriptionPlanId;
  monthlyFee: number;
  subscriptionPaymentMethod: SubscriptionMethod;
  nextBillingDate: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface Product {
  id: string;
  ownerId: string;
  name: string;
  category: ProductCategory;
  unit: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  sku: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SukiCustomer {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  addressNote: string;
  totalUtang: number;
  creditLimit: number;
  dueDate: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UtangEntry {
  id: string;
  ownerId: string;
  sukiId: string;
  sukiName: string;
  entryType: 'utang' | 'bayad';
  amount: number;
  paymentMethod: 'cash' | 'gcash' | 'maya' | 'none';
  note: string;
  createdAtMs: number;
}

export interface StoreTransaction {
  id: string;
  ownerId: string;
  txType: 'pos_sale' | 'eload' | 'bill_pay' | 'qr_cashin' | 'utang_bayad';
  title: string;
  paymentMethod: PaymentMethod;
  totalAmount: number;
  commissionEarned: number;
  referenceNo: string;
  customerName: string;
  itemCount: number;
  itemsSummary: string;
  createdAtMs: number;
}

export interface StoreExpense {
  id: string;
  ownerId: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  paymentMethod: 'cash' | 'gcash' | 'maya';
  note: string;
  createdAtMs: number;
}

export interface StaffAccount {
  id: string;
  ownerId: string;
  name: string;
  role: StaffRole;
  pinCode: string;
  active: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface RestockOrder {
  id: string;
  ownerId: string;
  supplierName: string;
  itemsSummary: string;
  totalCost: number;
  itemCount: number;
  paymentMethod: 'cod' | 'gcash';
  status: RestockStatus;
  deliveryWindow: string;
  restockCodes: string[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SubscriptionPayment {
  id: string;
  ownerId: string;
  planName: Exclude<SubscriptionPlanId, 'Free'>;
  durationMonths: BillingCycleMonths;
  amount: number;
  method: 'gcash' | 'maya' | 'play_store';
  referenceNo: string;
  periodLabel: string;
  createdAtMs: number;
}

export interface WholesaleBundle {
  id: string;
  supplierName: string;
  supplierArea: string;
  title: string;
  packDescription: string;
  wholesalePrice: number;
  retailValue: number;
  deliveryWindow: string;
  targetProductId: string;
  targetProductName: string;
  addQuantity: number;
  category: ProductCategory;
}

export interface ELoadPromo {
  id: string;
  network: 'Globe' | 'Smart' | 'TNT' | 'DITO' | 'GOMO';
  name: string;
  faceValue: number;
  customerPay: number;
  commission: number;
}

export interface BillerOption {
  id: string;
  name: string;
  category: 'Kuryente' | 'Tubig' | 'Internet';
  serviceFee: number;
  storeCommission: number;
  sampleAccount: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
