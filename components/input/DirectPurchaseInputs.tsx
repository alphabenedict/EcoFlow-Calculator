
import * as React from 'react';
import { Input } from '../common/Input';
import { Checkbox } from '../common/Checkbox';
import { AppState, AppAction } from '../../state/types';

interface DirectPurchaseInputsProps {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

export const DirectPurchaseInputs: React.FC<DirectPurchaseInputsProps> = React.memo(({ state, dispatch }) => {
  const {
    directPurchaseMaterialDiscountPercentage,
    directPurchaseSellingPriceDiscount,
    directPurchaseReferralFeePercentage,
    directPurchaseIncludeShippingInCOGS,
    directPurchaseIncludeInstallationInCOGS,
    directPurchaseIncludeFirstYearAirGuardInCOGS,
    directPurchaseIncludeUninstallationInCOGS,
  } = state;

  const handleNumericChange = (key: keyof AppState, event: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'SET_STATE_VALUE', payload: { key, value: parseFloat(event.target.value) || 0 } });
  };
  
  const handleCheckboxChange = (key: keyof AppState, event: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'SET_STATE_VALUE', payload: { key, value: event.target.checked } });
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4 pt-2">
      <Input label="Material Discount (%)" type="number" value={directPurchaseMaterialDiscountPercentage} onChange={e => handleNumericChange('directPurchaseMaterialDiscountPercentage', e)} helperText="Discount from supplier on material costs." />
      <Input label="Selling Price Discount (%)" type="number" value={directPurchaseSellingPriceDiscount} onChange={e => handleNumericChange('directPurchaseSellingPriceDiscount', e)} helperText="Discount for the end customer on the final selling price." />
      <Input label="Referral Fee (%)" type="number" value={directPurchaseReferralFeePercentage} onChange={e => handleNumericChange('directPurchaseReferralFeePercentage', e)} helperText="Commission paid to partners, calculated on selling price." />
      <div className="col-span-full grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 mt-4 border-t border-[color:var(--theme-border-secondary)]">
          <Checkbox id="dp-ship-cogs" label="Include Shipping in COGS" checked={directPurchaseIncludeShippingInCOGS} onChange={e => handleCheckboxChange('directPurchaseIncludeShippingInCOGS', e)} helperText="Adds shipping to cost of goods sold for GM calculation." />
          <Checkbox id="dp-install-cogs" label="Include Installation in COGS" checked={directPurchaseIncludeInstallationInCOGS} onChange={e => handleCheckboxChange('directPurchaseIncludeInstallationInCOGS', e)} helperText="Adds installation to cost of goods sold for GM calculation." />
          <Checkbox id="dp-airguard-cogs" label="Include 1yr AirGuard in COGS" checked={directPurchaseIncludeFirstYearAirGuardInCOGS} onChange={e => handleCheckboxChange('directPurchaseIncludeFirstYearAirGuardInCOGS', e)} helperText="Adds 1yr AirGuard service to COGS for GM calculation." />
          <Checkbox id="dp-uninstall-cogs" label="Include Uninstallation in COGS" checked={directPurchaseIncludeUninstallationInCOGS} onChange={e => handleCheckboxChange('directPurchaseIncludeUninstallationInCOGS', e)} helperText="Adds uninstallation to cost of goods sold for GM calculation." />
      </div>
    </div>
  );
});
