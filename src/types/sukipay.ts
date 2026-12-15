export type ProductCategory =
  | 'Inumin'
  | 'Lutong Ulam at BBQ'
  | 'Tinapay at Pastry'
  | 'Karne at Isda'
  | 'De-lata'
  | 'Noodles at Kape'
  | 'Chichirya'
  | 'Prutas at Gulay'
  | 'Tuyo at Daing'
  | 'Damit at Ukay-Ukay'
  | 'Gadget at Accessories'
  | 'Bulaklak at Regalo'
  | 'Gamot at Kalusugan'
  | 'Gamit sa Eskwela'
  | 'Hardware at Gamit'
  | 'Pansarili'
  | 'Iba pa';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Inumin',
  'Lutong Ulam at BBQ',
  'Tinapay at Pastry',
  'Karne at Isda',
  'Prutas at Gulay',
  'Tuyo at Daing',
  'De-lata',
  'Noodles at Kape',
  'Chichirya',
  'Damit at Ukay-Ukay',
  'Gadget at Accessories',
  'Bulaklak at Regalo',
  'Gamot at Kalusugan',
  'Gamit sa Eskwela',
  'Hardware at Gamit',
  'Pansarili',
  'Iba pa',
];

export type BusinessType =
  | 'Sari-Sari Store'
  | 'Mini Grocery'
  | 'Bakery / Panaderya'
  | 'Barbeque / Ihaw-Ihaw'
  | 'Restaurant / Kainan'
  | 'Carenderia / Turo-Turo'
  | 'Coffee Shop / Milk Tea'
  | 'Bookshop / School Supplies'
  | 'Baratilyo / General Merchandise'
  | 'Pharmacy / Botika'
  | 'Meat Shop / Karnehan'
  | 'Fish Vendor / Isdaan'
  | 'Dried Fish Vendor / Tuyo at Daing'
  | 'Fruits and Vegetables Stand'
  | 'RTW / Clothing Store'
  | 'Ukay-Ukay'
  | 'Cellphone Accessories'
  | 'Flower Shop'
  | 'Hardware / Construction'
  | 'Canteen / Food Stall'
  | 'Iba pang Negosyo';

export interface BusinessTypeGroup {
  id: 'retail' | 'food' | 'fresh' | 'apparel_lifestyle' | 'pharmacy' | 'hardware_other';
  label: string;
  options: BusinessType[];
}

export const BUSINESS_TYPE_GROUPS: BusinessTypeGroup[] = [
  {
    id: 'retail',
    label: 'Tindahan at Grocery',
    options: [
      'Sari-Sari Store',
      'Mini Grocery',
      'Bookshop / School Supplies',
      'Baratilyo / General Merchandise',
    ],
  },
  {
    id: 'food',
    label: 'Pagkain at Restaurant',
    options: [
      'Restaurant / Kainan',
      'Carenderia / Turo-Turo',
      'Bakery / Panaderya',
      'Barbeque / Ihaw-Ihaw',
      'Coffee Shop / Milk Tea',
      'Canteen / Food Stall',
    ],
  },
  {
    id: 'fresh',
    label: 'Palengke at Fresh Goods',
    options: [
      'Meat Shop / Karnehan',
      'Fish Vendor / Isdaan',
      'Dried Fish Vendor / Tuyo at Daing',
      'Fruits and Vegetables Stand',
    ],
  },
  {
    id: 'apparel_lifestyle',
    label: 'Damit, Gadgets at Bulaklak',
    options: [
      'RTW / Clothing Store',
      'Ukay-Ukay',
      'Cellphone Accessories',
      'Flower Shop',
    ],
  },
  {
    id: 'pharmacy',
    label: 'Botika at Kalusugan (Pharmacy)',
    options: ['Pharmacy / Botika'],
  },
  {
    id: 'hardware_other',
    label: 'Hardware at Iba pa',
    options: ['Hardware / Construction', 'Iba pang Negosyo'],
  },
];

export const BUSINESS_TYPES: BusinessType[] = BUSINESS_TYPE_GROUPS.flatMap(
  (group) => group.options
);

export function getBusinessCategoryLabel(type?: BusinessType): string {
  const target = type || 'Sari-Sari Store';
  return (
    BUSINESS_TYPE_GROUPS.find((group) => group.options.includes(target))?.label ||
    'Tindahan at Grocery'
  );
}

export type BirTaxRegime =
  | 'Non-VAT (3% Percentage Tax)'
  | 'Non-VAT (8% Income Tax)'
  | 'VAT Registered (12%)'
  | 'BMBE / Exempt';

export const BIR_TAX_REGIMES: BirTaxRegime[] = [
  'Non-VAT (3% Percentage Tax)',
  'Non-VAT (8% Income Tax)',
  'VAT Registered (12%)',
  'BMBE / Exempt',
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
  | 'Sahod ng Tauhan'
  | 'Gas, Uling at Sangkap'
  | 'Iba pa';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Kuryente at Tubig',
  'Renta',
  'Pamasahe',
  'Paninda',
  'Sahod ng Tauhan',
  'Gas, Uling at Sangkap',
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
  hasDueDateNotifications: boolean;
  hasUtangSignature: boolean;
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
  businessType?: BusinessType;
  tin?: string;
  birTaxRegime?: BirTaxRegime;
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
  expectedPayDate?: string;
  signatureDataUrl?: string;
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
