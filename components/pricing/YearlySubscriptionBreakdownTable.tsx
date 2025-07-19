import * as React from 'react';
import { YearlySubscriptionBreakdownItem, Currency } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';

interface YearlySubscriptionBreakdownTableProps {
  yearlyData: YearlySubscriptionBreakdownItem[];
  currency: Currency;
}

export const YearlySubscriptionBreakdownTable: React.FC<YearlySubscriptionBreakdownTableProps> = React.memo(({ yearlyData, currency }) => {
  if (!yearlyData || yearlyData.length === 0) {
    return null;
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'р.ق' : '$')) : '$';

  const formatCurrencyValue = (value: number) => {
    if (value < 0) {
      return `(${currencySymbol}${Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`;
    }
    return `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <Card title="Subscription Yearly Financial Breakdown" className="overflow-x-auto mt-6">
      <table className="min-w-full divide-y text-sm" style={{borderColor: 'var(--theme-border-secondary)', fontFamily: 'var(--font-primary)'}}>
        <thead style={{backgroundColor: 'var(--theme-bg-card-secondary)'}}>
          <tr>
            <th className="py-2.5 px-3 text-center text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Year</th>
            <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Annual Revenue</th>
            <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Cumulative Revenue</th>
            <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Annual Hardware Amort.</th>
            <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Annual AirGuard Cost</th>
            <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Annual Referral Fee</th>
            <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Annual Uninstallation Cost</th>
            <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Annual Profit</th>
            <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Cumulative Profit</th>
            <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Cumulative Cash Flow</th>
          </tr>
        </thead>
        <tbody className="divide-y" style={{backgroundColor: 'var(--theme-bg-card)', borderColor: 'var(--theme-border-secondary)'}}>
          {yearlyData.map((item) => (
            <tr key={item.year}>
              <td className="py-2 px-3 text-center text-[color:var(--theme-text-secondary)]">{item.year}</td>
              <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.annualRevenue)}</td>
              <td className="py-2 px-3 text-right text-[color:var(--theme-text-primary)] font-medium">{formatCurrencyValue(item.cumulativeRevenue)}</td>
              <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.annualHardwareAmortization)}</td>
              <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.annualAirGuardCost)}</td>
              <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.annualReferralFee)}</td>
              <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.annualUninstallationCostIncurred)}</td>
              <td className={`py-2 px-3 text-right font-semibold ${item.annualProfit >= 0 ? 'text-[color:var(--theme-success)]' : 'text-[color:var(--theme-danger)]'}`}>
                {formatCurrencyValue(item.annualProfit)}
              </td>
              <td className={`py-2 px-3 text-right font-semibold ${item.cumulativeProfit >= 0 ? 'text-[color:var(--theme-primary-blue)]' : 'text-[color:var(--theme-danger)]'}`}>
                {formatCurrencyValue(item.cumulativeProfit)}
              </td>
              <td className={`py-2 px-3 text-right font-bold ${item.cumulativeCashFlow >= 0 ? 'text-[color:var(--theme-success)]' : 'text-[color:var(--theme-danger)]'}`}>
                {formatCurrencyValue(item.cumulativeCashFlow)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-[color:var(--theme-text-tertiary)] mt-3">
        Note: Cumulative Revenue shows total revenue collected. Cumulative Cash Flow starts with the upfront COGS as an initial outflow. Hardware Amortization spreads the upfront COGS over the subscription term for profit calculation. Uninstallation cost is incurred in the final year.
      </p>
    </Card>
  );
});
