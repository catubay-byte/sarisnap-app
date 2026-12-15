import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  computeNextBillingDate,
  createDefaultProfile,
  getPlanCapabilities,
  STARTER_EXPENSES,
  STARTER_PRODUCTS,
  STARTER_RESTOCK_ORDERS,
  STARTER_STAFF,
  STARTER_SUKI,
  STARTER_TRANSACTIONS,
  STARTER_UTANG_ENTRIES,
  SUBSCRIPTION_PLANS,
} from '../data/starterStore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithFacebook,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import { BUSINESS_SAMPLE_CATALOGS } from '../data/businessPresets';
import {
  BillingCycleMonths,
  BirTaxRegime,
  BusinessType,
  CartItem,
  ExpenseCategory,
  PaymentMethod,
  PlanCapabilities,
  Product,
  ProductCategory,
  RestockOrder,
  RestockStatus,
  StaffAccount,
  StaffRole,
  StoreExpense,
  StoreProfile,
  StoreTransaction,
  SubscriptionMethod,
  SubscriptionPayment,
  SubscriptionPlanId,
  SukiCustomer,
  UtangEntry,
} from '../types/sukipay';

const STORAGE_KEY = 'sukipay_offline_store_v1';

interface LocalStoreSnapshot {
  profile: StoreProfile;
  products: Product[];
  suki: SukiCustomer[];
  utangEntries: UtangEntry[];
  transactions: StoreTransaction[];
  expenses: StoreExpense[];
  staff: StaffAccount[];
  restockOrders: RestockOrder[];
  subscriptionPayments: SubscriptionPayment[];
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function normalizePlanId(rawPlan: unknown): SubscriptionPlanId {
  if (rawPlan === 'Free' || rawPlan === 'Basic' || rawPlan === 'Standard' || rawPlan === 'Premium') {
    return rawPlan;
  }
  return 'Premium';
}

function planFeeFor(plan: SubscriptionPlanId): number {
  return SUBSCRIPTION_PLANS.find((p) => p.id === plan)?.price ?? 0;
}

function loadLocalSnapshot(): LocalStoreSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalStoreSnapshot>;
      if (parsed.profile && Array.isArray(parsed.products)) {
        const plan = normalizePlanId(parsed.profile.subscriptionPlan);
        return {
          profile: {
            ...parsed.profile,
            subscriptionPlan: plan,
            monthlyFee: planFeeFor(plan),
          },
          products: parsed.products,
          suki: Array.isArray(parsed.suki) ? parsed.suki : STARTER_SUKI,
          utangEntries: Array.isArray(parsed.utangEntries) ? parsed.utangEntries : STARTER_UTANG_ENTRIES,
          transactions: Array.isArray(parsed.transactions) ? parsed.transactions : STARTER_TRANSACTIONS,
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : STARTER_EXPENSES,
          staff: Array.isArray(parsed.staff) ? parsed.staff : STARTER_STAFF,
          restockOrders: Array.isArray(parsed.restockOrders) ? parsed.restockOrders : STARTER_RESTOCK_ORDERS,
          subscriptionPayments: Array.isArray(parsed.subscriptionPayments)
            ? parsed.subscriptionPayments
                .filter((p) =>
                  [1, 3, 6, 12].some(
                    (m) => p.amount === 49 * m || p.amount === 79 * m || p.amount === 129 * m
                  )
                )
                .map((p) => ({
                  ...p,
                  durationMonths: (p.durationMonths as BillingCycleMonths) || 1,
                }))
            : [],
        };
      }
    }
  } catch {
    // Fallback to starter data if storage is unreadable
  }
  return {
    profile: createDefaultProfile('local-tindahan'),
    products: STARTER_PRODUCTS,
    suki: STARTER_SUKI,
    utangEntries: STARTER_UTANG_ENTRIES,
    transactions: STARTER_TRANSACTIONS,
    expenses: STARTER_EXPENSES,
    staff: STARTER_STAFF,
    restockOrders: STARTER_RESTOCK_ORDERS,
    subscriptionPayments: [],
  };
}

function saveLocalSnapshot(data: LocalStoreSnapshot) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

