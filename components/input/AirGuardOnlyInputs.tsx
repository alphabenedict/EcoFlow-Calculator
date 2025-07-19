
import * as React from 'react';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { AppState, AppAction } from '../../state/types';
import { AIRGUARD_PERIOD_SELECT_OPTIONS } from '../../constants';

interface AirGuardOnlyInputsProps {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

export const AirGuardOnlyInputs: React.FC<AirGuardOnlyInputsProps> = React.memo(({ state, dispatch }) => {
  const {
    airguardOnlyPeriodYears,
    airguardOnlyDiscountPercentage,
    airguardOnlyReferralFeePercentage,
  } = state;

  const handleNumericChange = (key: keyof AppState, event: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'SET_STATE_VALUE', payload: { key, value: parseFloat(event.target.value) || 0 } });
  };
  
  const handleSelectChange = (key: keyof AppState, event: React.ChangeEvent<HTMLSelectElement>) => {
    dispatch({ type: 'SET_STATE_VALUE', payload: { key, value: parseInt(event.target.value, 10) } });
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4 pt-2">
      <Select label="Service Period" options={AIRGUARD_PERIOD_SELECT_OPTIONS} value={airguardOnlyPeriodYears} onChange={e => handleSelectChange('airguardOnlyPeriodYears', e)} helperText="Length of the AirGuard service contract." />
      <Input label="Discount (%)" type="number" value={airguardOnlyDiscountPercentage} onChange={e => handleNumericChange('airguardOnlyDiscountPercentage', e)} helperText="Discount on the annual service price." />
      <Input label="Referral Fee (%)" type="number" value={airguardOnlyReferralFeePercentage} onChange={e => handleNumericChange('airguardOnlyReferralFeePercentage', e)} helperText="Commission paid on the service price." />
    </div>
  );
});
