import * as React from 'react';
import { CalculatedCosts, Currency } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';

// Helper for formatting currency
const formatCurrency = (value: number, symbol: string) => {
    return `${symbol}${value.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    })}`;
};

// Minimalist Donut Chart for Price Composition
const PriceCompositionDonut: React.FC<{ costs: CalculatedCosts; currencySymbol: string }> = ({ costs, currencySymbol }) => {
    const cogs = costs.costOfGoodsSold || 0;
    const finalPrice = costs.finalSellingPrice || 0;
    const markup = Math.max(0, finalPrice - cogs);
    
    if (finalPrice <= 0) {
        return (
            <Card title="Final Selling Price Composition">
                <div className="flex items-center justify-center h-[250px]">
                    <p className="text-[color:var(--theme-text-tertiary)]">Not applicable.</p>
                </div>
            </Card>
        );
    }

    const cogsPercentage = (cogs / finalPrice) * 100;
    const circumference = 2 * Math.PI * 45; // 45 is the radius
    const cogsStrokeDashoffset = circumference * (1 - cogsPercentage / 100);

    return (
        <Card title="Final Selling Price Composition">
            <div className="flex flex-col items-center justify-center h-[250px] space-y-4">
                <div className="relative w-40 h-40">
                    <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                        {/* Background for markup */}
                        <circle cx="50" cy="50" r="45" fill="none" stroke="var(--theme-success)" strokeWidth="10" />
                        {/* Foreground for COGS */}
                        <circle
                            cx="50" cy="50" r="45" fill="none"
                            stroke="var(--theme-secondary-accent)" strokeWidth="10"
                            strokeDasharray={circumference}
                            strokeDashoffset={cogsStrokeDashoffset}
                            strokeLinecap="round"
                            style={{ transition: 'stroke-dashoffset 0.5s ease-in-out' }}
                        />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-xs text-[color:var(--theme-text-tertiary)]">Selling Price</span>
                        <span className="text-2xl font-bold text-[color:var(--theme-text-primary)]">
                            {formatCurrency(finalPrice, currencySymbol)}
                        </span>
                    </div>
                </div>
                <div className="flex space-x-4 text-xs">
                    <div className="flex items-center">
                        <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: 'var(--theme-secondary-accent)' }}></span>
                        <span>COGS: {formatCurrency(cogs, currencySymbol)}</span>
                    </div>
                    <div className="flex items-center">
                        <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: 'var(--theme-success)' }}></span>
                        <span>Markup: {formatCurrency(markup, currencySymbol)}</span>
                    </div>
                </div>
            </div>
        </Card>
    );
};

// Minimalist Bar Chart for Invoice Breakdown
const InvoiceBreakdownBar: React.FC<{ costs: CalculatedCosts; currencySymbol: string }> = ({ costs, currencySymbol }) => {
    const cogs = costs.costOfGoodsSold || 0;
    const finalSellingPrice = costs.finalSellingPrice || 0;
    const markup = Math.max(0, finalSellingPrice - cogs);
    const tax = costs.taxAmount || 0;
    const totalInvoice = finalSellingPrice + tax;

    if (totalInvoice <= 0) {
       return (
            <Card title="Customer Invoice Breakdown">
                <div className="flex items-center justify-center h-[250px]">
                    <p className="text-[color:var(--theme-text-tertiary)]">Not applicable.</p>
                </div>
            </Card>
        );
    }
    
    const cogsPercentage = (cogs / totalInvoice) * 100;
    const markupPercentage = (markup / totalInvoice) * 100;
    const taxPercentage = (tax / totalInvoice) * 100;

    const legendData = [
        { label: 'COGS', value: cogs, color: 'var(--theme-secondary-accent)' },
        { label: 'Markup', value: markup, color: 'var(--theme-success)' },
        { label: 'Tax', value: tax, color: 'var(--theme-warning)' },
    ];

    return (
        <Card title="Customer Invoice Breakdown">
            <div className="flex flex-col justify-center h-[250px] space-y-4 px-4">
                <div className="w-full h-8 flex rounded-md overflow-hidden bg-[color:var(--theme-bg-card-secondary)]">
                    <div
                        title={`COGS: ${cogsPercentage.toFixed(1)}%`}
                        className="h-full"
                        style={{ width: `${cogsPercentage}%`, backgroundColor: 'var(--theme-secondary-accent)', transition: 'width 0.5s ease-in-out' }}
                    />
                    <div
                        title={`Markup: ${markupPercentage.toFixed(1)}%`}
                        className="h-full"
                        style={{ width: `${markupPercentage}%`, backgroundColor: 'var(--theme-success)', transition: 'width 0.5s ease-in-out' }}
                    />
                    <div
                        title={`Tax: ${taxPercentage.toFixed(1)}%`}
                        className="h-full"
                        style={{ width: `${taxPercentage}%`, backgroundColor: 'var(--theme-warning)', transition: 'width 0.5s ease-in-out' }}
                    />
                </div>
                <div className="text-sm w-full">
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
                        <span className="font-bold text-[color:var(--theme-text-primary)]">Total Invoice</span>
                        <span className="font-bold text-[color:var(--theme-text-primary)]">{formatCurrency(totalInvoice, currencySymbol)}</span>
                    </div>
                </div>
            </div>
        </Card>
    );
};

interface DirectPurchaseChartsProps {
    costs: CalculatedCosts | null;
    currency: Currency;
}

export const DirectPurchaseCharts: React.FC<DirectPurchaseChartsProps> = ({ costs, currency }) => {
    if (!costs) return null;

    const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
    const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || '$') : '$';

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 my-6">
            <PriceCompositionDonut costs={costs} currencySymbol={currencySymbol} />
            <InvoiceBreakdownBar costs={costs} currencySymbol={currencySymbol} />
        </div>
    );
};