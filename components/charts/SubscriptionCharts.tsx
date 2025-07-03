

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

// Minimalist Line Chart for Payback Journey
const PaybackJourneyChart: React.FC<{ costs: CalculatedCosts; currencySymbol: string; periodMonths: number }> = ({ costs, currencySymbol, periodMonths }) => {
    const upfrontCost = costs.costOfGoodsSold || 0;
    const totalProfit = costs.subscriptionProfit || 0;
    const paybackMonth = costs.paybackPeriodMonths || 0;

    if (upfrontCost <= 0 || periodMonths <= 0) {
        return (
             <Card title="Subscription Payback & Profit Journey">
                <div className="flex items-center justify-center h-[280px]">
                    <p className="text-[color:var(--theme-text-tertiary)]">Not applicable.</p>
                </div>
            </Card>
        );
    }

    const points = [
        { month: 0, value: -upfrontCost },
        { month: periodMonths, value: totalProfit }
    ];

    const svgHeight = 250;
    const svgWidth = 400; // Assuming a container width
    const margin = { top: 20, right: 20, bottom: 40, left: 60 };
    const width = svgWidth - margin.left - margin.right;
    const height = svgHeight - margin.top - margin.bottom;

    const yMin = -upfrontCost;
    const yMax = Math.max(totalProfit, 0); // Ensure yMax is at least 0
    const xMax = periodMonths;

    const xScale = (month: number) => (month / xMax) * width;
    const yScale = (value: number) => height - ((value - yMin) / (yMax - yMin)) * height;

    // Find x-coordinate of the break-even point
    const xIntercept = xScale(paybackMonth);
    const pathData = `M ${xScale(points[0].month)} ${yScale(points[0].value)} L ${xScale(points[1].month)} ${yScale(points[1].value)}`;

    const renderLabel = (x: number, y: number, value: number, text: string, position: 'top' | 'bottom') => {
        const yOffset = position === 'top' ? -8 : 18;
        return (
            <g transform={`translate(${x}, ${y})`}>
                <circle cx="0" cy="0" r="4" className="fill-[color:var(--theme-primary-accent)]" />
                <text x="0" y={yOffset} textAnchor="middle" className="text-xs fill-[color:var(--theme-text-secondary)] font-medium">
                    {text}
                </text>
                 <text x="0" y={yOffset + 12} textAnchor="middle" className="text-xs fill-[color:var(--theme-text-primary)] font-bold">
                    {formatCurrency(value, currencySymbol)}
                </text>
            </g>
        );
    };

    return (
        <Card title="Subscription Payback & Profit Journey">
            <div className="flex items-center justify-center h-[280px]">
                <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-full">
                    <g transform={`translate(${margin.left}, ${margin.top})`}>
                        {/* Y-Axis */}
                        <line x1="0" y1="0" x2="0" y2={height} className="stroke-[color:var(--theme-border-secondary)]" />
                        <text x="-10" y={yScale(yMax) + 4} textAnchor="end" className="text-[10px] fill-[color:var(--theme-text-tertiary)]">{formatCurrency(yMax, currencySymbol)}</text>
                        <text x="-10" y={yScale(0)} textAnchor="end" className="text-[10px] font-bold fill-[color:var(--theme-text-primary)]">0</text>
                        <text x="-10" y={yScale(yMin)} textAnchor="end" className="text-[10px] fill-[color:var(--theme-text-tertiary)]">{formatCurrency(yMin, currencySymbol)}</text>
                        
                        {/* X-Axis */}
                        <line x1="0" y1={height} x2={width} y2={height} className="stroke-[color:var(--theme-border-secondary)]" />
                        <text x={xScale(0)} y={height + 15} textAnchor="middle" className="text-[10px] fill-[color:var(--theme-text-tertiary)]">0</text>
                        <text x={xScale(periodMonths)} y={height + 15} textAnchor="middle" className="text-[10px] fill-[color:var(--theme-text-tertiary)]">{periodMonths} mo</text>
                        <text x={width/2} y={height + 30} textAnchor="middle" className="text-xs font-medium fill-[color:var(--theme-text-secondary)]">Contract Duration (Months)</text>
                        
                        {/* Break-even line */}
                        <line x1="0" y1={yScale(0)} x2={width} y2={yScale(0)} strokeDasharray="4 2" className="stroke-[color:var(--theme-success)]" />

                        {/* Data line */}
                        <path d={pathData} strokeWidth="2" fill="none" className="stroke-[color:var(--theme-primary-accent)]" />

                        {/* Data Points */}
                        {renderLabel(xScale(0), yScale(-upfrontCost), -upfrontCost, "Initial Cost", "bottom")}
                        {renderLabel(xIntercept, yScale(0), 0, `Payback: ${paybackMonth.toFixed(1)} mo`, "top")}
                        {renderLabel(xScale(periodMonths), yScale(totalProfit), totalProfit, "Total Profit", "top")}
                    </g>
                </svg>
            </div>
        </Card>
    );
};