interface StoreContextValue {
  user: User | null;
  authReady: boolean;
  cloudSynced: boolean;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  profile: StoreProfile;
  capabilities: PlanCapabilities;
  products: Product[];
  suki: SukiCustomer[];
  utangEntries: UtangEntry[];
  transactions: StoreTransaction[];
  expenses: StoreExpense[];
  staff: StaffAccount[];
  activeStaff: StaffAccount | null;
  setActiveStaffId: (staffId: string) => void;
  restockOrders: RestockOrder[];
  subscriptionPayments: SubscriptionPayment[];
  openSubscriptionModalSignal: number;
  requestOpenSubscriptionModal: () => void;
  connectGoogleCloud: () => Promise<void>;
  connectFacebookCloud: () => Promise<void>;
  disconnectGoogleCloud: () => Promise<void>;
  updateStoreProfile: (
    updates: Pick<
      StoreProfile,
      'storeName' | 'ownerName' | 'businessType' | 'tin' | 'birTaxRegime' | 'gcashNumber' | 'mayaNumber' | 'barangay'
    >
  ) => Promise<void>;
  loadBusinessPresets: (businessType: BusinessType) => Promise<number>;
  addOrUpdateProduct: (input: {
    id?: string;
    name: string;
    category: ProductCategory;
    unit: string;
    price: number;
    cost: number;
    stock: number;
    minStock: number;
    sku: string;
  }) => Promise<boolean>;
  bulkUpdateProducts: (
    updates: Array<{
      id: string;
      name: string;
      category: ProductCategory;
      unit: string;
      price: number;
      cost: number;
      stock: number;
      minStock: number;
      sku: string;
    }>
  ) => Promise<void>;
  adjustProductStock: (productId: string, delta: number) => Promise<void>;
  removeProduct: (productId: string) => Promise<void>;
  completePosCheckout: (params: {
    cart: CartItem[];
    paymentMethod: PaymentMethod;
    referenceNo: string;
    sukiId?: string;
    expectedPayDate?: string;
    signatureDataUrl?: string;
  }) => Promise<StoreTransaction>;
  recordDigitalService: (params: {
    txType: 'eload' | 'bill_pay' | 'qr_cashin';
    title: string;
    paymentMethod: 'cash' | 'gcash' | 'maya';
    totalAmount: number;
    commissionEarned: number;
    referenceNo: string;
    customerName: string;
    itemsSummary: string;
  }) => Promise<StoreTransaction>;
  addExpense: (input: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    paymentMethod: 'cash' | 'gcash' | 'maya';
    note: string;
  }) => Promise<void>;
  removeExpense: (expenseId: string) => Promise<void>;
  addStaffMember: (input: { name: string; role: StaffRole; pinCode: string }) => Promise<void>;
  toggleStaffActive: (staffId: string) => Promise<void>;
  removeStaffMember: (staffId: string) => Promise<void>;
  addSukiCustomer: (input: {
    name: string;
    phone: string;
    addressNote: string;
    creditLimit: number;
    dueDate: string;
  }) => Promise<void>;
  recordUtangOrBayad: (params: {
    sukiId: string;
    entryType: 'utang' | 'bayad';
    amount: number;
    paymentMethod: 'cash' | 'gcash' | 'maya' | 'none';
    note: string;
    expectedPayDate?: string;
    signatureDataUrl?: string;
  }) => Promise<void>;
  placeRestockOrder: (params: {
    supplierName: string;
    itemsSummary: string;
    totalCost: number;
    itemCount: number;
    paymentMethod: 'cod' | 'gcash';
    deliveryWindow: string;
    restockCodes: string[];
  }) => Promise<void>;
  advanceRestockOrder: (orderId: string, nextStatus: RestockStatus) => Promise<void>;
  subscribeToPlan: (
    planId: SubscriptionPlanId,
    method: SubscriptionMethod,
    durationMonths?: BillingCycleMonths
  ) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadLocalSnapshot(), []);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [openSubscriptionModalSignal, setOpenSubscriptionModalSignal] = useState(0);

  const [profile, setProfile] = useState<StoreProfile>(initial.profile);
  const [products, setProducts] = useState<Product[]>(initial.products);
  const [suki, setSuki] = useState<SukiCustomer[]>(initial.suki);
  const [utangEntries, setUtangEntries] = useState<UtangEntry[]>(initial.utangEntries);
  const [transactions, setTransactions] = useState<StoreTransaction[]>(initial.transactions);
  const [expenses, setExpenses] = useState<StoreExpense[]>(initial.expenses);
  const [staff, setStaff] = useState<StaffAccount[]>(initial.staff);
  const [activeStaffId, setActiveStaffId] = useState<string>(initial.staff[0]?.id || '');
  const [restockOrders, setRestockOrders] = useState<RestockOrder[]>(initial.restockOrders);
  const [subscriptionPayments, setSubscriptionPayments] = useState<SubscriptionPayment[]>(
    initial.subscriptionPayments
  );

  const capabilities = useMemo(
    () => getPlanCapabilities(profile.subscriptionPlan),
    [profile.subscriptionPlan]
  );

  const activeStaff = useMemo(
    () => staff.find((s) => s.id === activeStaffId && s.active) || staff.find((s) => s.active) || null,
    [staff, activeStaffId]
  );

  const requestOpenSubscriptionModal = useCallback(() => {
    setOpenSubscriptionModalSignal((n) => n + 1);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    saveLocalSnapshot({
      profile,
      products,
      suki,
      utangEntries,
      transactions,
      expenses,
      staff,
      restockOrders,
      subscriptionPayments,
    });
  }, [profile, products, suki, utangEntries, transactions, expenses, staff, restockOrders, subscriptionPayments]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setCloudSynced(false);
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;

  const ensureCloudStoreExists = useCallback(
    async (currentUser: User, currentLocal: LocalStoreSnapshot) => {
      const storeRef = doc(db, 'stores', currentUser.uid);
      try {
        const snap = await getDoc(storeRef);
        if (!snap.exists()) {
          const batch = writeBatch(db);
          const p = currentLocal.profile;
          const plan = normalizePlanId(p.subscriptionPlan);
          batch.set(storeRef, {
            ownerId: currentUser.uid,
            storeName: (p.storeName || 'Tindahan ni Suki').slice(0, 80),
            ownerName: (currentUser.displayName || p.ownerName || 'May-ari ng Tindahan').slice(0, 80),
            businessType: (p.businessType || 'Sari-Sari Store').slice(0, 50),
            tin: (p.tin || '').slice(0, 30),
            birTaxRegime: p.birTaxRegime || 'Non-VAT (3% Percentage Tax)',
            gcashNumber: (p.gcashNumber || '').slice(0, 20),
            mayaNumber: (p.mayaNumber || '').slice(0, 20),
            barangay: (p.barangay || 'Pilipinas').slice(0, 100),
            subscriptionStatus: p.subscriptionStatus,
            subscriptionPlan: plan,
            monthlyFee: planFeeFor(plan),
            subscriptionPaymentMethod: p.subscriptionPaymentMethod,
            nextBillingDate: p.nextBillingDate.slice(0, 40),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          currentLocal.products.slice(0, 15).forEach((prod) => {
            const ref = doc(db, 'stores', currentUser.uid, 'products', prod.id);
            batch.set(ref, {
              ownerId: currentUser.uid,
              name: prod.name.slice(0, 80),
              category: prod.category,
              unit: prod.unit.slice(0, 20),
              price: prod.price,
              cost: prod.cost,
              stock: prod.stock,
              minStock: prod.minStock,
              sku: prod.sku.slice(0, 40),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });

          currentLocal.suki.slice(0, 10).forEach((customer) => {
            const ref = doc(db, 'stores', currentUser.uid, 'suki', customer.id);
            batch.set(ref, {
              ownerId: currentUser.uid,
              name: customer.name.slice(0, 80),
              phone: customer.phone.slice(0, 25),
              addressNote: customer.addressNote.slice(0, 120),
              totalUtang: customer.totalUtang,
              creditLimit: customer.creditLimit,
              dueDate: customer.dueDate.slice(0, 30),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });

          await batch.commit();
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `stores/${currentUser.uid}`);
      }
    },
    []
  );

  useEffect(() => {
    if (!authReady || !uid) return;

    const storePath = `stores/${uid}`;
    const unsubStore = onSnapshot(
      doc(db, 'stores', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          const plan = normalizePlanId(d.subscriptionPlan);
          setProfile({
            ownerId: String(d.ownerId || uid),
            storeName: String(d.storeName || 'Tindahan'),
            ownerName: String(d.ownerName || 'May-ari'),
            businessType: (d.businessType as BusinessType) || 'Sari-Sari Store',
            tin: String(d.tin || ''),
            birTaxRegime: (d.birTaxRegime as BirTaxRegime) || 'Non-VAT (3% Percentage Tax)',
            gcashNumber: String(d.gcashNumber || ''),
            mayaNumber: String(d.mayaNumber || ''),
            barangay: String(d.barangay || ''),
            subscriptionStatus: (d.subscriptionStatus || 'trial') as StoreProfile['subscriptionStatus'],
            subscriptionPlan: plan,
            monthlyFee: planFeeFor(plan),
            subscriptionPaymentMethod: (d.subscriptionPaymentMethod || 'none') as SubscriptionMethod,
            nextBillingDate: String(d.nextBillingDate || ''),
            createdAtMs: toMs(d.createdAt),
            updatedAtMs: toMs(d.updatedAt),
          });
          setCloudSynced(true);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, storePath);
      }
    );

    const productsPath = `stores/${uid}/products`;
    const unsubProducts = onSnapshot(
      query(collection(db, productsPath), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setProducts(
          snap.docs.map((d) => {
            const v = d.data();
            return {
              id: d.id,
              ownerId: String(v.ownerId),
              name: String(v.name),
              category: v.category as ProductCategory,
              unit: String(v.unit),
              price: Number(v.price),
              cost: Number(v.cost),
              stock: Number(v.stock),
              minStock: Number(v.minStock),
              sku: String(v.sku || ''),
              createdAtMs: toMs(v.createdAt),
              updatedAtMs: toMs(v.updatedAt),
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, productsPath)
    );

    const sukiPath = `stores/${uid}/suki`;
    const unsubSuki = onSnapshot(
      query(collection(db, sukiPath), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setSuki(
          snap.docs.map((d) => {
            const v = d.data();
            return {
              id: d.id,
              ownerId: String(v.ownerId),
              name: String(v.name),
              phone: String(v.phone || ''),
              addressNote: String(v.addressNote || ''),
              totalUtang: Number(v.totalUtang || 0),
              creditLimit: Number(v.creditLimit || 500),
              dueDate: String(v.dueDate || ''),
              createdAtMs: toMs(v.createdAt),
              updatedAtMs: toMs(v.updatedAt),
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, sukiPath)
    );

    const utangPath = `stores/${uid}/utangEntries`;
    const unsubUtang = onSnapshot(
      query(collection(db, utangPath), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setUtangEntries(
          snap.docs
            .map((d) => {
              const v = d.data();
              return {
                id: d.id,
                ownerId: String(v.ownerId),
                sukiId: String(v.sukiId),
                sukiName: String(v.sukiName),
                entryType: v.entryType as 'utang' | 'bayad',
                amount: Number(v.amount),
                paymentMethod: v.paymentMethod as UtangEntry['paymentMethod'],
                note: String(v.note || ''),
                expectedPayDate: String(v.expectedPayDate || ''),
                signatureDataUrl: String(v.signatureDataUrl || ''),
                createdAtMs: toMs(v.createdAt),
              };
            })
            .sort((a, b) => b.createdAtMs - a.createdAtMs)
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, utangPath)
    );

    const txPath = `stores/${uid}/transactions`;
    const unsubTx = onSnapshot(
      query(collection(db, txPath), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setTransactions(
          snap.docs
            .map((d) => {
              const v = d.data();
              return {
                id: d.id,
                ownerId: String(v.ownerId),
                txType: v.txType as StoreTransaction['txType'],
                title: String(v.title),
                paymentMethod: v.paymentMethod as PaymentMethod,
                totalAmount: Number(v.totalAmount),
                commissionEarned: Number(v.commissionEarned || 0),
                referenceNo: String(v.referenceNo || ''),
                customerName: String(v.customerName || ''),
                itemCount: Number(v.itemCount || 0),
                itemsSummary: String(v.itemsSummary || ''),
                createdAtMs: toMs(v.createdAt),
              };
            })
            .sort((a, b) => b.createdAtMs - a.createdAtMs)
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, txPath)
    );

    const expensesPath = `stores/${uid}/expenses`;
    const unsubExpenses = onSnapshot(
      query(collection(db, expensesPath), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setExpenses(
          snap.docs
            .map((d) => {
              const v = d.data();
              return {
                id: d.id,
                ownerId: String(v.ownerId),
                title: String(v.title),
                category: v.category as ExpenseCategory,
                amount: Number(v.amount),
                paymentMethod: v.paymentMethod as StoreExpense['paymentMethod'],
                note: String(v.note || ''),
                createdAtMs: toMs(v.createdAt),
              };
            })
            .sort((a, b) => b.createdAtMs - a.createdAtMs)
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, expensesPath)
    );

    const staffPath = `stores/${uid}/staff`;
    const unsubStaff = onSnapshot(
      query(collection(db, staffPath), where('ownerId', '==', uid), limit(30)),
      (snap) => {
        setStaff(
          snap.docs.map((d) => {
            const v = d.data();
            return {
              id: d.id,
              ownerId: String(v.ownerId),
              name: String(v.name),
              role: v.role as StaffRole,
              pinCode: String(v.pinCode),
              active: Boolean(v.active),
              createdAtMs: toMs(v.createdAt),
              updatedAtMs: toMs(v.updatedAt),
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, staffPath)
    );

    const restockPath = `stores/${uid}/restockOrders`;
    const unsubRestock = onSnapshot(
      query(collection(db, restockPath), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setRestockOrders(
          snap.docs
            .map((d) => {
              const v = d.data();
              return {
                id: d.id,
                ownerId: String(v.ownerId),
                supplierName: String(v.supplierName),
                itemsSummary: String(v.itemsSummary),
                totalCost: Number(v.totalCost),
                itemCount: Number(v.itemCount),
                paymentMethod: v.paymentMethod as 'cod' | 'gcash',
                status: v.status as RestockStatus,
                deliveryWindow: String(v.deliveryWindow),
                restockCodes: Array.isArray(v.restockCodes) ? v.restockCodes.map(String) : [],
                createdAtMs: toMs(v.createdAt),
                updatedAtMs: toMs(v.updatedAt),
              };
            })
            .sort((a, b) => b.createdAtMs - a.createdAtMs)
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, restockPath)
    );

    const subPayPath = `stores/${uid}/subscriptionPayments`;
    const unsubSubPay = onSnapshot(
      query(collection(db, subPayPath), where('ownerId', '==', uid), limit(30)),
      (snap) => {
        setSubscriptionPayments(
          snap.docs
            .map((d) => {
              const v = d.data();
              return {
                id: d.id,
                ownerId: String(v.ownerId),
                planName: v.planName as SubscriptionPayment['planName'],
                durationMonths: ([1, 3, 6, 12].includes(Number(v.durationMonths))
                  ? Number(v.durationMonths)
                  : 1) as BillingCycleMonths,
                amount: Number(v.amount),
                method: v.method as SubscriptionPayment['method'],
                referenceNo: String(v.referenceNo),
                periodLabel: String(v.periodLabel),
                createdAtMs: toMs(v.createdAt),
              };
            })
            .sort((a, b) => b.createdAtMs - a.createdAtMs)
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, subPayPath)
    );

    return () => {
      unsubStore();
      unsubProducts();
      unsubSuki();
      unsubUtang();
      unsubTx();
      unsubExpenses();
      unsubStaff();
      unsubRestock();
      unsubSubPay();
    };
  }, [authReady, uid]);

  const connectGoogleCloud = useCallback(async () => {
    try {
      const result = await signInWithGoogle();
      if (result.user) {
        await ensureCloudStoreExists(result.user, {
          profile,
          products,
          suki,
          utangEntries,
          transactions,
          expenses,
          staff,
          restockOrders,
          subscriptionPayments,
        });
        showToast('Nakakonekta na sa Google Cloud Backup!');
      }
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      showToast('Hindi natuloy ang Google sign-in. Pakisubukan muli.');
    }
  }, [
    ensureCloudStoreExists,
    expenses,
    products,
    profile,
    restockOrders,
    showToast,
    staff,
    subscriptionPayments,
    suki,
    transactions,
    utangEntries,
  ]);

  const connectFacebookCloud = useCallback(async () => {
    try {
      const result = await signInWithFacebook();
      if (result.user) {
        await ensureCloudStoreExists(result.user, {
          profile,
          products,
          suki,
          utangEntries,
          transactions,
          expenses,
          staff,
          restockOrders,
          subscriptionPayments,
        });
        showToast('Nakakonekta na gamit ang Facebook Account!');
      }
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      if (code === 'auth/account-exists-with-different-credential') {
        showToast('May account na gamit ang email na ito sa Google. Mag-sign in gamit ang Google.');
        return;
      }
      if (code === 'auth/operation-not-allowed') {
        showToast('Kailangan munang i-enable ang Facebook Login sa Firebase Authentication console.');
        return;
      }
      showToast('Hindi natuloy ang Facebook sign-in. Pakisubukan muli.');
    }
  }, [
    ensureCloudStoreExists,
    expenses,
    products,
    profile,
    restockOrders,
    showToast,
    staff,
    subscriptionPayments,
    suki,
    transactions,
    utangEntries,
  ]);

  const disconnectGoogleCloud = useCallback(async () => {
    await signOutUser();
    setCloudSynced(false);
    showToast('Naka-offline local mode na lang ang app.');
  }, [showToast]);

  const updateStoreProfile = useCallback(
    async (
      updates: Pick<
        StoreProfile,
        'storeName' | 'ownerName' | 'businessType' | 'tin' | 'birTaxRegime' | 'gcashNumber' | 'mayaNumber' | 'barangay'
      >
    ) => {
      const clean = {
        storeName: updates.storeName.trim().slice(0, 80) || 'Tindahan',
        ownerName: updates.ownerName.trim().slice(0, 80) || 'May-ari',
        businessType: (updates.businessType || 'Sari-Sari Store') as BusinessType,
        tin: (updates.tin || '').trim().slice(0, 30),
        birTaxRegime: (updates.birTaxRegime || 'Non-VAT (3% Percentage Tax)') as BirTaxRegime,
        gcashNumber: updates.gcashNumber.trim().slice(0, 20),
        mayaNumber: updates.mayaNumber.trim().slice(0, 20),
        barangay: updates.barangay.trim().slice(0, 100),
      };
      setProfile((prev) => ({ ...prev, ...clean, updatedAtMs: Date.now() }));

      if (uid) {
        const path = `stores/${uid}`;
        try {
          await updateDoc(doc(db, 'stores', uid), {
            ...clean,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
      showToast('Na-save ang detalye ng negosyo at BIR info.');
    },
    [showToast, uid]
  );

  const loadBusinessPresets = useCallback(
    async (businessType: BusinessType): Promise<number> => {
      const presets = BUSINESS_SAMPLE_CATALOGS[businessType] || [];
      const existingNames = new Set(products.map((p) => p.name.trim().toLowerCase()));
      const candidates = presets.filter(
        (item) => !existingNames.has(item.name.trim().toLowerCase())
      );

      const remainingSlots = Math.max(0, capabilities.maxProducts - products.length);
      const toAdd = candidates.slice(0, remainingSlots);
      if (toAdd.length === 0) {
        showToast(
          remainingSlots === 0
            ? `Puno na ang ${capabilities.maxProducts} paninda sa Free plan. Mag-upgrade para magdagdag pa!`
            : `Nasa listahan na ang mga halimbawang paninda ng ${businessType}.`
        );
        return 0;
      }

      const nowMs = Date.now();
      const newProducts: Product[] = toAdd.map((item) => ({
        id: makeId('prod'),
        ownerId: uid || profile.ownerId,
        name: item.name.slice(0, 80),
        category: item.category,
        unit: item.unit.slice(0, 20),
        price: item.price,
        cost: item.cost,
        stock: item.stock,
        minStock: item.minStock,
        sku: item.sku.slice(0, 40),
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      }));

      setProducts((prev) => [...newProducts, ...prev]);

      if (uid) {
        const path = `stores/${uid}/products`;
        try {
          const batch = writeBatch(db);
          newProducts.forEach((prod) => {
            batch.set(doc(db, 'stores', uid, 'products', prod.id), {
              ownerId: uid,
              name: prod.name,
              category: prod.category,
              unit: prod.unit,
              price: prod.price,
              cost: prod.cost,
              stock: prod.stock,
              minStock: prod.minStock,
              sku: prod.sku,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }

      showToast(`Naidagdag ang ${newProducts.length} halimbawang paninda para sa ${businessType}!`);
      return newProducts.length;
    },
    [capabilities.maxProducts, products, profile.ownerId, showToast, uid]
  );

  const addOrUpdateProduct = useCallback(
    async (input: {
      id?: string;
      name: string;
      category: ProductCategory;
      unit: string;
      price: number;
      cost: number;
      stock: number;
      minStock: number;
      sku: string;
    }): Promise<boolean> => {
      if (!input.id && products.length >= capabilities.maxProducts) {
        showToast(
          `Hanggang ${capabilities.maxProducts} paninda lang sa Free plan. Mag-upgrade sa Plan Basic (₱49/buwan)!`
        );
        return false;
      }

      const nowMs = Date.now();
      const prodId = input.id || makeId('prod');
      const cleanName = input.name.trim().slice(0, 80);
      const cleanUnit = input.unit.trim().slice(0, 20) || 'piraso';
      const cleanSku = input.sku.trim().slice(0, 40);
      const safePrice = Math.max(0, Math.min(100000, Number(input.price) || 0));
      const safeCost = Math.max(0, Math.min(100000, Number(input.cost) || 0));
      const safeStock = Math.max(0, Math.min(100000, Math.round(Number(input.stock) || 0)));
      const safeMinStock = Math.max(0, Math.min(10000, Math.round(Number(input.minStock) || 0)));

      const newProduct: Product = {
        id: prodId,
        ownerId: uid || profile.ownerId,
        name: cleanName,
        category: input.category,
        unit: cleanUnit,
        price: safePrice,
        cost: safeCost,
        stock: safeStock,
        minStock: safeMinStock,
        sku: cleanSku,
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      };

      setProducts((prev) => {
        const idx = prev.findIndex((p) => p.id === prodId);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...newProduct, createdAtMs: prev[idx].createdAtMs };
          return copy;
        }
        return [newProduct, ...prev];
      });

      if (uid) {
        const path = `stores/${uid}/products/${prodId}`;
        try {
          if (input.id) {
            await updateDoc(doc(db, 'stores', uid, 'products', prodId), {
              name: cleanName,
              category: input.category,
              unit: cleanUnit,
              price: safePrice,
              cost: safeCost,
              stock: safeStock,
              minStock: safeMinStock,
              sku: cleanSku,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'stores', uid, 'products', prodId), {
              ownerId: uid,
              name: cleanName,
              category: input.category,
              unit: cleanUnit,
              price: safePrice,
              cost: safeCost,
              stock: safeStock,
              minStock: safeMinStock,
              sku: cleanSku,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
        }
      }
      showToast(input.id ? 'Na-update ang paninda.' : 'Naidagdag ang bagong paninda!');
      return true;
    },
    [capabilities.maxProducts, products.length, profile.ownerId, showToast, uid]
  );

  const bulkUpdateProducts = useCallback(
    async (
      updates: Array<{
        id: string;
        name: string;
        category: ProductCategory;
        unit: string;
        price: number;
        cost: number;
        stock: number;
        minStock: number;
        sku: string;
      }>
    ) => {
      if (updates.length === 0) return;
      const nowMs = Date.now();
      const sanitized = updates.map((u) => ({
        id: u.id,
        name: u.name.trim().slice(0, 80) || 'Paninda',
        category: u.category,
        unit: u.unit.trim().slice(0, 20) || 'piraso',
        price: Math.max(0, Math.min(100000, Number(u.price) || 0)),
        cost: Math.max(0, Math.min(100000, Number(u.cost) || 0)),
        stock: Math.max(0, Math.min(100000, Math.round(Number(u.stock) || 0))),
        minStock: Math.max(0, Math.min(10000, Math.round(Number(u.minStock) || 0))),
        sku: u.sku.trim().slice(0, 40),
      }));

      const mapById = new Map(sanitized.map((item) => [item.id, item]));
      setProducts((prev) =>
        prev.map((p) => {
          const patch = mapById.get(p.id);
          if (!patch) return p;
          return {
            ...p,
            ...patch,
            updatedAtMs: nowMs,
          };
        })
      );

      if (uid) {
        const path = `stores/${uid}/products`;
        try {
          const batch = writeBatch(db);
          sanitized.forEach((item) => {
            batch.update(doc(db, 'stores', uid, 'products', item.id), {
              name: item.name,
              category: item.category,
              unit: item.unit,
              price: item.price,
              cost: item.cost,
              stock: item.stock,
              minStock: item.minStock,
              sku: item.sku,
              updatedAt: serverTimestamp(),
            });
          });
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }

      showToast(`Na-update ang ${sanitized.length} paninda sa listahan!`);
    },
    [showToast, uid]
  );

  const adjustProductStock = useCallback(
    async (productId: string, delta: number) => {
      const target = products.find((p) => p.id === productId);
      if (!target) return;
      const nextStock = Math.max(0, Math.min(100000, target.stock + delta));
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, stock: nextStock, updatedAtMs: Date.now() } : p))
      );

      if (uid) {
        const path = `stores/${uid}/products/${productId}`;
        try {
          await updateDoc(doc(db, 'stores', uid, 'products', productId), {
            stock: nextStock,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
    },
    [products, uid]
  );

  const removeProduct = useCallback(
    async (productId: string) => {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      if (uid) {
        const path = `stores/${uid}/products/${productId}`;
        try {
          await deleteDoc(doc(db, 'stores', uid, 'products', productId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      }
      showToast('Natanggal ang paninda sa listahan.');
    },
    [showToast, uid]
  );

  const completePosCheckout = useCallback(
    async ({
      cart,
      paymentMethod,
      referenceNo,
      sukiId,
      expectedPayDate,
      signatureDataUrl,
    }: {
      cart: CartItem[];
      paymentMethod: PaymentMethod;
      referenceNo: string;
      sukiId?: string;
      expectedPayDate?: string;
      signatureDataUrl?: string;
    }): Promise<StoreTransaction> => {
      const nowMs = Date.now();
      const totalAmount = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
      const itemCount = cart.reduce((acc, item) => acc + item.quantity, 0);
      const summary = cart
        .map((i) => `${i.quantity}x ${i.product.name}`)
        .join(', ')
        .slice(0, 300);

      const selectedSuki = sukiId ? suki.find((s) => s.id === sukiId) : undefined;
      const methodLabel =
        paymentMethod === 'cash'
          ? 'Cash'
          : paymentMethod === 'gcash'
            ? 'GCash QR'
            : paymentMethod === 'maya'
              ? 'Maya QR'
              : 'Utang';

      const staffTag = activeStaff ? ` · ${activeStaff.name}` : '';
      const txId = makeId('tx');
      const newTx: StoreTransaction = {
        id: txId,
        ownerId: uid || profile.ownerId,
        txType: 'pos_sale',
        title: `Benta sa Counter (${methodLabel})`,
        paymentMethod,
        totalAmount,
        commissionEarned: 0,
        referenceNo: referenceNo.slice(0, 60),
        customerName: (selectedSuki?.name || `Walk-in Suki${staffTag}`).slice(0, 80),
        itemCount,
        itemsSummary: summary || 'Benta',
        createdAtMs: nowMs,
      };

      setProducts((prev) =>
        prev.map((p) => {
          const found = cart.find((c) => c.product.id === p.id);
          if (!found) return p;
          return { ...p, stock: Math.max(0, p.stock - found.quantity), updatedAtMs: nowMs };
        })
      );
      setTransactions((prev) => [newTx, ...prev]);

      let newUtangEntry: UtangEntry | null = null;
      let nextSukiBalance = 0;
      const safeExpectedPayDate = (expectedPayDate || selectedSuki?.dueDate || '')
        .trim()
        .slice(0, 30);
      const safeSignature = (signatureDataUrl || '').slice(0, 35000);
      if (paymentMethod === 'utang' && selectedSuki) {
        nextSukiBalance = Math.min(500000, selectedSuki.totalUtang + totalAmount);
        newUtangEntry = {
          id: makeId('utang'),
          ownerId: uid || profile.ownerId,
          sukiId: selectedSuki.id,
          sukiName: selectedSuki.name.slice(0, 80),
          entryType: 'utang',
          amount: totalAmount,
          paymentMethod: 'none',
          note: summary.slice(0, 200) || 'Utang sa tindahan',
          expectedPayDate: safeExpectedPayDate,
          signatureDataUrl: safeSignature,
          createdAtMs: nowMs,
        };
        setSuki((prev) =>
          prev.map((s) =>
            s.id === selectedSuki.id
              ? {
                  ...s,
                  totalUtang: nextSukiBalance,
                  dueDate: safeExpectedPayDate || s.dueDate,
                  updatedAtMs: nowMs,
                }
              : s
          )
        );
        setUtangEntries((prev) => [newUtangEntry!, ...prev]);
      }

      if (uid) {
        const batchPath = `stores/${uid}/transactions/${txId}`;
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'stores', uid, 'transactions', txId), {
            ownerId: uid,
            txType: newTx.txType,
            title: newTx.title.slice(0, 120),
            paymentMethod: newTx.paymentMethod,
            totalAmount: newTx.totalAmount,
            commissionEarned: 0,
            referenceNo: newTx.referenceNo,
            customerName: newTx.customerName,
            itemCount: newTx.itemCount,
            itemsSummary: newTx.itemsSummary,
            createdAt: serverTimestamp(),
          });

          cart.forEach((item) => {
            const nextStock = Math.max(0, item.product.stock - item.quantity);
            batch.update(doc(db, 'stores', uid, 'products', item.product.id), {
              stock: nextStock,
              updatedAt: serverTimestamp(),
            });
          });

          if (newUtangEntry && selectedSuki) {
            batch.update(doc(db, 'stores', uid, 'suki', selectedSuki.id), {
              totalUtang: nextSukiBalance,
              dueDate: safeExpectedPayDate || selectedSuki.dueDate,
              updatedAt: serverTimestamp(),
            });
            batch.set(doc(db, 'stores', uid, 'utangEntries', newUtangEntry.id), {
              ownerId: uid,
              sukiId: selectedSuki.id,
              sukiName: newUtangEntry.sukiName,
              entryType: 'utang',
              amount: newUtangEntry.amount,
              paymentMethod: 'none',
              note: newUtangEntry.note,
              expectedPayDate: safeExpectedPayDate,
              signatureDataUrl: safeSignature,
              createdAt: serverTimestamp(),
            });
          }

          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, batchPath);
        }
      }

      showToast(
        paymentMethod === 'utang' && selectedSuki
          ? `Nailista ang ₱${totalAmount.toFixed(2)} utang ni ${selectedSuki.name}.`
          : `Tapos ang benta! ₱${totalAmount.toFixed(2)} (${methodLabel}).`
      );
      return newTx;
    },
    [activeStaff, profile.ownerId, showToast, suki, uid]
  );

  const recordDigitalService = useCallback(
    async (params: {
      txType: 'eload' | 'bill_pay' | 'qr_cashin';
      title: string;
      paymentMethod: 'cash' | 'gcash' | 'maya';
      totalAmount: number;
      commissionEarned: number;
      referenceNo: string;
      customerName: string;
      itemsSummary: string;
    }): Promise<StoreTransaction> => {
      const txId = makeId('tx');
      const newTx: StoreTransaction = {
        id: txId,
        ownerId: uid || profile.ownerId,
        txType: params.txType,
        title: params.title.slice(0, 120),
        paymentMethod: params.paymentMethod,
        totalAmount: Math.max(0, params.totalAmount),
        commissionEarned: Math.max(0, params.commissionEarned),
        referenceNo: params.referenceNo.slice(0, 60),
        customerName: params.customerName.slice(0, 80),
        itemCount: 1,
        itemsSummary: params.itemsSummary.slice(0, 300),
        createdAtMs: Date.now(),
      };

      setTransactions((prev) => [newTx, ...prev]);

      if (uid) {
        const path = `stores/${uid}/transactions/${txId}`;
        try {
          await setDoc(doc(db, 'stores', uid, 'transactions', txId), {
            ownerId: uid,
            txType: newTx.txType,
            title: newTx.title,
            paymentMethod: newTx.paymentMethod,
            totalAmount: newTx.totalAmount,
            commissionEarned: newTx.commissionEarned,
            referenceNo: newTx.referenceNo,
            customerName: newTx.customerName,
            itemCount: 1,
            itemsSummary: newTx.itemsSummary,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }

      showToast(`Tagumpay! Kita mo: ₱${params.commissionEarned.toFixed(2)}.`);
      return newTx;
    },
    [profile.ownerId, showToast, uid]
  );

  const addExpense = useCallback(
    async (input: {
      title: string;
      category: ExpenseCategory;
      amount: number;
      paymentMethod: 'cash' | 'gcash' | 'maya';
      note: string;
    }) => {
      const expId = makeId('exp');
      const safeAmt = Math.max(1, Math.min(500000, Number(input.amount) || 0));
      const newExp: StoreExpense = {
        id: expId,
        ownerId: uid || profile.ownerId,
        title: input.title.trim().slice(0, 100),
        category: input.category,
        amount: safeAmt,
        paymentMethod: input.paymentMethod,
        note: input.note.trim().slice(0, 200),
        createdAtMs: Date.now(),
      };
      setExpenses((prev) => [newExp, ...prev]);

      if (uid) {
        const path = `stores/${uid}/expenses/${expId}`;
        try {
          await setDoc(doc(db, 'stores', uid, 'expenses', expId), {
            ownerId: uid,
            title: newExp.title,
            category: newExp.category,
            amount: newExp.amount,
            paymentMethod: newExp.paymentMethod,
            note: newExp.note,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }
      showToast(`Nailista ang gastos: ₱${safeAmt.toFixed(2)}.`);
    },
    [profile.ownerId, showToast, uid]
  );

  const removeExpense = useCallback(
    async (expenseId: string) => {
      setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
      if (uid) {
        const path = `stores/${uid}/expenses/${expenseId}`;
        try {
          await deleteDoc(doc(db, 'stores', uid, 'expenses', expenseId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      }
      showToast('Natanggal ang gastos.');
    },
    [showToast, uid]
  );

  const addStaffMember = useCallback(
    async (input: { name: string; role: StaffRole; pinCode: string }) => {
      const staffId = makeId('staff');
      const nowMs = Date.now();
      const cleanPin = (input.pinCode.replace(/\D/g, '') || '1234').slice(0, 6).padEnd(4, '0');
      const member: StaffAccount = {
        id: staffId,
        ownerId: uid || profile.ownerId,
        name: input.name.trim().slice(0, 80),
        role: input.role,
        pinCode: cleanPin,
        active: true,
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      };
      setStaff((prev) => [...prev, member]);

      if (uid) {
        const path = `stores/${uid}/staff/${staffId}`;
        try {
          await setDoc(doc(db, 'stores', uid, 'staff', staffId), {
            ownerId: uid,
            name: member.name,
            role: member.role,
            pinCode: member.pinCode,
            active: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }
      showToast(`Naidagdag si ${member.name} (${member.role}).`);
    },
    [profile.ownerId, showToast, uid]
  );

  const toggleStaffActive = useCallback(
    async (staffId: string) => {
      const target = staff.find((s) => s.id === staffId);
      if (!target) return;
      const nextActive = !target.active;
      setStaff((prev) =>
        prev.map((s) => (s.id === staffId ? { ...s, active: nextActive, updatedAtMs: Date.now() } : s))
      );
      if (uid) {
        const path = `stores/${uid}/staff/${staffId}`;
        try {
          await updateDoc(doc(db, 'stores', uid, 'staff', staffId), {
            active: nextActive,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
    },
    [staff, uid]
  );

  const removeStaffMember = useCallback(
    async (staffId: string) => {
      setStaff((prev) => prev.filter((s) => s.id !== staffId));
      if (uid) {
        const path = `stores/${uid}/staff/${staffId}`;
        try {
          await deleteDoc(doc(db, 'stores', uid, 'staff', staffId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      }
      showToast('Natanggal ang staff account.');
    },
    [showToast, uid]
  );

  const addSukiCustomer = useCallback(
    async (input: {
      name: string;
      phone: string;
      addressNote: string;
      creditLimit: number;
      dueDate: string;
    }) => {
      const sukiId = makeId('suki');
      const nowMs = Date.now();
      const newCustomer: SukiCustomer = {
        id: sukiId,
        ownerId: uid || profile.ownerId,
        name: input.name.trim().slice(0, 80),
        phone: input.phone.trim().slice(0, 25),
        addressNote: input.addressNote.trim().slice(0, 120),
        totalUtang: 0,
        creditLimit: Math.max(0, Math.min(500000, Number(input.creditLimit) || 500)),
        dueDate: input.dueDate.slice(0, 30),
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      };

      setSuki((prev) => [newCustomer, ...prev]);

      if (uid) {
        const path = `stores/${uid}/suki/${sukiId}`;
        try {
          await setDoc(doc(db, 'stores', uid, 'suki', sukiId), {
            ownerId: uid,
            name: newCustomer.name,
            phone: newCustomer.phone,
            addressNote: newCustomer.addressNote,
            totalUtang: 0,
            creditLimit: newCustomer.creditLimit,
            dueDate: newCustomer.dueDate,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }

      showToast(`Naidagdag si ${newCustomer.name} sa listahan ng suki.`);
    },
    [profile.ownerId, showToast, uid]
  );

  const recordUtangOrBayad = useCallback(
    async ({
      sukiId,
      entryType,
      amount,
      paymentMethod,
      note,
      expectedPayDate,
      signatureDataUrl,
    }: {
      sukiId: string;
      entryType: 'utang' | 'bayad';
      amount: number;
      paymentMethod: 'cash' | 'gcash' | 'maya' | 'none';
      note: string;
      expectedPayDate?: string;
      signatureDataUrl?: string;
    }) => {
      const target = suki.find((s) => s.id === sukiId);
      if (!target || amount <= 0) return;

      const nowMs = Date.now();
      const safeAmount = Math.min(500000, Math.max(1, amount));
      const nextBalance =
        entryType === 'utang'
          ? Math.min(500000, target.totalUtang + safeAmount)
          : Math.max(0, target.totalUtang - safeAmount);

      const safeExpectedPayDate =
        entryType === 'utang'
          ? (expectedPayDate || target.dueDate || '').trim().slice(0, 30)
          : '';
      const safeSignature =
        entryType === 'utang' ? (signatureDataUrl || '').slice(0, 35000) : '';

      const entryId = makeId('utang');
      const newEntry: UtangEntry = {
        id: entryId,
        ownerId: uid || profile.ownerId,
        sukiId: target.id,
        sukiName: target.name.slice(0, 80),
        entryType,
        amount: safeAmount,
        paymentMethod,
        note: (note.trim() || (entryType === 'utang' ? 'Dagdag utang' : 'Bayad ng utang')).slice(0, 200),
        expectedPayDate: safeExpectedPayDate,
        signatureDataUrl: safeSignature,
        createdAtMs: nowMs,
      };

      setSuki((prev) =>
        prev.map((s) =>
          s.id === sukiId
            ? {
                ...s,
                totalUtang: nextBalance,
                dueDate: nextBalance === 0 ? '' : safeExpectedPayDate || s.dueDate,
                updatedAtMs: nowMs,
              }
            : s
        )
      );
      setUtangEntries((prev) => [newEntry, ...prev]);

      let bayadTx: StoreTransaction | null = null;
      if (entryType === 'bayad') {
        const txMethod = paymentMethod === 'none' ? 'cash' : paymentMethod;
        bayadTx = {
          id: makeId('tx'),
          ownerId: uid || profile.ownerId,
          txType: 'utang_bayad',
          title: `Bayad Utang: ${target.name}`.slice(0, 120),
          paymentMethod: txMethod,
          totalAmount: safeAmount,
          commissionEarned: 0,
          referenceNo: `UB-${Date.now().toString().slice(-6)}`,
          customerName: target.name.slice(0, 80),
          itemCount: 1,
          itemsSummary: newEntry.note.slice(0, 300),
          createdAtMs: nowMs,
        };
        setTransactions((prev) => [bayadTx!, ...prev]);
      }

      if (uid) {
        const path = `stores/${uid}/utangEntries/${entryId}`;
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'stores', uid, 'suki', sukiId), {
            totalUtang: nextBalance,
            dueDate: nextBalance === 0 ? '' : safeExpectedPayDate || target.dueDate,
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'stores', uid, 'utangEntries', entryId), {
            ownerId: uid,
            sukiId: target.id,
            sukiName: newEntry.sukiName,
            entryType,
            amount: safeAmount,
            paymentMethod,
            note: newEntry.note,
            expectedPayDate: safeExpectedPayDate,
            signatureDataUrl: safeSignature,
            createdAt: serverTimestamp(),
          });
          if (bayadTx) {
            batch.set(doc(db, 'stores', uid, 'transactions', bayadTx.id), {
              ownerId: uid,
              txType: bayadTx.txType,
              title: bayadTx.title,
              paymentMethod: bayadTx.paymentMethod,
              totalAmount: bayadTx.totalAmount,
              commissionEarned: 0,
              referenceNo: bayadTx.referenceNo,
              customerName: bayadTx.customerName,
              itemCount: 1,
              itemsSummary: bayadTx.itemsSummary,
              createdAt: serverTimestamp(),
            });
          }
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, path);
        }
      }

      showToast(
        entryType === 'utang'
          ? `Nadagdagan ang utang ni ${target.name} ng ₱${safeAmount.toFixed(2)}.`
          : `Natanggap ang ₱${safeAmount.toFixed(2)} bayad ni ${target.name}!`
      );
    },
    [profile.ownerId, showToast, suki, uid]
  );

  const placeRestockOrder = useCallback(
    async (params: {
      supplierName: string;
      itemsSummary: string;
      totalCost: number;
      itemCount: number;
      paymentMethod: 'cod' | 'gcash';
      deliveryWindow: string;
      restockCodes: string[];
    }) => {
      const orderId = makeId('restock');
      const nowMs = Date.now();
      const codes = params.restockCodes.slice(0, 25);
      const newOrder: RestockOrder = {
        id: orderId,
        ownerId: uid || profile.ownerId,
        supplierName: params.supplierName.slice(0, 80),
        itemsSummary: params.itemsSummary.slice(0, 400),
        totalCost: Math.max(0, params.totalCost),
        itemCount: Math.max(1, params.itemCount),
        paymentMethod: params.paymentMethod,
        status: 'Naka-order',
        deliveryWindow: params.deliveryWindow.slice(0, 60),
        restockCodes: codes.length > 0 ? codes : ['general:1'],
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      };

      setRestockOrders((prev) => [newOrder, ...prev]);

      if (uid) {
        const path = `stores/${uid}/restockOrders/${orderId}`;
        try {
          await setDoc(doc(db, 'stores', uid, 'restockOrders', orderId), {
            ownerId: uid,
            supplierName: newOrder.supplierName,
            itemsSummary: newOrder.itemsSummary,
            totalCost: newOrder.totalCost,
            itemCount: newOrder.itemCount,
            paymentMethod: newOrder.paymentMethod,
            status: 'Naka-order',
            deliveryWindow: newOrder.deliveryWindow,
            restockCodes: newOrder.restockCodes,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }

      showToast('Naipadala na ang restock order sa bodega!');
    },
    [profile.ownerId, showToast, uid]
  );

  const advanceRestockOrder = useCallback(
    async (orderId: string, nextStatus: RestockStatus) => {
      const target = restockOrders.find((o) => o.id === orderId);
      if (!target || target.status === 'Natanggap na') return;

      const nowMs = Date.now();
      setRestockOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus, updatedAtMs: nowMs } : o))
      );

      const increments: Record<string, number> = {};
      if (nextStatus === 'Natanggap na') {
        target.restockCodes.forEach((code) => {
          const [pid, qtyStr] = code.split(':');
          const qty = Number(qtyStr);
          if (pid && qty > 0) {
            increments[pid] = (increments[pid] || 0) + qty;
          }
        });
        setProducts((prev) =>
          prev.map((p) =>
            increments[p.id] ? { ...p, stock: p.stock + increments[p.id], updatedAtMs: nowMs } : p
          )
        );
      }

      if (uid) {
        const path = `stores/${uid}/restockOrders/${orderId}`;
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'stores', uid, 'restockOrders', orderId), {
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });

          if (nextStatus === 'Natanggap na') {
            Object.entries(increments).forEach(([pid, qty]) => {
              const prod = products.find((p) => p.id === pid);
              if (prod) {
                batch.update(doc(db, 'stores', uid, 'products', pid), {
                  stock: Math.min(100000, prod.stock + qty),
                  updatedAt: serverTimestamp(),
                });
              }
            });
          }

          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }

      showToast(
        nextStatus === 'Natanggap na'
          ? 'Natanggap ang delivery! Nadagdagan na ang stock sa imbentaryo.'
          : `Na-update ang order: ${nextStatus}`
      );
    },
    [products, restockOrders, showToast, uid]
  );

  const subscribeToPlan = useCallback(
    async (
      planId: SubscriptionPlanId,
      method: SubscriptionMethod,
      durationMonths: BillingCycleMonths = 1
    ) => {
      const nowMs = Date.now();
      const fee = planFeeFor(planId);
      const safeMonths: BillingCycleMonths = [1, 3, 6, 12].includes(durationMonths)
        ? durationMonths
        : 1;
      const nextDate = computeNextBillingDate(nowMs, safeMonths);

      if (planId === 'Free') {
        const freeNextDate = computeNextBillingDate(nowMs, 1);
        setProfile((prev) => ({
          ...prev,
          subscriptionStatus: 'free',
          subscriptionPlan: 'Free',
          monthlyFee: 0,
          subscriptionPaymentMethod: 'none',
          nextBillingDate: freeNextDate,
          updatedAtMs: nowMs,
        }));
        if (uid) {
          const path = `stores/${uid}`;
          try {
            await updateDoc(doc(db, 'stores', uid), {
              subscriptionStatus: 'free',
              subscriptionPlan: 'Free',
              monthlyFee: 0,
              subscriptionPaymentMethod: 'none',
              nextBillingDate: freeNextDate,
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, path);
          }
        }
        showToast('Lumipat sa Free Plan (₱0/buwan).');
        return;
      }

      const totalAmount = fee * safeMonths;
      const paidMethod: 'gcash' | 'maya' | 'play_store' =
        method === 'none' ? 'gcash' : method;
      const cycleText = safeMonths === 12 ? '1 Taon' : `${safeMonths} Buwan`;
      const periodLabel = `${cycleText} (hanggang ${nextDate})`;
      const payId = makeId('sub');
      const refNo = `SP${totalAmount}-${Date.now().toString().slice(-6)}`;

      const payment: SubscriptionPayment = {
        id: payId,
        ownerId: uid || profile.ownerId,
        planName: planId,
        durationMonths: safeMonths,
        amount: totalAmount,
        method: paidMethod,
        referenceNo: refNo,
        periodLabel,
        createdAtMs: nowMs,
      };

      setProfile((prev) => ({
        ...prev,
        subscriptionStatus: 'active',
        subscriptionPlan: planId,
        monthlyFee: fee,
        subscriptionPaymentMethod: paidMethod,
        nextBillingDate: nextDate,
        updatedAtMs: nowMs,
      }));
      setSubscriptionPayments((prev) => [payment, ...prev]);

      if (uid) {
        const path = `stores/${uid}/subscriptionPayments/${payId}`;
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'stores', uid), {
            subscriptionStatus: 'active',
            subscriptionPlan: planId,
            monthlyFee: fee,
            subscriptionPaymentMethod: paidMethod,
            nextBillingDate: nextDate,
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'stores', uid, 'subscriptionPayments', payId), {
            ownerId: uid,
            planName: planId,
            durationMonths: safeMonths,
            amount: totalAmount,
            method: paidMethod,
            referenceNo: refNo,
            periodLabel,
            createdAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, path);
        }
      }

      showToast(`Aktibo na ang ${planId} Plan (${cycleText} · ₱${totalAmount.toLocaleString('en-PH')})!`);
    },
    [profile.ownerId, showToast, uid]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      user,
      authReady,
      cloudSynced,
      toastMessage,
      showToast,
      profile,
      capabilities,
      products,
      suki,
      utangEntries,
      transactions,
      expenses,
      staff,
      activeStaff,
      setActiveStaffId,
      restockOrders,
      subscriptionPayments,
      openSubscriptionModalSignal,
      requestOpenSubscriptionModal,
      connectGoogleCloud,
      connectFacebookCloud,
      disconnectGoogleCloud,
      updateStoreProfile,
      loadBusinessPresets,
      addOrUpdateProduct,
      bulkUpdateProducts,
      adjustProductStock,
      removeProduct,
      completePosCheckout,
      recordDigitalService,
      addExpense,
      removeExpense,
      addStaffMember,
      toggleStaffActive,
      removeStaffMember,
      addSukiCustomer,
      recordUtangOrBayad,
      placeRestockOrder,
      advanceRestockOrder,
      subscribeToPlan,
    }),
    [
      activeStaff,
      addExpense,
      addOrUpdateProduct,
      addStaffMember,
      addSukiCustomer,
      adjustProductStock,
      advanceRestockOrder,
      authReady,
      bulkUpdateProducts,
      capabilities,
      cloudSynced,
      completePosCheckout,
      connectFacebookCloud,
      connectGoogleCloud,
      disconnectGoogleCloud,
      expenses,
      loadBusinessPresets,
      openSubscriptionModalSignal,
      placeRestockOrder,
      products,
      profile,
      recordDigitalService,
      recordUtangOrBayad,
      removeExpense,
      removeProduct,
      removeStaffMember,
      requestOpenSubscriptionModal,
      restockOrders,
      showToast,
      staff,
      subscribeToPlan,
      subscriptionPayments,
      suki,
      toastMessage,
      toggleStaffActive,
      transactions,
      updateStoreProfile,
      user,
      utangEntries,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
