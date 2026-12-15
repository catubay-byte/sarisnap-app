import React, { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  CreditCard,
  LogOut,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  BILLING_CYCLES,
  computeNextBillingDate,
  SUBSCRIPTION_PLANS,
} from '../data/starterStore';
import { useStore } from '../context/StoreContext';
import {
  BillingCycleMonths,
  BIR_TAX_REGIMES,
  BirTaxRegime,
  BUSINESS_TYPE_GROUPS,
  BusinessType,
  BusinessTypeGroup,
  getBusinessCategoryLabel,
  StaffRole,
  SubscriptionMethod,
  SubscriptionPlanId,
} from '../types/sukipay';
import { PlanUpgradePrompt } from './PlanUpgradePrompt';
import { PWAInstallButton } from './PWAInstallButton';

interface TindahanModalProps {
  open: boolean;
  onClose: () => void;
}

export const TindahanModal: React.FC<TindahanModalProps> = ({ open, onClose }) => {
  const {
    user,
    cloudSynced,
    profile,
    capabilities,
    staff,
    subscriptionPayments,
    connectGoogleCloud,
    connectFacebookCloud,
    disconnectGoogleCloud,
    updateStoreProfile,
    loadBusinessPresets,
    subscribeToPlan,
    addStaffMember,
    toggleStaffActive,
    removeStaffMember,
  } = useStore();

  const [storeName, setStoreName] = useState(profile.storeName);
  const [ownerName, setOwnerName] = useState(profile.ownerName);
  const [businessType, setBusinessType] = useState<BusinessType>(
    profile.businessType || 'Sari-Sari Store'
  );
  const [selectedStoreGroup, setSelectedStoreGroup] = useState<'all' | BusinessTypeGroup['id']>('all');
  const [tin, setTin] = useState(profile.tin || '');
  const [birTaxRegime, setBirTaxRegime] = useState<BirTaxRegime>(
    profile.birTaxRegime || 'Non-VAT (3% Percentage Tax)'
  );
  const [gcashNumber, setGcashNumber] = useState(profile.gcashNumber);
  const [mayaNumber, setMayaNumber] = useState(profile.mayaNumber);
  const [barangay, setBarangay] = useState(profile.barangay);

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId>(profile.subscriptionPlan);
  const [billingMonths, setBillingMonths] = useState<BillingCycleMonths>(1);
  const [subMethod, setSubMethod] = useState<Exclude<SubscriptionMethod, 'none'>>('gcash');
  const [imgFailed, setImgFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  // Staff form state (Premium)
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('Kahera');
  const [staffPin, setStaffPin] = useState('1234');

  useEffect(() => {
    if (open) {
      setStoreName(profile.storeName);
      setOwnerName(profile.ownerName);
      setBusinessType(profile.businessType || 'Sari-Sari Store');
      setSelectedStoreGroup('all');
      setTin(profile.tin || '');
      setBirTaxRegime(profile.birTaxRegime || 'Non-VAT (3% Percentage Tax)');
      setGcashNumber(profile.gcashNumber);
      setMayaNumber(profile.mayaNumber);
      setBarangay(profile.barangay);
      setSelectedPlan(profile.subscriptionPlan);
    }
  }, [
    open,
    profile.storeName,
    profile.ownerName,
    profile.businessType,
    profile.tin,
    profile.birTaxRegime,
    profile.gcashNumber,
    profile.mayaNumber,
    profile.barangay,
    profile.subscriptionPlan,
  ]);

  if (!open) return null;

  const chosenPlanObj = SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlan)!;
  const activeCycle = BILLING_CYCLES.find((c) => c.months === billingMonths) || BILLING_CYCLES[0];
  const totalDue = chosenPlanObj.price * billingMonths;
  const previewNextDate = computeNextBillingDate(Date.now(), billingMonths);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateStoreProfile({
        storeName,
        ownerName,
        businessType,
        tin,
        birTaxRegime,
        gcashNumber,
        mayaNumber,
        barangay,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) return;
    await addStaffMember({
      name: staffName,
      role: staffRole,
      pinCode: staffPin,
    });
    setStaffName('');
    setStaffPin('1234');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-slate-50 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="SariSnap"
              className="w-10 h-10 rounded-xl object-cover shrink-0 shadow-xs"
            />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Aking Tindahan, Staff at Subscription
              </h2>
              <p className="text-xs text-slate-500">
                {profile.storeName} · Plan: {profile.subscriptionPlan} (₱{profile.monthlyFee}/buwan)
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Isara"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Storefront Visual + Play Store / PWA Download */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="relative h-36 bg-slate-100">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/sari_sari_storefront_1797308294320.jpg"
                  alt="Tindahan counter sa Pilipinas"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-r from-emerald-600 to-emerald-800 flex items-center justify-center text-white font-bold">
                  SariSnap — Para sa Tindahang Pinoy
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-end p-4">
                <p className="text-xs sm:text-sm font-semibold text-white">
                  Para sa Sari-Sari, Mini Grocery, Restaurant, Pharmacy, RTW, Ukay-Ukay, Flower Shop, Palengke at iba pa
                </p>
              </div>
            </div>
            <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="SariSnap app icon"
                  className="w-12 h-12 rounded-2xl object-cover shrink-0 shadow-xs"
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">I-download ang SariSnap App</p>
                  <p className="text-xs text-slate-500">
                    Play Store Package: <span className="font-mono">ph.sarisnap.tindahan</span> · Offline Ready
                  </p>
                </div>
              </div>
              <PWAInstallButton />
            </div>
          </div>

          {/* 4-Tier Monthly Subscription Plans */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-emerald-700">Buwanang Subscription ng SariSnap</p>
                <h3 className="text-lg font-bold text-slate-900">
                  Piliin ang Plan para sa Iyong Tindahan
                </h3>
                <p className="text-xs text-slate-500">
                  Plan ngayon: <strong className="text-slate-900">{profile.subscriptionPlan}</strong> (₱
                  {profile.monthlyFee}/buwan) · Susunod na bayad:{' '}
                  <span className="font-mono">{profile.nextBillingDate}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SUBSCRIPTION_PLANS.map((plan) => {
                const isSelected = selectedPlan === plan.id;
                const isCurrent = profile.subscriptionPlan === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedPlan(plan.id)}
                    className={`text-left rounded-2xl border p-4 transition-all flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/40 ring-1 ring-emerald-600'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="text-sm font-bold text-slate-900">{plan.name}</h4>
                        <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                          {plan.price === 0 ? 'Libre' : `₱${plan.price}/buwan`}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {isCurrent ? 'Plan mo ngayon' : plan.tagline}
                      </p>

                      <ul className="mt-3 space-y-1.5">
                        {plan.features.map((feat) => (
                          <li key={feat} className="text-xs text-slate-700 flex items-start gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </button>
                );
              })}
            </div>

            {chosenPlanObj.price > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-700">
                      Gaano Katagal ang Subscription?
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                      Bisa hanggang {previewNextDate}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {BILLING_CYCLES.map((cycle) => {
                      const active = billingMonths === cycle.months;
                      const cycleTotal = chosenPlanObj.price * cycle.months;
                      return (
                        <button
                          key={cycle.months}
                          type="button"
                          onClick={() => setBillingMonths(cycle.months)}
                          className={`min-h-[56px] rounded-xl border px-3 py-2 text-left transition-colors flex flex-col justify-between ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <span className="text-xs font-semibold">{cycle.shortLabel}</span>
                          <span
                            className={`font-mono text-sm font-bold tabular-nums ${
                              active ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            ₱{cycleTotal.toLocaleString('en-PH')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700 font-mono tabular-nums">
                    Paraan ng Pagbabayad (Kabuuang Bayad: ₱{totalDue.toLocaleString('en-PH')})
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'gcash' as const, label: 'GCash' },
                      { id: 'maya' as const, label: 'Maya' },
                      { id: 'play_store' as const, label: 'Play Store' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSubMethod(opt.id)}
                        className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-colors ${
                          subMethod === opt.id
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                void subscribeToPlan(
                  selectedPlan,
                  chosenPlanObj.price === 0 ? 'none' : subMethod,
                  billingMonths
                )
              }
              className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2"
            >
              <CreditCard className="w-4 h-4" />
              <span>
                {chosenPlanObj.price === 0
                  ? 'Lumipat sa Free Plan (₱0)'
                  : `I-activate ang ${chosenPlanObj.name} — ${activeCycle.shortLabel} (₱${totalDue.toLocaleString('en-PH')})`}
              </span>
            </button>

            {subscriptionPayments.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <p className="text-xs font-semibold text-slate-700">Mga Resibo ng Subscription</p>
                {subscriptionPayments.slice(0, 4).map((pay) => (
                  <div
                    key={pay.id}
                    className="flex items-center justify-between gap-2 text-xs text-slate-600 font-mono tabular-nums"
                  >
                    <span className="truncate">
                      {pay.planName} · {pay.periodLabel} · {pay.method.toUpperCase()} · {pay.referenceNo}
                    </span>
                    <span className="font-bold text-slate-900 shrink-0">
                      ₱{pay.amount.toLocaleString('en-PH')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Multiple Staff Accounts (Premium ₱129) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Mga Staff at Kahera ng Tindahan
                  </h3>
                  <p className="text-xs text-slate-500">
                    Para makita kung sinong kahera ang nagbenta sa counter (Premium Plan).
                  </p>
                </div>
              </div>
            </div>

            {!capabilities.hasStaffAccounts ? (
              <PlanUpgradePrompt
                requiredPlan="Premium"
                featureTitle="Maraming Staff Accounts"
                description="Magdagdag ng maraming kahera o bantay na may sariling PIN para sa mas maayos na pagbabantay ng benta."
              />
            ) : (
              <>
                <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl px-3">
                  {staff.map((member) => (
                    <div key={member.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{member.name}</p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {member.role} · PIN: {member.pinCode} ·{' '}
                          {member.active ? 'Aktibo' : 'Naka-off'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void toggleStaffActive(member.id)}
                          className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {member.active ? 'I-off' : 'I-on'}
                        </button>
                        {staff.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Tanggalin si ${member.name}`}
                            onClick={() => void removeStaffMember(member.id)}
                            className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={(e) => void handleAddStaff(e)} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    required
                    value={staffName}
                    onChange={(e) => setStaffName(e.target.value)}
                    placeholder="Pangalan ng staff..."
                    className="sm:col-span-5 min-h-[42px] rounded-xl border border-slate-300 px-3 text-xs"
                  />
                  <select
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value as StaffRole)}
                    className="sm:col-span-3 min-h-[42px] rounded-xl border border-slate-300 bg-white px-2 text-xs"
                  >
                    <option value="Kahera">Kahera</option>
                    <option value="Bantay">Bantay</option>
                    <option value="Tagapamahala">Tagapamahala</option>
                  </select>
                  <input
                    required
                    maxLength={6}
                    value={staffPin}
                    onChange={(e) => setStaffPin(e.target.value)}
                    placeholder="PIN"
                    className="sm:col-span-2 min-h-[42px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs text-center"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 min-h-[42px] rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 inline-flex items-center justify-center gap-1"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Dagdag</span>
                  </button>
                </form>
              </>
            )}
          </div>

          {/* Cloud Backup / Google & Facebook Sign Up */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                {user ? (
                  <Cloud className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <CloudOff className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {user ? 'Nakakonekta sa Cloud Account' : 'Mag-sign up o Mag-sign in para sa Cloud Backup'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {user
                      ? `${user.displayName || user.email || 'Store Owner'} · ${
                          user.providerData?.[0]?.providerId === 'facebook.com' ? 'Facebook' : 'Google'
                        } · ${cloudSynced ? 'Naka-sync sa Firebase' : 'Nagsi-sync...'}`
                      : 'Naka-save sa phone ang data. Mag-sign up gamit ang Google o Facebook para hindi mawala ang rekord.'}
                  </p>
                </div>
              </div>

              {user && (
                <button
                  type="button"
                  onClick={() => void disconnectGoogleCloud()}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Mag-sign out</span>
                </button>
              )}
            </div>

            {!user && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void connectGoogleCloud()}
                  className="min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50 inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Magpatuloy gamit ang Google</span>
                </button>
                <button
                  type="button"
                  onClick={() => void connectFacebookCloud()}
                  className="min-h-[46px] px-4 rounded-xl bg-[#1877F2] text-white text-xs font-bold hover:bg-[#166FE5] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <svg
                    className="w-4 h-4 fill-current shrink-0"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                  <span>Magpatuloy gamit ang Facebook</span>
                </button>
              </div>
            )}
          </div>

          {/* Store & BIR Business Profile Settings */}
          <form
            onSubmit={(e) => void handleSaveProfile(e)}
            className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Detalye ng Negosyo, BIR Info at E-Wallet
                </h3>
                <p className="text-xs text-slate-500">
                  Ginagamit ito sa mga resibo at BIR Tax Sales Reports
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadBusinessPresets(businessType)}
                className="min-h-[36px] px-3 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                + Magdagdag ng Sample Items ({businessType})
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pangalan ng Tindahan / Negosyo
                </label>
                <input
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kategorya ng Tindahan
                </label>
                <select
                  value={selectedStoreGroup}
                  onChange={(e) => {
                    const nextGroup = e.target.value as 'all' | BusinessTypeGroup['id'];
                    setSelectedStoreGroup(nextGroup);
                    if (nextGroup !== 'all') {
                      const foundGroup = BUSINESS_TYPE_GROUPS.find((g) => g.id === nextGroup);
                      if (foundGroup && !foundGroup.options.includes(businessType)) {
                        setBusinessType(foundGroup.options[0]);
                      }
                    }
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="all">Lahat ng Kategorya</option>
                  {BUSINESS_TYPE_GROUPS.map((group, idx) => (
                    <option key={group.id} value={group.id}>
                      {idx + 1}. {group.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Uri ng Negosyo ({getBusinessCategoryLabel(businessType)})
                </label>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value as BusinessType)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  {selectedStoreGroup === 'all'
                    ? BUSINESS_TYPE_GROUPS.map((group) => (
                        <optgroup key={group.id} label={group.label}>
                          {group.options.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </optgroup>
                      ))
                    : BUSINESS_TYPE_GROUPS.filter((g) => g.id === selectedStoreGroup).flatMap(
                        (group) =>
                          group.options.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))
                      )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pangalan ng May-ari / Taxpayer
                </label>
                <input
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Barangay / Address ng Negosyo
                </label>
                <input
                  value={barangay}
                  onChange={(e) => setBarangay(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  BIR TIN (Opsyonal)
                </label>
                <input
                  value={tin}
                  onChange={(e) => setTin(e.target.value)}
                  placeholder="hal. 123-456-789-000"
                  maxLength={30}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  BIR Tax Classification
                </label>
                <select
                  value={birTaxRegime}
                  onChange={(e) => setBirTaxRegime(e.target.value as BirTaxRegime)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  {BIR_TAX_REGIMES.map((regime) => (
                    <option key={regime} value={regime}>
                      {regime}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Numero sa GCash
                </label>
                <input
                  value={gcashNumber}
                  onChange={(e) => setGcashNumber(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Numero sa Maya
                </label>
                <input
                  value={mayaNumber}
                  onChange={(e) => setMayaNumber(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 font-mono text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[44px] rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition-colors"
            >
              {saving ? 'Sine-save...' : 'I-save ang Detalye ng Negosyo'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
