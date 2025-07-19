

import * as React from 'react';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Checkbox } from '../common/Checkbox';
import { AppState, AppAction } from '../../state/types';
import { BUILDING_TYPE_OPTIONS, LEASING_PERIOD_SELECT_OPTIONS, DOWN_PAYMENT_OPTIONS } from '../../constants';

interface LeasingInputsProps {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

export const LeasingInputs: React.FC<LeasingInputsProps> = React.memo(({ state, dispatch }) => {
  const {
    leasingBuildingType,
    leasingPeriodMonths,
    leasingDownPaymentPercentage,
    leasingInterestRateAnnual,
    leasingResidualValuePercentage,
    leasingReferralFeePercentage,
    leasingMaterialDiscountPercentage,
    bundleAirGuardInLease,
    useNafasBankFinancing,
    nafasBankInterestRateAnnual,
    nafasBankLoanPeriodMonths,
    includeShippingInNafasBankLoan,
    leasingUseOverrideSellingPrice,
    leasingOverrideSellingPrice,
  } = state;
  
  const handleNumericChange = (key: keyof AppState, event: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'SET_STATE_VALUE', payload: { key, value: parseFloat(event.target.value) || 0 } });
  };
  
  const handleSelectChange = (key: keyof AppState, event: React.ChangeEvent<HTMLSelectElement>) => {
    const isNumeric = ['leasingPeriodMonths', 'leasingDownPaymentPercentage', 'nafasBankLoanPeriodMonths'].includes(key);
    dispatch({ type: 'SET_STATE_VALUE', payload: { key, value: isNumeric ? parseInt(event.target.value, 10) : event.target.value } });
  };

  const handleCheckboxChange = (key: keyof AppState, event: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = event.target.checked;
    dispatch({ type: 'SET_STATE_VALUE', payload: { key, value: isChecked } });

    // If unchecking the override, set the override price to null
    if (key === 'leasingUseOverrideSellingPrice' && !isChecked) {
      dispatch({ type: 'SET_STATE_VALUE', payload: { key: 'leasingOverrideSellingPrice', value: null } });
    }
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4 pt-2">
      <Select label="Building Type" options={BUILDING_TYPE_OPTIONS} value={leasingBuildingType} onChange={e => handleSelectChange('leasingBuildingType', e)} helperText="Determines asset depreciation and residual value schedule." />
      <Select label="Period (Client Lease)" options={LEASING_PERIOD_SELECT_OPTIONS} value={leasingPeriodMonths} onChange={e => handleSelectChange('leasingPeriodMonths', e)} helperText="Length of the lease contract in months." />
      <Select label="Down Payment (%)" options={DOWN_PAYMENT_OPTIONS} value={leasingDownPaymentPercentage} onChange={e => handleSelectChange('leasingDownPaymentPercentage', e)} helperText="Client's upfront payment, % of asset value." />
      <Input label="Nafas Interest to Client (% Ann.)" type="number" value={leasingInterestRateAnnual} onChange={e => handleNumericChange('leasingInterestRateAnnual', e)} helperText="Annual interest rate charged to the client on financed amount." />
      <Input label="Residual Value (%)" type="number" value={leasingResidualValuePercentage} onChange={e => handleNumericChange('leasingResidualValuePercentage', e)} helperText="Auto-updates on period/type change. Value at lease end."/>
      <Input label="Referral Fee (%)" type="number" value={leasingReferralFeePercentage} onChange={e => handleNumericChange('leasingReferralFeePercentage', e)} helperText="Commission paid on the lease value." />
      <Input label="Material Discount (%)" type="number" value={leasingMaterialDiscountPercentage} onChange={e => handleNumericChange('leasingMaterialDiscountPercentage', e)} helperText="Discount from supplier on material costs." />
      <div className="col-span-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 mt-4 border-t border-[color:var(--theme-border-secondary)]">
          <Checkbox label="Bundle AirGuard in Lease" checked={bundleAirGuardInLease} onChange={e => handleCheckboxChange('bundleAirGuardInLease', e)} helperText="Include annual AirGuard service in the lease payments." />
          <Checkbox label="Use Nafas Bank Financing" checked={useNafasBankFinancing} onChange={e => handleCheckboxChange('useNafasBankFinancing', e)} helperText="Model assumes Nafas secures a bank loan to cover hardware costs." />
          {useNafasBankFinancing && <>
              <Input label="Nafas Bank Interest (% Ann.)" type="number" value={nafasBankInterestRateAnnual} onChange={e => handleNumericChange('nafasBankInterestRateAnnual', e)} helperText="Interest rate Nafas pays to its bank for the loan." />
              <Select label="Nafas Bank Loan Period" options={LEASING_PERIOD_SELECT_OPTIONS} value={nafasBankLoanPeriodMonths} onChange={e => handleSelectChange('nafasBankLoanPeriodMonths', e)} helperText="Term of Nafas's internal bank loan." />
              <Checkbox label="Include Shipping in Loan" checked={includeShippingInNafasBankLoan} onChange={e => handleCheckboxChange('includeShippingInNafasBankLoan', e)} helperText="Include Nafas's shipping cost in the bank loan principal." />
          </>}
          <Checkbox 
            label="Override Selling Price" 
            checked={leasingUseOverrideSellingPrice} 
            onChange={e => handleCheckboxChange('leasingUseOverrideSellingPrice', e)} 
            helperText="Manually set the final selling price for the lease."
          />
          {leasingUseOverrideSellingPrice && (
            <Input 
              label="Custom Selling Price" 
              type="number" 
              value={leasingOverrideSellingPrice || ''}
              onChange={e => handleNumericChange('leasingOverrideSellingPrice', e)}
              helperText="This price will be used as the asset value for all lease calculations."
            />
          )}
      </div>
    </div>
  );
});