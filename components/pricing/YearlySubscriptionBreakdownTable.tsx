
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
    const isNegative = value < 0;
    const formatted = `${currencySymbol}${Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
    return isNegative ? `(${formatted})` : formatted;
  };

  return (
    <Card title="Subscription Yearly Financial Breakdown" className="overflow-x-auto mt-6">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="py-4 px-6 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Year</th>
            <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Annual Revenue</th>
            <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Cumulative Revenue</th>
            <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Annual Hardware Amort.</th>
            <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Annual AirGuard Cost</th>
            <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Annual Referral Fee</th>
            <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Annual Uninstallation Cost</th>
            <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Annual Profit</th>
            <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Cumulative Profit</th>
            <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Cumulative Cash Flow</th>
          </tr>
        </thead>
        <tbody className="bg-white">
          {yearlyData.map((item) => (
            <tr key={item.year} className="border-b border-gray-200 last:border-b-0 hover:bg-gray-50 transition-colors">
              <td className="py-4 px-6 text-center font-medium text-gray-700">{item.year}</td>
              <td className="py-4 px-6 text-right text-gray-700">{formatCurrencyValue(item.annualRevenue)}</td>
              <td className="py-4 px-6 text-right text-gray-800 font-medium">{formatCurrencyValue(item.cumulativeRevenue)}</td>
              <td className="py-4 px-6 text-right text-gray-700">{formatCurrencyValue(item.annualHardwareAmortization)}</td>
              <td className="py-4 px-6 text-right text-gray-700">{formatCurrencyValue(item.annualAirGuardCost)}</td>
              <td className="py-4 px-6 text-right text-gray-700">{formatCurrencyValue(item.annualReferralFee)}</td>
              <td className="py-4 px-6 text-right text-gray-700">{formatCurrencyValue(item.annualUninstallationCostIncurred)}</td>
              <td className={`py-4 px-6 text-right font-semibold ${item.annualProfit >= 0 ? 'text-[color:var(--theme-success)]' : 'text-[color:var(--theme-danger)]'}`}>
                {formatCurrencyValue(item.annualProfit)}
              </td>
              <td className={`py-4 px-6 text-right font-semibold ${item.cumulativeProfit >= 0 ? 'text-blue-600' : 'text-[color:var(--theme-danger)]'}`}>
                {formatCurrencyValue(item.cumulativeProfit)}
              </td>
              <td className={`py-4 px-6 text-right font-bold ${item.cumulativeCashFlow >= 0 ? 'text-[color:var(--theme-success)]' : 'text-[color:var(--theme-danger)]'}`}>
                {formatCurrencyValue(item.cumulativeCashFlow)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-gray-500 mt-4 px-1">
        Note: Cumulative Revenue shows total revenue collected. Cumulative Cash Flow starts with the upfront COGS as an initial outflow. Hardware Amortization spreads the upfront COGS over the subscription term for profit calculation. Uninstallation cost is incurred in the final year.
      </p>
    </Card>
  );
});
