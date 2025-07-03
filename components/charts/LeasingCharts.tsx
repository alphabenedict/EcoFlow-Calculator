
import * as React from 'react';
import { CalculatedCosts, Currency } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';

// Helper for formatting currency
const formatCurrency = (value: number | undefined, symbol: string) => {
    if (value === undefined) return 'N/A';
    const absValue = Math.abs(value);
    const formatted = `${symbol}${absValue.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    })}`;
    return value < 0 ? `(${formatted})` : formatted;
};

// Minimalist Bar Chart for Client's Total Cost
const ClientTotalCostBar: React.FC<{ costs: CalculatedCosts; currencySymbol: string }> = ({ costs, currencySymbol }) => {
    const downPayment = costs.downPaymentAmount || 0;
    const totalMonthlyPayments = (costs.totalClientPaymentInclTax || 0) - (costs.downPaymentAmount || 0) - (costs.realizedResidualValue || 0);
    const residual = costs.realizedResidualValue || 0;
    const totalCost = costs.totalClientPaymentInclTax || 0;

    if (totalCost <= 0) {
        return (
            <Card title="Client's Total Cost of Leasing">
                <div className="flex items-center justify-center h-[280px]">
                    <p className="text-[color:var(--theme-text-tertiary)]">Not applicable.</p>
                </div>
            </Card>
        );
    }
    
    const legendData = [
        { label: 'Down Payment', value: downPayment, color: '#3B82F6' }, // Blue
        { label: 'Total Monthly Payments', value: totalMonthlyPayments, color: '#60A5FA' }, // Light Blue
        { label: 'Residual Value', value: residual, color: '#A78BFA' }, // Purple
    ].filter(item => item.value > 0);

    return (
        <Card title="Client's Total Cost of Leasing">
            <div className="flex flex-col justify-center h-[280px] space-y-4 px-4">
                <div className="w-full h-8 flex rounded-md overflow-hidden bg-[color:var(--theme-bg-card-secondary)]">
                    {legendData.map(item => {
                        const percentage = (item.value / totalCost) * 100;
                        return (
                             <div
                                key={item.label}
                                title={`${item.label}: ${percentage.toFixed(1)}%`}
                                className="h-full"
                                style={{ width: `${percentage}%`, backgroundColor: item.color, transition: 'width 0.5s ease-in-out' }}
                            />
                        )
                    })}
                </div>
                <div className="text-sm w-full space-y-1">
                     {legendData.map(item => (
                         <div key={item.label} className="flex justify-between items-center py-1">
                            <div className="flex items-center">
                                <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: item.color }}></span>
                                <span>{item.label}</span>
                            </div>
                            <span className="font-medium">{formatCurrency(item.value, currencySymbol)}</span>
                        </div>
                    ))}
                    <div className="border-t border-[color:var(--theme-border-primary)] mt-2 pt-2 flex justify-between items-center">
                        <span className="font-bold text-[color:var(--theme-text-primary)]">Total Client Cost</span>
                        <span className="font-bold text-[color:var(--theme-text-primary)]">{formatCurrency(totalCost, currencySymbol)}</span>
                    </div>
                </div>
            </div>
        </Card>
    );
};


