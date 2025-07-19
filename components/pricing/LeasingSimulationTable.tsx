
import * as React from 'react';
import { CalculatedCosts, Currency, LeasingPricingParams } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS, LEASING_RESIDUAL_VALUE_SCHEDULES } from '../../constants';

interface LeasingSimulationTableProps {
    costs: CalculatedCosts;
    leasingParams: LeasingPricingParams;
    currency: Currency;
}

interface SimulationRow {
    tenor: number;
    downPaymentPercentage: number;
    downPaymentAmount: number;
    monthlyInstallment: number;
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
        const { finalSellingPrice } = costs;
        if (!finalSellingPrice) return [];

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

                const downPaymentAmount = finalSellingPrice * (dpPercent / 100);
                const residualValueAmount = finalSellingPrice * (residualValuePercentage / 100);
                const amountToFinance = finalSellingPrice - downPaymentAmount - residualValueAmount;

                const monthlyInterestRate = interestRateAnnual / 100 / 12;
                let monthlyInstallment = 0;
                if (tenor > 0 && amountToFinance > 0) {
                     if (monthlyInterestRate > 0) {
                        const numerator = amountToFinance * monthlyInterestRate * Math.pow(1 + monthlyInterestRate, tenor);
                        const denominator = Math.pow(1 + monthlyInterestRate, tenor) - 1;
                        monthlyInstallment = denominator > 0 ? numerator / denominator : amountToFinance / tenor;
                    } else {
                        monthlyInstallment = amountToFinance / tenor;
                    }
                }
                
                const totalPayment = downPaymentAmount + (monthlyInstallment * tenor) + residualValueAmount;

                simulations.push({
                    tenor,
                    downPaymentPercentage: dpPercent,
                    downPaymentAmount,
                    monthlyInstallment,
                    totalPayment,
                    residualValue: residualValueAmount
                });
            });
        });
        
        return simulations;

    }, [costs, leasingParams]);

    if (!simulationData.length) {
        return null;
    }

    return (
        <Card title="Leasing Payment Simulation" className="overflow-x-auto">
            <p className="text-xs text-[color:var(--theme-text-tertiary)] mb-4">
                This table shows potential client payments based on different tenors and down payment percentages, using the calculated asset selling price.
            </p>
            <table className="min-w-full divide-y text-sm" style={{borderColor: 'var(--theme-border-secondary)'}}>
                <thead style={{backgroundColor: 'var(--theme-bg-card-secondary)'}}>
                    <tr>
                        <th className="py-2.5 px-3 text-left text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Tenor (Months)</th>
                        <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Down Payment (%)</th>
                        <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Down Payment Amount</th>
                        <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Monthly Installment</th>
                        <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Residual Value</th>
                        <th className="py-2.5 px-3 text-right text-xs font-semibold text-[color:var(--theme-text-tertiary)] uppercase tracking-wider">Total Client Payment</th>
                    </tr>
                </thead>
                <tbody className="divide-y" style={{backgroundColor: 'var(--theme-bg-card)', borderColor: 'var(--theme-border-secondary)'}}>
                    {simulationData.map((row, index) => (
                        <tr key={index}>
                            <td className="py-2 px-3 text-[color:var(--theme-text-secondary)]">{row.tenor}</td>
                            <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{row.downPaymentPercentage}%</td>
                            <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrency(row.downPaymentAmount)}</td>
                            <td className="py-2 px-3 text-right font-medium text-[color:var(--theme-text-primary)]">{formatCurrency(row.monthlyInstallment)}</td>
                            <td className="py-2 px-3 text-right text-[color:var(--theme-text-secondary)]">{formatCurrency(row.residualValue)}</td>
                            <td className="py-2 px-3 text-right font-bold text-[color:var(--theme-primary-blue)]">{formatCurrency(row.totalPayment)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Card>
    );
});
