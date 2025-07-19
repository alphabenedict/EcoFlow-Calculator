
import * as React from 'react';
import { CalculatedCosts, Currency } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';
import { LoadingSpinner } from '../common/LoadingSpinner';

interface AirGuardOnlyViewProps {
  costs: CalculatedCosts | null;
  currency: Currency;
}

const ResultCard: React.FC<{ title: string; value: string; helper?: string }> = ({ title, value, helper }) => (
    <div className="bg-white p-4 border border-[color:var(--theme-border-primary)] rounded-lg shadow-sm">
        <h4 className="text-sm font-medium text-[color:var(--theme-text-secondary)]">{title}</h4>
        <p className="text-3xl font-bold text-[color:var(--theme-text-primary)] mt-1">
            {value}
        </p>
        {helper && <p className="text-xs text-[color:var(--theme-text-tertiary)] mt-1">{helper}</p>}
    </div>
);


export const AirGuardOnlyView: React.FC<AirGuardOnlyViewProps> = React.memo(({ costs, currency }) => {
    if (!costs) {
        return (
            <Card title="AirGuard Service Only Results">
                <div className="flex justify-center items-center h-40">
                    <LoadingSpinner text="Calculating... Ensure products are selected and parameters are set." />
                </div>
            </Card>
        );
    }
    
    const getCurrencySymbol = (c: Currency) => {
        switch (c) {
          case 'USD': return '$';
          case 'IDR': return 'Rp';
          case 'QAR': return 'QAR';
          case 'SGD': return 'S$';
          default: return '$';
        }
    };
    const currencySymbol = getCurrencySymbol(currency);
    
    const formatCurrency = (value: number | undefined, digits = 2) => {
        if (value === undefined || isNaN(value)) return 'N/A';
        if (value < 0) {
            return `(${currencySymbol}${Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })})`;
        }
        return `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
    };

    return (
        <Card title={`AirGuard Service Only Results (${currency})`}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <ResultCard
                    title="Monthly Service Price"
                    value={formatCurrency(costs.monthlyServicePrice)}
                    helper="Price per month for the customer."
                />
                <ResultCard
                    title="Annual Service Price"
                    value={formatCurrency(costs.annualServicePrice)}
                    helper="Price per year for the customer."
                />
                <ResultCard
                    title="Total Contract Value"
                    value={formatCurrency(costs.totalTermPrice)}
                    helper="Total price over the entire service period."
                />
            </div>
            <div className="mt-6 pt-4 border-t border-[color:var(--theme-border-secondary)] space-y-2 text-sm">
                <div className="flex justify-between">
                    <span className="text-[color:var(--theme-text-secondary)]">Original Annual Price:</span>
                    <span className="font-medium text-[color:var(--theme-text-primary)]">{formatCurrency(costs.originalSellingPrice)}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-[color:var(--theme-text-secondary)]">Discount Amount (Annual):</span>
                    <span className="font-medium text-[color:var(--theme-text-primary)]">{formatCurrency(costs.sellingPriceDiscountAmount)}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-[color:var(--theme-text-secondary)]">Final Annual Price (after discount):</span>
                    <span className="font-medium text-[color:var(--theme-text-primary)]">{formatCurrency(costs.finalSellingPrice)}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-[color:var(--theme-text-secondary)]">Total Referral Fee (over term):</span>
                    <span className="font-medium text-[color:var(--theme-text-primary)]">{formatCurrency(costs.referralFeeAmount)}</span>
                </div>
                <div className="flex justify-between font-bold text-base pt-2 border-t border-dashed border-[color:var(--theme-border-secondary)] mt-2">
                    <span className="text-[color:var(--theme-text-primary)]">Total Profit (over term):</span>
                    <span className={costs.grossProfitAmount && costs.grossProfitAmount >= 0 ? 'text-[color:var(--theme-success)]' : 'text-[color:var(--theme-danger)]'}>
                        {formatCurrency(costs.grossProfitAmount)}
                    </span>
                </div>
            </div>
        </Card>
    );
});