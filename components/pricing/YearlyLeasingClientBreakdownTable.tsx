
import * as React from 'react';
import { YearlyLeasingClientPaymentItem, Currency, CalculatedCosts, LeasingPricingParams, NafasBankLoanAmortizationItem } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';

interface YearlyLeasingClientBreakdownTableProps {
  clientYearlyData?: YearlyLeasingClientPaymentItem[];
  nafasInternalAmortizationData?: NafasBankLoanAmortizationItem[];
  currency: Currency;
  calculatedCosts: CalculatedCosts;
  leasingParams: LeasingPricingParams;
}


export const YearlyLeasingClientBreakdownTable: React.FC<YearlyLeasingClientBreakdownTableProps> = React.memo(({
    clientYearlyData,
    nafasInternalAmortizationData,
    currency,
    calculatedCosts,
    leasingParams
}) => {
  if ((!clientYearlyData || clientYearlyData.length === 0) && (!nafasInternalAmortizationData || nafasInternalAmortizationData.length === 0)) {
    return null;
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'р.ق' : '$')) : '$';

  const formatCurrencyValue = (value: number | undefined, digits = 0) => {
    if (value === undefined || isNaN(value)) return 'N/A';
    const isNegative = value < 0;
    const formatted = `${currencySymbol}${Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
    return isNegative ? `(${formatted})` : formatted;
  };
  
  const formatPercentageValue = (value: number | undefined, digits = 2) => {
    if (value === undefined || isNaN(value)) return 'N/A';
    return `${value.toFixed(digits)}%`;
  }

  const bundleAirGuard = calculatedCosts.bundleAirGuardInLease;
  const lastClientYearData = clientYearlyData && clientYearlyData.length > 0 ? clientYearlyData[clientYearlyData.length - 1] : null;
  const totalClientPaymentsAllIn = lastClientYearData?.cumulativeLeasePaymentByClient || 0;

  const showNafasInternalAmortization = leasingParams.useNafasBankFinancing && nafasInternalAmortizationData && nafasInternalAmortizationData.length > 0;
  const internalAmortizationTitle = "Nafas Bank Loan Amortization Schedule";


  return (
    <>
      {clientYearlyData && clientYearlyData.length > 0 && (
        <Card title="Financing Lease: Detailed Annual Breakdown (Client Perspective)" className="overflow-x-auto mt-6">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="py-4 px-6 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Year</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Annual HW Lease Pmt (Client, Incl. Tax)</th>
                {!bundleAirGuard && <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Annual AirGuard Fee (Client, Ex. Tax)</th>}
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Cumulative Client Pmts (Total)</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Annual Interest (on Client's HW Lease)</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Annual Referral Fee (on Client's HW Lease)</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Principal Repayment (of Client's Financed HW Amt)</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Nafas Annual Net Revenue</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {clientYearlyData.map((item, index) => {
                const isRecoveryYear = item.isHwCogsRecovered && (index === 0 || (index > 0 && !clientYearlyData[index-1].isHwCogsRecovered));
                const recoveryLabel = leasingParams.useNafasBankFinancing ? "(Bank Loan Principal Recovered)" : "(Hardware COGS Recovered)";
                return (
                    <tr key={item.year} className="border-b border-gray-200 last:border-b-0 hover:bg-gray-50 transition-colors">
                    <td
                        className={`py-4 px-6 text-center font-semibold ${isRecoveryYear ? 'text-[color:var(--theme-danger)]' : 'text-gray-700'}`}
                    >
                        {item.year}
                        {isRecoveryYear && <span className="block text-xs normal-case italic font-normal">{recoveryLabel}</span>}
                    </td>
                    <td className="py-4 px-6 text-right text-gray-700">{formatCurrencyValue(item.annualLeasePaymentByClient)}</td>
                    {!bundleAirGuard && <td className="py-4 px-6 text-right text-gray-700">{formatCurrencyValue(item.annualSeparateAirGuardFeeClientExTax)}</td>}
                    <td className="py-4 px-6 text-right text-gray-800 font-medium">{formatCurrencyValue(item.cumulativeLeasePaymentByClient)}</td>
                    <td className="py-4 px-6 text-right text-gray-700">{formatCurrencyValue(item.annualInterestComponent)}</td>
                    <td className="py-4 px-6 text-right text-gray-700">{formatCurrencyValue(item.annualReferralFeeComponent)}</td>
                    <td className="py-4 px-6 text-right text-gray-700">{formatCurrencyValue(item.principalRepaymentComponent)}</td>
                    <td className={`py-4 px-6 text-right font-semibold
                                    ${item.nafasAnnualNetRevenue !== undefined && item.nafasAnnualNetRevenue >= 0 ? 'text-[color:var(--theme-success)]' : 'text-[color:var(--theme-danger)]'}`}
                    >
                        {formatCurrencyValue(item.nafasAnnualNetRevenue)}
                    </td>
                    </tr>
                );
                })}
            </tbody>
            <tfoot className="bg-gray-100">
                <tr className="border-t-2 border-gray-300">
                    <td colSpan={bundleAirGuard ? 2 : 3} className="py-4 px-6 text-right font-semibold text-gray-800 text-base">Total Client Payments (HW Lease {bundleAirGuard ? '' : '+ AG Fee'}, Incl. HW Tax):</td>
                    <td className="py-4 px-6 text-right font-bold text-blue-700 text-base">{formatCurrencyValue(totalClientPaymentsAllIn)}</td>
                    <td colSpan={bundleAirGuard ? 4 : 3}></td>
                </tr>
            </tfoot>
          </table>
          <p className="text-xs text-gray-500 mt-4 px-1">
            Note: Client Payments for Hardware (HW) Lease include tax. If AirGuard is unbundled, its fee is shown ex-tax. Annual Interest (in this table) is on the client's financed hardware amount. Annual Referral Fee is Nafas's cost. Principal Repayment shows how much of the client's financed hardware amount is paid down. Nafas Annual Net Revenue = Annual Client HW Payment (ex-tax) + Annual Client AG Fee (ex-tax, if unbundled) - Annual Referral Fee - Annual AirGuard Cost (Nafas OpEx) - Amortized Uninstallation Cost (spread over term) - Annual Interest Paid to Bank by Nafas (if Nafas is bank-financed).
            The 'Year' in which Nafas recovers its initial Hardware COGS (if self-funded) or its Bank Loan Principal is fully repaid to its bank (if bank-financed) is highlighted.
          </p>
        </Card>
      )}

      {showNafasInternalAmortization && nafasInternalAmortizationData && (
        <Card title={internalAmortizationTitle} className="overflow-x-auto mt-6">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="py-4 px-6 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Year</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Start Loan Principal</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Interest on Loan (Paid by Nafas)</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Loan Principal Paydown (by Nafas)</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Total Payment to Bank (by Nafas)</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">End Loan Principal</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Remaining Loan Principal (%)</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {nafasInternalAmortizationData.map((item) => (
                <tr key={`amort-${item.year}`} className="border-b border-gray-200 last:border-b-0 hover:bg-gray-50 transition-colors">
                  <td className="py-4 px-6 text-center font-medium text-gray-700">{item.year}</td>
                  <td className="py-4 px-6 text-right text-gray-700">{formatCurrencyValue(item.startLoanPrincipal)}</td>
                  <td className="py-4 px-6 text-right text-gray-700">{formatCurrencyValue(item.interestPaidToBank)}</td>
                  <td className="py-4 px-6 text-right text-gray-700">{formatCurrencyValue(item.loanPrincipalPaydownByNafas)}</td>
                  <td className="py-4 px-6 text-right text-gray-800 font-medium">{formatCurrencyValue(item.totalPaymentToBankByNafas)}</td>
                  <td className="py-4 px-6 text-right text-gray-800 font-semibold">{formatCurrencyValue(item.endLoanPrincipal)}</td>
                  <td className="py-4 px-6 text-right text-gray-800 font-semibold">{formatPercentageValue(item.remainingLoanPrincipalPercentage)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-100 font-semibold">
              <tr className="border-t-2 border-gray-300">
                <td colSpan={2} className="py-4 px-6 text-right text-gray-800 text-base">Totals:</td>
                <td className="py-4 px-6 text-right font-bold text-gray-900 text-base">
                  {formatCurrencyValue(nafasInternalAmortizationData.reduce((sum, item) => sum + item.interestPaidToBank, 0))}
                </td>
                <td className="py-4 px-6 text-right font-bold text-gray-900 text-base">
                  {formatCurrencyValue(nafasInternalAmortizationData.reduce((sum, item) => sum + item.loanPrincipalPaydownByNafas, 0))}
                </td>
                <td className="py-4 px-6 text-right font-bold text-blue-700 text-base">
                  {formatCurrencyValue(nafasInternalAmortizationData.reduce((sum, item) => sum + item.totalPaymentToBankByNafas, 0))}
                </td>
                <td className="py-4 px-6 text-right font-bold text-gray-800 text-base">
                  {formatCurrencyValue(nafasInternalAmortizationData[nafasInternalAmortizationData.length - 1]?.endLoanPrincipal, 0)}
                </td>
                 <td className="py-4 px-6 text-right font-bold text-gray-800 text-base">
                  {formatPercentageValue(nafasInternalAmortizationData[nafasInternalAmortizationData.length - 1]?.remainingLoanPrincipalPercentage, 2)}
                </td>
              </tr>
            </tfoot>
          </table>
           <p className="text-xs text-gray-500 mt-4 px-1">
            Note: This table details the amortization of Nafas's internal bank loan used to finance the hardware.
            'Start Loan Principal' is the outstanding loan amount at the beginning of the year. 'Interest on Loan' is the interest Nafas pays to its bank. 'Loan Principal Paydown' is how much Nafas repays on its bank loan principal, funded by client lease payments.
            'Total Payment to Bank' is the sum of interest and principal paid by Nafas to its bank. 'End Loan Principal' is Nafas's remaining debt to its bank.
          </p>
        </Card>
      )}
    </>
  );
});
