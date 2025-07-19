
import * as React from 'react';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { AppState, AppAction } from '../../state/types';
import { SUBSCRIPTION_PERIOD_SELECT_OPTIONS } from '../../constants';

interface SubscriptionInputsProps {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

export const SubscriptionInputs: React.FC<SubscriptionInputsProps> = React.memo(({ state, dispatch }) => {
  const {
    subscriptionPricingDriver,
    globalTargetGM,
    subscriptionTargetPaybackMonths,
    subscriptionPeriodMonths,
    subscriptionMaterialDiscountPercentage,
    subscriptionSellingPriceDiscount,
    subscriptionReferralFeePercentage,
  } = state;

  const handleNumericChange = (key: keyof AppState, event: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'SET_STATE_VALUE', payload: { key, value: parseFloat(event.target.value) || 0 } });
  };
  
  const handleSelectChange = (key: keyof AppState, event: React.ChangeEvent<HTMLSelectElement>) => {
    const isNumeric = ['subscriptionPeriodMonths'].includes(key);
    dispatch({ type: 'SET_STATE_VALUE', payload: { key, value: isNumeric ? parseInt(event.target.value, 10) : event.target.value } });
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4 pt-2">
      <Select label="Pricing Driver" options={[{value: 'payback', label: 'Target Payback'}, {value: 'gm', label: 'Target GM'}]} value={subscriptionPricingDriver} onChange={e => handleSelectChange('subscriptionPricingDriver', e)} helperText="Price based on payback period or global target gross margin." />
      {subscriptionPricingDriver === 'gm' ? 
        (
          <div>
            <label className="block text-sm font-medium mb-1.5 text-[color:var(--theme-text-secondary)]">Target GM (%)</label>
            <div className="p-2 border border-[color:var(--theme-border-input)] rounded-md bg-[color:var(--theme-bg-card-secondary)] h-[42px] flex items-center">
                  <p className="text-sm font-medium">{globalTargetGM}%</p>
            </div>
            <p className="mt-1 text-xs text-[color:var(--theme-text-tertiary)]">Using Global Target GM.</p>
          </div>
        ) :
        <Input label="Target Payback (Months)" type="number" value={subscriptionTargetPaybackMonths} onChange={e => handleNumericChange('subscriptionTargetPaybackMonths', e)} helperText="Months to recoup upfront hardware & setup costs." />
      }
      <Select label="Period" options={SUBSCRIPTION_PERIOD_SELECT_OPTIONS} value={subscriptionPeriodMonths} onChange={e => handleSelectChange('subscriptionPeriodMonths', e)} helperText="Length of the subscription contract." />
      <Input label="Material Discount (%)" type="number" value={subscriptionMaterialDiscountPercentage} onChange={e => handleNumericChange('subscriptionMaterialDiscountPercentage', e)} helperText="Discount from supplier on material costs." />
      <Input label="Selling Price Discount (%)" type="number" value={subscriptionSellingPriceDiscount} onChange={e => handleNumericChange('subscriptionSellingPriceDiscount', e)} helperText="Discount on the monthly subscription price." />
      <Input label="Referral Fee (%)" type="number" value={subscriptionReferralFeePercentage} onChange={e => handleNumericChange('subscriptionReferralFeePercentage', e)} helperText="Commission on the subscription price, paid over the term." />
    </div>
  );
});
