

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
    downPayment: number;
    monthlyInstallment: number;
    totalPayment: number;
}

export const LeasingSimulationTable: React.FC<LeasingSimulationTableProps> = ({ costs, leasingParams, currency }) => {
    const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
    const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'р.ق' : '$')) : '$';
    
    const formatCurrency = (value: number | undefined) => {
        if (value === undefined || isNaN(value)) return 'N/A';
        return `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const simulatedTenors = [12, 24, 36, 48, 60];

    // Use the definitive final selling price as the asset value for the simulation.
    const totalAssetValue = costs.finalSellingPrice;

    const calculateSimulationData = (interestRate: number): SimulationRow[] => {
        if (totalAssetValue === 0) return [];
        
        const downPaymentPercentage = leasingParams.downPaymentPercentage || 0;
        const downPaymentAmount = totalAssetValue * (downPaymentPercentage / 100);

        return simulatedTenors.map(tenor => {
            const year = Math.ceil(tenor / 12);
            const schedule = LEASING_RESIDUAL_VALUE_SCHEDULES[leasingParams.buildingType];

            const maxYearForSchedule = schedule ? Math.max(...Object.keys(schedule).map(Number)) : 0;
            let residualValuePercentage = 0;
            if (year <= maxYearForSchedule) {
                 residualValuePercentage = schedule && schedule[year] !== undefined ? schedule[year] : 0;
            } else {
                 residualValuePercentage = 0; // Default to 0 if tenor exceeds schedule
            }
            
            const residualValueAmount = totalAssetValue * (residualValuePercentage / 100);

            const amountToFinance = totalAssetValue - downPaymentAmount - residualValueAmount;

            let monthlyInstallment = 0;
            const monthlyInterestRate = interestRate / 100 / 12;

            if (tenor > 0) {
                if (monthlyInterestRate > 0 && amountToFinance > 0) {
                    monthlyInstallment = (amountToFinance * monthlyInterestRate) / (1 - Math.pow(1 + monthlyInterestRate, -tenor));
                } else if (amountToFinance >= 0) {
                    monthlyInstallment = amountToFinance / tenor;
                }
            } else {
                monthlyInstallment = amountToFinance;
            }

            const totalPayment = downPaymentAmount + (monthlyInstallment * tenor) + residualValueAmount;

            return {
                tenor,
                downPayment: downPaymentAmount,
                monthlyInstallment,
                totalPayment
            };
        });
    };

    const dataNoInterest = calculateSimulationData(0);
    const dataWithInterest = calculateSimulationData(leasingParams.interestRateAnnual);

    const renderTable = (title: string, data: SimulationRow[], showInterestInfo: boolean = false) => {
        // Find the first valid row to display interest info, as different tenors might have different total payments.
        const firstValidRow = data.find(d => d.totalPayment > 0);
        
        return (
            <div>
                <h4 className="text-md font-medium mb-3 text-[color:var(--theme-text-primary)]">{title}</h4>
                {showInterestInfo && firstValidRow && (
                    <div className="text-sm text-[color:var(--theme-text-secondary)] mb-3 p-2 bg-blue-50 border-l-4 border-blue-400">
                        <p>For a {firstValidRow.tenor}-month tenor, Total Client Payment becomes <strong>{formatCurrency(firstValidRow.totalPayment)}</strong> (vs. Asset Value of {formatCurrency(totalAssetValue)})</p>
                        <p>The extra <strong>{formatCurrency((firstValidRow.totalPayment) - (totalAssetValue))}</strong> is the total interest paid by the client for that term.</p>
                    </div>
                )}
                 <div className="overflow-x-auto border border-[color:var(--theme-border-primary)] rounded-md">
                    <table className="min-w-full text-sm">
                        <thead className="bg-[color:var(--theme-bg-card-secondary)]">
                            <tr>
                                <th className="py-2 px-3 text-left font-semibold text-[color:var(--theme-text-secondary)]">Tenor</th>
                                <th className="py-2 px-3 text-right font-semibold text-[color:var(--theme-text-secondary)]">Down Payment</th>
                                <th className="py-2 px-3 text-right font-semibold text-[color:var(--theme-text-secondary)]">Monthly Installment</th>
                                <th className="py-2 px-3 text-right font-semibold text-[color:var(--theme-text-secondary)]">Total Payment</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[color:var(--theme-border-secondary)]">
                            {data.map(row => (
                                <tr key={row.tenor}>
                                    <td className="py-2 px-3">{row.tenor} Months</td>
                                    <td className="py-2 px-3 text-right">{formatCurrency(row.downPayment)}</td>
                                    <td className="py-2 px-3 text-right">{formatCurrency(row.monthlyInstallment)}</td>
                                    <td className="py-2 px-3 text-right font-medium text-[color:var(--theme-text-primary)]">{formatCurrency(row.totalPayment)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    return (
        <Card title="Client Installment Simulation">
            <div className="space-y-6">
                {renderTable("Simulation (0% Interest to Client)", dataNoInterest)}
                {renderTable(`Simulation (with ${leasingParams.interestRateAnnual}% interest to client)`, dataWithInterest, leasingParams.interestRateAnnual > 0)}
            </div>
             <p className="text-xs text-[color:var(--theme-text-tertiary)] mt-4">
                This simulation shows the client's payment structure for various tenors based on the calculated Total Lease Asset Value. Each tenor has a corresponding residual value which affects the financed amount. The 'with interest' table uses standard loan amortization formulas.
            </p>
        </Card>
    );
};