import React from 'react';
import { Lock, ArrowUpRight } from 'lucide-react';
import { SUBSCRIPTION_PLANS } from '../data/starterStore';
import { useStore } from '../context/StoreContext';
import { SubscriptionPlanId } from '../types/sukipay';

interface PlanUpgradePromptProps {
  requiredPlan: Exclude<SubscriptionPlanId, 'Free'>;
  featureTitle: string;
  description: string;
}

export const PlanUpgradePrompt: React.FC<PlanUpgradePromptProps> = ({
  requiredPlan,
  featureTitle,
  description,
}) => {
  const { profile, requestOpenSubscriptionModal } = useStore();
  const plan = SUBSCRIPTION_PLANS.find((p) => p.id === requiredPlan)!;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 text-center max-w-xl mx-auto">
      <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto text-emerald-700">
        <Lock className="w-5 h-5" />
      </div>
      <p className="mt-3 text-xs font-semibold text-slate-500">
        Plan Ngayon: {profile.subscriptionPlan} (₱{profile.monthlyFee}/buwan)
      </p>
      <h3 className="mt-1 text-lg font-bold text-slate-900">{featureTitle}</h3>
      <p className="mt-2 text-sm text-slate-600 leading-relaxed">{description}</p>

      <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 p-4 text-left space-y-1.5">
        <p className="text-xs font-bold text-slate-900">
          Kasama sa {plan.name} (₱{plan.price}/buwan):
        </p>
        {plan.features.map((feat) => (
          <p key={feat} className="text-xs text-slate-700">
            · {feat}
          </p>
        ))}
      </div>

      <button
        type="button"
        onClick={requestOpenSubscriptionModal}
        className="mt-5 min-h-[48px] w-full sm:w-auto px-6 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition-colors inline-flex items-center justify-center gap-2"
      >
        <span>Mag-upgrade sa {plan.name} (₱{plan.price}/buwan)</span>
        <ArrowUpRight className="w-4 h-4" />
      </button>
    </div>
  );
};
