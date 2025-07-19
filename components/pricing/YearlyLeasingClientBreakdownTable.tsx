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

  const formatCurrencyValue = (value: number | undefined, digits = 2) => {
    if (value === undefined || isNaN(value)) return 'N/A';
    if (value < 0) {
      return `(${currencySymbol}${Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })})`;
    }
    return `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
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
          <table className="min-w-full divide-y text-sm" style={{borderColor: 'var(--theme-border-secondary)', fontFamily: 'var(--font-primary)'}}>
            <thead style={{backgroundColor: 'var(--theme-bg-card-secondary)'}}>
              <tr>
                <th className="py-2.5 px-3 text-center text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Year</th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Annual HW Lease Pmt (Client, Incl. Tax)</th>
                {!bundleAirGuard && <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Annual AirGuard Fee (Client, Ex. Tax)</th>}
                <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Cumulative Client Pmts (Total)</th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Annual Interest (on Client's HW Lease)</th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Annual Referral Fee (on Client's HW Lease)</th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Principal Repayment (of Client's Financed HW Amt)</th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Nafas Annual Net Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{backgroundColor: 'var(--theme-bg-card)', borderColor: 'var(--theme-border-secondary)'}}>
              {clientYearlyData.map((item, index) => {
                const isRecoveryYear = item.isHwCogsRecovered && (index === 0 || (index > 0 && !clientYearlyData[index-1].isHwCogsRecovered));
                const recoveryLabel = leasingParams.useNafasBankFinancing ? "(Bank Loan Principal Recovered)" : "(Hardware COGS Recovered)";
                return (
                    <tr key={item.year}>
                    <td
                        className={`py-2 px-3 text-center font-semibold ${isRecoveryYear ? 'text-[color:var(--theme-danger)]' : 'text-[color:var(--theme-text-secondary)]'}`}
                    >
                        {item.year}
                        {isRecoveryYear && <span className="block text-xs normal-case italic">{recoveryLabel}</span>}
                    </td>
                    <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.annualLeasePaymentByClient)}</td>
                    {!bundleAirGuard && <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.annualSeparateAirGuardFeeClientExTax)}</td>}
                    <td className="py-2 px-3 text-right text-[color:var(--theme-text-primary)] font-medium">{formatCurrencyValue(item.cumulativeLeasePaymentByClient)}</td>
                    <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.annualInterestComponent)}</td>
                    <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.annualReferralFeeComponent)}</td>
                    <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.principalRepaymentComponent)}</td>
                    <td className={`py-2 px-3 text-right font-semibold
                                    ${item.nafasAnnualNetRevenue !== undefined && item.nafasAnnualNetRevenue >= 0 ? 'text-[color:var(--theme-success)]' : 'text-[color:var(--theme-danger)]'}`}
                    >
                        {formatCurrencyValue(item.nafasAnnualNetRevenue)}
                    </td>
                    </tr>
                );
                })}
            </tbody>
            <tfoot style={{backgroundColor: 'var(--theme-bg-card-secondary)', borderTop: '1px solid var(--theme-border-primary)'}}>
                <tr>
                    <td colSpan={bundleAirGuard ? 2 : 3} className="py-2 px-3 text-right font-semibold text-[color:var(--theme-text-primary)]">Total Client Payments (HW Lease {bundleAirGuard ? '' : '+ AG Fee'}, Incl. HW Tax):</td>
                    <td className="py-2 px-3 text-right font-bold text-[color:var(--theme-primary-blue)]">{formatCurrencyValue(totalClientPaymentsAllIn)}</td>
                    <td colSpan={bundleAirGuard ? 4 : 3}></td>
                </tr>
            </tfoot>
          </table>
          <p className="text-xs text-[color:var(--theme-text-tertiary)] mt-3">
            Note: Client Payments for Hardware (HW) Lease include tax. If AirGuard is unbundled, its fee is shown ex-tax. Annual Interest (in this table) is on the client's financed hardware amount. Annual Referral Fee is Nafas's cost. Principal Repayment shows how much of the client's financed hardware amount is paid down. Nafas Annual Net Revenue = Annual Client HW Payment (ex-tax) + Annual Client AG Fee (ex-tax, if unbundled) - Annual Interest (client's lease) - Annual Referral Fee - Annual AirGuard Cost (Nafas OpEx) - Annual Uninstallation Cost (Nafas, in final year) - Annual Interest Paid to Bank by Nafas (if Nafas is bank-financed).
            The 'Year' in which Nafas recovers its initial Hardware COGS (if self-funded) or its Bank Loan Principal is fully repaid to its bank (if bank-financed) is highlighted.
          </p>
        </Card>
      )}

      {showNafasInternalAmortization && nafasInternalAmortizationData && (
        <Card title={internalAmortizationTitle} className="overflow-x-auto mt-6">
          <table className="min-w-full divide-y text-sm" style={{borderColor: 'var(--theme-border-secondary)', fontFamily: 'var(--font-primary)'}}>
            <thead style={{backgroundColor: 'var(--theme-bg-card-secondary)'}}>
              <tr>
                <th className="py-2.5 px-3 text-center text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Year</th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Start Loan Principal</th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Interest on Loan (Paid by Nafas)</th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Loan Principal Paydown (by Nafas)</th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Total Payment to Bank (by Nafas)</th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">End Loan Principal</th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider whitespace-nowrap">Remaining Loan Principal (%)<br/><span className="font-normal normal-case text-[0.6rem]">(End / Original × 100)</span></th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{backgroundColor: 'var(--theme-bg-card)', borderColor: 'var(--theme-border-secondary)'}}>
              {nafasInternalAmortizationData.map((item) => (
                <tr key={`amort-${item.year}`}>
                  <td className="py-2 px-3 text-center text-[color:var(--theme-text-secondary)]">{item.year}</td>
                  <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.startLoanPrincipal)}</td>
                  <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.interestPaidToBank)}</td>
                  <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrencyValue(item.loanPrincipalPaydownByNafas)}</td>
                  <td className="py-2 px-3 text-right text-[color:var(--theme-text-primary)] font-medium">{formatCurrencyValue(item.totalPaymentToBankByNafas)}</td>
                  <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)] font-semibold">{formatCurrencyValue(item.endLoanPrincipal)}</td>
                  <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)] font-semibold">{formatPercentageValue(item.remainingLoanPrincipalPercentage)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot style={{backgroundColor: 'var(--theme-bg-card-secondary)', borderTop: '1px solid var(--theme-border-primary)'}}>
              <tr>
                <td colSpan={2} className="py-2 px-3 text-right font-semibold text-[color:var(--theme-text-primary)]">Totals:</td>
                <td className="py-2 px-3 text-right font-bold text-[color:var(--theme-text-primary)]">
                  {formatCurrencyValue(nafasInternalAmortizationData.reduce((sum, item) => sum + item.interestPaidToBank, 0))}
                </td>
                <td className="py-2 px-3 text-right font-bold text-[color:var(--theme-text-primary)]">
                  {formatCurrencyValue(nafasInternalAmortizationData.reduce((sum, item) => sum + item.loanPrincipalPaydownByNafas, 0))}
                </td>
                <td className="py-2 px-3 text-right font-bold text-[color:var(--theme-primary-blue)]">
                  {formatCurrencyValue(nafasInternalAmortizationData.reduce((sum, item) => sum + item.totalPaymentToBankByNafas, 0))}
                </td>
                <td className="py-2 px-3 text-right font-bold text-[color:var(--theme-text-secondary)]">
                  {formatCurrencyValue(nafasInternalAmortizationData[nafasInternalAmortizationData.length - 1]?.endLoanPrincipal, 2)}
                </td>
                 <td className="py-2 px-3 text-right font-bold text-[color:var(--theme-text-secondary)]">
                  {formatPercentageValue(nafasInternalAmortizationData[nafasInternalAmortizationData.length - 1]?.remainingLoanPrincipalPercentage, 2)}
                </td>
              </tr>
            </tfoot>
          </table>
           <p className="text-xs text-[color:var(--theme-text-tertiary)] mt-3">
            Note: This table details the amortization of Nafas's internal bank loan used to finance the hardware.
            'Start Loan Principal' is the outstanding loan amount at the beginning of the year. 'Interest on Loan' is the interest Nafas pays to its bank. 'Loan Principal Paydown' is how much Nafas repays on its bank loan principal, funded by client lease payments.
            'Total Payment to Bank' is the sum of interest and principal paid by Nafas to its bank. 'End Loan Principal' is Nafas's remaining debt to its bank.
          </p>
        </Card>
      )}
    </>
  );
});