// Minimalist Bar Chart for Monthly Price Breakdown
const MonthlyPriceBreakdownBar: React.FC<{ costs: CalculatedCosts; currencySymbol: string, periodMonths: number }> = ({ costs, currencySymbol, periodMonths }) => {
    const monthlyPrice = costs.finalSellingPrice || 0; // Final monthly price Ex-tax
    if (monthlyPrice <= 0 || periodMonths <= 0) return (
         <Card title="Monthly Subscription Price Breakdown">
                <div className="flex items-center justify-center h-[280px]">
                    <p className="text-[color:var(--theme-text-tertiary)]">Not applicable.</p>
                </div>
            </Card>
    );

    const monthlyAmortizedCOGS = (costs.costOfGoodsSold || 0) / periodMonths;
    const monthlyAirGuard = costs.monthlyAirGuardCost || 0;
    const monthlyReferral = (costs.referralFeeAmount || 0) / periodMonths;
    const monthlyProfit = Math.max(0, monthlyPrice - monthlyAmortizedCOGS - monthlyAirGuard - monthlyReferral);

    const breakdownData = [
        { label: 'Amortized HW Cost', value: monthlyAmortizedCOGS, color: 'var(--theme-secondary-accent)' },
        { label: 'AirGuard Service Cost', value: monthlyAirGuard, color: '#60A5FA' }, // A light blue
        { label: 'Referral Fee', value: monthlyReferral, color: '#FBBF24' }, // A yellow/amber
        { label: 'Monthly Profit', value: monthlyProfit, color: 'var(--theme-success)' }
    ].filter(item => item.value > 0);

    const totalForPercentage = breakdownData.reduce((sum, item) => sum + item.value, 0);

    return (
        <Card title="Monthly Subscription Price Breakdown">
            <div className="flex flex-col justify-center h-[280px] space-y-4 px-4">
                <div className="w-full h-8 flex rounded-md overflow-hidden bg-[color:var(--theme-bg-card-secondary)]">
                    {breakdownData.map(item => {
                        const percentage = (item.value / totalForPercentage) * 100;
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
                     {breakdownData.map(item => (
                         <div key={item.label} className="flex justify-between items-center py-1">
                            <div className="flex items-center">
                                <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: item.color }}></span>
                                <span>{item.label}</span>
                            </div>
                            <span className="font-medium">{formatCurrency(item.value, currencySymbol)}</span>
                        </div>
                    ))}
                    <div className="border-t border-[color:var(--theme-border-primary)] mt-2 pt-2 flex justify-between items-center">
                        <span className="font-bold text-[color:var(--theme-text-primary)]">Total Monthly Price (Ex-Tax)</span>
                        <span className="font-bold text-[color:var(--theme-text-primary)]">{formatCurrency(monthlyPrice, currencySymbol)}</span>
                    </div>
                </div>
            </div>
        </Card>
    );
};


interface SubscriptionChartsProps {
    costs: CalculatedCosts | null;
    currency: Currency;
    subscriptionPeriodMonths: number;
}

export const SubscriptionCharts: React.FC<SubscriptionChartsProps> = ({ costs, currency, subscriptionPeriodMonths }) => {
    if (!costs) return null;

    const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
    const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || '$') : '$';

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 my-6">
            <PaybackJourneyChart costs={costs} currencySymbol={currencySymbol} periodMonths={subscriptionPeriodMonths} />
            <MonthlyPriceBreakdownBar costs={costs} currencySymbol={currencySymbol} periodMonths={subscriptionPeriodMonths} />
        </div>
    );
};
