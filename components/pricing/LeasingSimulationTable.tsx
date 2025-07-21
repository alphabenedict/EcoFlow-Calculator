
import * as React from 'react';
import { CalculatedCosts, Currency, LeasingPricingParams } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS, LEASING_RESIDUAL_VALUE_SCHEDULES } from '../../constants';

interface LeasingSimulationTableProps {
    costs: CalculatedCosts;
    leasingParams: LeasingPricingParams;
    currency: Currency;
}

// Updated interface to hold broken-down payment values
interface SimulationRow {
    tenor: number;
    downPaymentPercentage: number;
    downPaymentAmount: number;
    monthlyPrincipal: number;
    monthlyInterestAndMargin: number;
    totalMonthlyInstallment: number;
    totalPayment: number;
    residualValue: number;
}

export const LeasingSimulationTable: React.FC<LeasingSimulationTableProps> = React.memo(({ costs, leasingParams, currency }) => {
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

    const formatCurrency = (value: number | undefined) => {
        if (value === undefined || isNaN(value)) return 'N/A';
        return `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
    };

    const simulationData = React.useMemo(() => {
        const assetValue = costs.directPurchaseSellingPriceForLease || costs.finalSellingPrice;
        if (!assetValue) return [];

        const tenors = [24, 36, 48, 60];
        const downPaymentPercentages = [0, 10, 20];
        const buildingType = leasingParams.buildingType;
        const interestRateAnnual = leasingParams.interestRateAnnual;
        const schedule = LEASING_RESIDUAL_VALUE_SCHEDULES[buildingType];
        
        const simulations: SimulationRow[] = [];

        tenors.forEach(tenor => {
            downPaymentPercentages.forEach(dpPercent => {
                const year = Math.ceil(tenor / 12);
                const maxYearForSchedule = schedule ? Math.max(...Object.keys(schedule).map(Number)) : 0;
                const residualValuePercentage = (year > maxYearForSchedule || !schedule) ? 0 : (schedule[year] ?? 0);

                const downPaymentAmount = assetValue * (dpPercent / 100);
                const residualValueAmount = assetValue * (residualValuePercentage / 100);
                const amountToFinance = assetValue - downPaymentAmount - residualValueAmount;

                let monthlyPrincipal = 0;
                let monthlyInterestAndMargin = 0;
                let totalMonthlyInstallment = 0;

                if (tenor > 0 && amountToFinance > 0) {
                    monthlyPrincipal = amountToFinance / tenor;
                    const totalInterest = amountToFinance * (interestRateAnnual / 100) * (tenor / 12);
                    monthlyInterestAndMargin = totalInterest / tenor;
                    totalMonthlyInstallment = monthlyPrincipal + monthlyInterestAndMargin;
                }
                
                const totalPayment = downPaymentAmount + (totalMonthlyInstallment * tenor) + residualValueAmount;

                simulations.push({
                    tenor,
                    downPaymentPercentage: dpPercent,
                    downPaymentAmount,
                    monthlyPrincipal,
                    monthlyInterestAndMargin,
                    totalMonthlyInstallment,
                    totalPayment,
                    residualValue: residualValueAmount
                });
            });
        });
        
        return simulations;

    }, [costs, leasingParams, currency]);

    if (!simulationData.length) {
        return null;
    }

    return (
        <Card title="Leasing Payment Simulation" className="overflow-x-auto">
            <p className="text-xs text-[color:var(--theme-text-tertiary)] mb-4">
                This table shows potential client payments based on different tenors and down payment percentages, using the calculated asset selling price. 
                The <strong className="text-[color:var(--theme-text-secondary)]">Interest &amp; Margin / mo</strong> component covers Nafas's profit margin, referral fees, and financing costs based on the specified interest rate.
            </p>
            <table className="min-w-full divide-y text-sm" style={{borderColor: 'var(--theme-border-secondary)'}}>
                <thead style={{backgroundColor: 'var(--theme-bg-card-secondary)'}}>
                    <tr>
                        <th className="py-2.5 px-3 text-left text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Tenor (Months)</th>
                        <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">DP (%)</th>
                        <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">DP Amount</th>
                        <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Principal / mo</th>
                        <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Interest &amp; Margin / mo</th>
                        <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Total Installment / mo</th>
                        <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Residual Value</th>
                        <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Total Client Payout</th>
                    </tr>
                </thead>
                <tbody className="divide-y" style={{backgroundColor: 'var(--theme-bg-card)', borderColor: 'var(--theme-border-secondary)'}}>
                    {simulationData.map((row, index) => (
                        <tr key={index}>
                            <td className="py-2 px-3 text-[color:var(--theme-text-secondary)]">{row.tenor}</td>
                            <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{row.downPaymentPercentage}%</td>
                            <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrency(row.downPaymentAmount)}</td>
                            <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrency(row.monthlyPrincipal)}</td>
                            <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrency(row.monthlyInterestAndMargin)}</td>
                            <td className="py-2 px-3 text-right font-medium text-[color:var(--theme-text-primary)]">{formatCurrency(row.totalMonthlyInstallment)}</td>
                            <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrency(row.residualValue)}</td>
                            <td className="py-2 px-3 text-right font-bold text-[color:var(--theme-primary-blue)]">{formatCurrency(row.totalPayment)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Card>
    );
});
