
import * as React from 'react';
import { ShippingCostBreakdown, Currency } from '../../types';
import { Card } from '../common/Card';

interface ShippingCostBreakdownViewProps {
  breakdown: ShippingCostBreakdown;
  currency: Currency;
}

const BreakdownRow: React.FC<{ label: string; value: string; helper?: string; isEmphasized?: boolean }> = ({ label, value, helper, isEmphasized = false }) => (
    <div className={`flex justify-between items-center text-sm py-1.5 ${isEmphasized ? 'font-semibold' : ''}`}>
        <span className={isEmphasized ? 'text-[color:var(--theme-text-primary)]' : 'text-[color:var(--theme-text-secondary)]'}>{label}</span>
        <div className="text-right">
            <span className={isEmphasized ? 'text-[color:var(--theme-text-primary)]' : 'text-[color:var(--theme-text-secondary)]'}>{value}</span>
            {helper && <p className="text-xs text-[color:var(--theme-text-tertiary)] -mt-1">{helper}</p>}
        </div>
    </div>
);

export const ShippingCostBreakdownView: React.FC<ShippingCostBreakdownViewProps> = ({ breakdown, currency }) => {
    
    const formatNumber = (value: number | undefined, digits = 3) => {
        if (value === undefined || isNaN(value)) return 'N/A';
        return value.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    };
    
    const formatCurrency = (value: number | undefined) => {
        if (value === undefined || isNaN(value)) return 'N/A';
        return `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    return (
        <Card title="Shipping Cost Breakdown">
            <div className="space-y-3">
                <div>
                    <h4 className="text-xs font-semibold uppercase text-[color:var(--theme-text-tertiary)] pb-1 mb-1 border-b border-dashed border-[color:var(--theme-border-secondary)]">Charge Basis</h4>
                    <BreakdownRow label="Actual CBM (Volume)" value={`${formatNumber(breakdown.actualCBM)} m³`} helper="Includes pallet adder if applicable" />
                    <BreakdownRow label="Weight (W/M)" value={`${formatNumber(breakdown.weightTons)} Tons`} helper="Physical weight / 1000" />
                    <BreakdownRow label="Chargeable CBM" value={`${formatNumber(breakdown.chargeableCBM)} m³`} isEmphasized helper="Max of Actual CBM, Weight, or Min CBM floor" />
                    <BreakdownRow label="Rate" value={`${formatCurrency(breakdown.rateUSD)} / CBM`} />
                </div>

                <div>
                    <h4 className="text-xs font-semibold uppercase text-[color:var(--theme-text-tertiary)] pb-1 mb-1 border-b border-dashed border-[color:var(--theme-border-secondary)]">Cost Components (USD)</h4>
                    <BreakdownRow label="Base Freight" value={formatCurrency(breakdown.freightUSD)} helper="Chargeable CBM × Rate" />
                    <BreakdownRow label="Base Fee" value={formatCurrency(breakdown.baseUSD)} helper="Docs & Origin Handling" />
                    
                    {(breakdown.localUSD > 0 || breakdown.dutyUSD > 0 || breakdown.vatUSD > 0) && (
                        <>
                            <BreakdownRow label="Local Charges" value={formatCurrency(breakdown.localUSD)} helper="Brokerage, Terminal, Last Mile" />
                            <BreakdownRow label="Customs Duty" value={formatCurrency(breakdown.dutyUSD)} />
                            <BreakdownRow label="VAT" value={formatCurrency(breakdown.vatUSD)} />
                        </>
                    )}
                </div>
            </div>
        </Card>
    );
};