// Minimalist Donut Chart for Nafas's Profitability
const NafasProfitabilityDonut: React.FC<{ costs: CalculatedCosts; currencySymbol: string }> = ({ costs, currencySymbol }) => {
    const totalRevenue = costs.totalLeaseRevenue || 0;
    const hwCogs = costs.costOfGoodsSold || 0;
    const ongoingCosts = (costs.totalLeaseCost || 0) - hwCogs;
    const profit = costs.leaseProfit || 0;
    
    const displayProfit = Math.max(0, profit);
    const totalForChart = hwCogs + ongoingCosts + displayProfit;

    if (totalRevenue <= 0) {
        return (
            <Card title="Nafas's Profitability Breakdown">
                <div className="flex items-center justify-center h-[280px]">
                    <p className="text-[color:var(--theme-text-tertiary)]">Not applicable.</p>
                </div>
            </Card>
        );
    }
    
    const cogsPercent = (hwCogs / totalForChart) * 100;
    const ongoingPercent = (ongoingCosts / totalForChart) * 100;
    const profitPercent = 100 - cogsPercent - ongoingPercent;

    const circumference = 2 * Math.PI * 45;

    const cogsSegment = (circumference * cogsPercent) / 100;
    const ongoingSegment = (circumference * ongoingPercent) / 100;
    const profitSegment = (circumference * profitPercent) / 100;

    const cogsAngle = -90;
    const ongoingAngle = cogsAngle + (cogsPercent / 100) * 360;
    const profitAngle = ongoingAngle + (ongoingPercent / 100) * 360;


    const legendData = [
        { label: 'Hardware COGS', value: hwCogs, color: 'var(--theme-secondary-accent)' },
        { label: 'Ongoing Costs (AG, Fees, etc.)', value: ongoingCosts, color: '#FBBF24' }, // Amber
        { label: 'Total Profit', value: profit, color: 'var(--theme-success)' },
    ].filter(item => item.value !== 0);

    return (
        <Card title="Nafas's Profitability Breakdown">
            <div className="flex flex-col items-center justify-center h-[280px] space-y-4">
                <div className="relative w-40 h-40">
                     <svg viewBox="0 0 100 100" className="w-full h-full">
                        <circle cx="50" cy="50" r="45" fill="none" strokeWidth="10" stroke="var(--theme-bg-card-secondary)" />
                        
                        {profitSegment > 0 && <circle cx="50" cy="50" r="45" fill="none" stroke="var(--theme-success)" strokeWidth="10" strokeDasharray={`${profitSegment} ${circumference}`} transform={`rotate(${profitAngle} 50 50)`} style={{ transition: 'all 0.5s ease-in-out' }} />}
                        {ongoingSegment > 0 && <circle cx="50" cy="50" r="45" fill="none" stroke="#FBBF24" strokeWidth="10" strokeDasharray={`${ongoingSegment} ${circumference}`} transform={`rotate(${ongoingAngle} 50 50)`} style={{ transition: 'all 0.5s ease-in-out' }} />}
                        {cogsSegment > 0 && <circle cx="50" cy="50" r="45" fill="none" stroke="var(--theme-secondary-accent)" strokeWidth="10" strokeDasharray={`${cogsSegment} ${circumference}`} transform={`rotate(${cogsAngle} 50 50)`} style={{ transition: 'all 0.5s ease-in-out' }} />}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-xs text-[color:var(--theme-text-tertiary)]">Total Revenue</span>
                        <span className="text-2xl font-bold text-[color:var(--theme-text-primary)]">
                            {formatCurrency(totalRevenue, currencySymbol)}
                        </span>
                    </div>
                </div>
                 <div className="flex flex-col text-xs w-full max-w-[250px] space-y-1">
                    {legendData.map(item => (
                         <div key={item.label} className="flex items-center justify-between">
                             <div className="flex items-center">
                                <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: item.color }}></span>
                                <span>{item.label}</span>
                            </div>
                            <span className={`font-medium ${item.value < 0 ? 'text-[color:var(--theme-danger)]' : ''}`}>{formatCurrency(item.value, currencySymbol)}</span>
                        </div>
                    ))}
                </div>
            </div>
        </Card>
    );
};


interface LeasingChartsProps {
    costs: CalculatedCosts | null;
    currency: Currency;
}

export const LeasingCharts: React.FC<LeasingChartsProps> = ({ costs, currency }) => {
    if (!costs) return null;

    const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
    const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || '$') : '$';

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 my-6">
            <ClientTotalCostBar costs={costs} currencySymbol={currencySymbol} />
            <NafasProfitabilityDonut costs={costs} currencySymbol={currencySymbol} />
        </div>
    );
};
