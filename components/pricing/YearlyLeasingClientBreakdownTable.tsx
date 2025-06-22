
import React from 'react';
import { YearlyLeasingClientPaymentItem, Currency, CalculatedCosts, LeasingPricingParams } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';

interface YearlyLeasingClientBreakdownTableProps {
  yearlyData: YearlyLeasingClientPaymentItem[];
  currency: Currency;
  calculatedCosts: CalculatedCosts;
  leasingParams: LeasingPricingParams;
}

export const YearlyLeasingClientBreakdownTable: React.FC<YearlyLeasingClientBreakdownTableProps> = ({ 
    yearlyData, // This prop might become less directly useful if we recalculate fully here
    currency, 
    calculatedCosts, 
    leasingParams 
}) => {
  if (!calculatedCosts || !leasingParams) {
    return null;
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'ر.ق' : '$')) : '$';

  const formatCurrencyValue = (value: number | undefined) => {
    if (value === undefined || isNaN(value)) return 'N/A';
    if (value < 0) {
      return `(${currencySymbol}${Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`;
    }
    return `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const N = leasingParams.leasingPeriodMonths;
  const bundleAirGuard = calculatedCosts.bundleAirGuardInLease;
  
  const monthlyHwLeasePaymentExTax = calculatedCosts.finalSellingPrice || 0; // HW lease component (ex-tax, after discount)
  const monthlyHwLeasePaymentIncTax = calculatedCosts.monthlyLeasePayment || 0; // HW lease component (inc-tax, after discount)
  const monthlySeparateAGFeeExTax = calculatedCosts.separateMonthlyAirGuardFeeClientExTax || 0;

  const monthlyInterestRate = leasingParams.interestRateAnnual / 100 / 12;
  let remainingPrincipal = calculatedCosts.totalLeasedValue || 0; // AmountToFinance for Hardware
  
  const monthlyReferralFeeOnHw = (calculatedCosts.referralFeeAmount || 0) / N; // Assuming referral fee is on HW lease part
  const annualAirGuardCostForNafas = calculatedCosts.calculatedAirGuardCostAnnual || 0;
  const totalUninstallationCostForNafas = calculatedCosts.calculatedUninstallationCost || 0;
  
  const annualBreakdown: YearlyLeasingClientPaymentItem[] = [];
  let cumulativeClientPaymentsTotal = 0; // For all client payments (HW lease + AG fee)

  for (let year = 1; year <= Math.ceil(N / 12); year++) {
    let annualInterestComponent = 0;
    let annualPrincipalRepayment = 0;
    let annualReferralFeeComponent = 0;
    let monthsInYear = (year * 12 <= N) ? 12 : N % 12;
    if (monthsInYear === 0 && N >= 12 && year === Math.ceil(N/12)) monthsInYear = 12; // Full year if N is multiple of 12 for the last year

    if (monthsInYear === 0) continue;


    for (let i = 0; i < monthsInYear; i++) {
      const interestForMonth = remainingPrincipal * monthlyInterestRate;
      const principalForMonth = monthlyHwLeasePaymentExTax - interestForMonth;
      
      annualInterestComponent += interestForMonth;
      annualPrincipalRepayment += principalForMonth;
      annualReferralFeeComponent += monthlyReferralFeeOnHw;
      remainingPrincipal -= principalForMonth;
    }
    
    const clientAnnualHwPaymentInclTax = monthlyHwLeasePaymentIncTax * monthsInYear;
    const clientAnnualAGPaymentExTax = monthlySeparateAGFeeExTax * monthsInYear;
    cumulativeClientPaymentsTotal += clientAnnualHwPaymentInclTax + clientAnnualAGPaymentExTax; // Assuming AG fee has no separate tax here

    const financingCostComponent = annualInterestComponent + annualReferralFeeComponent;
    
    let annualUninstallationForNafas = 0;
    if (year === Math.ceil(N / 12)) { 
        annualUninstallationForNafas = totalUninstallationCostForNafas;
    }

    const nafasAnnualNetRevenue = 
        (monthlyHwLeasePaymentExTax * monthsInYear) + 
        clientAnnualAGPaymentExTax - 
        financingCostComponent - 
        (annualAirGuardCostForNafas * (monthsInYear / 12)) -
        annualUninstallationForNafas;

    annualBreakdown.push({
      year,
      annualLeasePaymentByClient: clientAnnualHwPaymentInclTax, // This column is now HW Lease Payment (Inc. Tax)
      annualSeparateAirGuardFeeClientExTax: bundleAirGuard ? undefined : clientAnnualAGPaymentExTax,
      cumulativeLeasePaymentByClient: cumulativeClientPaymentsTotal, // This is total cumulative outlay
      financingCostComponent: financingCostComponent,
      principalRepaymentComponent: annualPrincipalRepayment,
      nafasAnnualNetRevenue: nafasAnnualNetRevenue,
    });
  }

  const totalRevenueFromMonthlyPayments = (monthlyHwLeasePaymentIncTax * N) + (!bundleAirGuard ? (monthlySeparateAGFeeExTax * N) : 0);


  return (
    <Card title="In-House Leasing: Detailed Annual Breakdown" className="overflow-x-auto mt-6">
      <table className="min-w-full divide-y text-sm" style={{borderColor: 'var(--theme-border-secondary)', fontFamily: 'var(--font-primary)'}}>
        <thead style={{backgroundColor: 'var(--theme-bg-card-secondary)'}}>
          <tr>
            <th className="py-2.5 px-3 text-center text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Year</th>
            <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Annual HW Lease Pmt (Client, Incl. Tax)</th>
            {!bundleAirGuard && <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Annual AirGuard Fee (Client, Ex. Tax)</th>}
            <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Cumulative Client Pmts (Total)</th>
            <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Financing Cost (Interest + Referral on HW)</th>
            <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Principal Repayment (of Financed HW Amt)</th>
            <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Nafas Annual Net Revenue</th>
          </tr>
        </thead>
        <tbody className="divide-y" style={{backgroundColor: 'var(--theme-bg-card)', borderColor: 'var(--theme-border-secondary)'}}>
          {annualBreakdown.map((item) => (
            <tr key={item.year}>
              <td className="py-2 px-3 text-center text-[color:var(--theme-text-secondary)]">{item.year}</td>
              <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.annualLeasePaymentByClient)}</td>
              {!bundleAirGuard && <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.annualSeparateAirGuardFeeClientExTax)}</td>}
              <td className="py-2 px-3 text-right text-[color:var(--theme-text-primary)] font-medium">{formatCurrencyValue(item.cumulativeLeasePaymentByClient)}</td>
              <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.financingCostComponent)}</td>
              <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.principalRepaymentComponent)}</td>
              <td className={`py-2 px-3 text-right font-semibold ${item.nafasAnnualNetRevenue !== undefined && item.nafasAnnualNetRevenue >= 0 ? 'text-[color:var(--theme-success)]' : 'text-[color:var(--theme-danger)]'}`}>
                {formatCurrencyValue(item.nafasAnnualNetRevenue)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot style={{backgroundColor: 'var(--theme-bg-card-secondary)', borderTop: '1px solid var(--theme-border-primary)'}}>
            <tr>
                <td colSpan={bundleAirGuard ? 2 : 3} className="py-2 px-3 text-right font-semibold text-[color:var(--theme-text-primary)]">Total Client Payments (HW Lease {bundleAirGuard ? '' : '+ AG Fee'}, Incl. HW Tax):</td>
                <td className="py-2 px-3 text-right font-bold text-[color:var(--theme-primary-blue)]">{formatCurrencyValue(totalRevenueFromMonthlyPayments)}</td>
                <td colSpan={3}></td>
            </tr>
        </tfoot>
      </table>
       <p className="text-xs text-[color:var(--theme-text-tertiary)] mt-3">
        Note: Client Payments for Hardware (HW) Lease include tax. If AirGuard is unbundled, its fee is shown ex-tax. Financing Cost includes interest on HW lease and referral fees paid by Nafas. Principal Repayment is for the financed HW amount. Nafas Annual Net Revenue = Annual Client HW Payment (ex-tax) + Annual Client AG Fee (ex-tax, if unbundled) - Financing Cost - Annual AirGuard Cost (Nafas OpEx) - Annual Uninstallation Cost (Nafas, in final year).
      </p>
    </Card>
  );
};
