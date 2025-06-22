

import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Label, ReferenceArea, TooltipProps } from 'recharts';
import { Card } from '../common/Card';
import { Currency } from '../../types';
import { CURRENCY_OPTIONS } from '../../constants'; // Corrected import path

interface LeaseWarrantyResidualCurveChartProps {
  leasingPeriodMonths: number;
  realizedResidualValue: number; // This is the residual value at the END of the lease
  optOutAirGuardCost: boolean;
  currency: Currency;
}

export const LeaseWarrantyResidualCurveChart: React.FC<LeaseWarrantyResidualCurveChartProps> = ({
  leasingPeriodMonths,
  realizedResidualValue,
  optOutAirGuardCost,
  currency,
}) => {
  if (leasingPeriodMonths <= 0) {
    return (
      <Card title="Warranty vs. Residual Value">
        <p style={{ color: 'var(--theme-text-tertiary)' }}>Lease period must be greater than 0.</p>
      </Card>
    );
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'ر.ق' : '$')) : '$';
  
  const standardHardwareWarrantyMonths = 12;
  // Effective service coverage period based on AirGuard selection
  const effectiveCoverageCapMonths = optOutAirGuardCost ? standardHardwareWarrantyMonths : leasingPeriodMonths;

  const chartData = Array.from({ length: leasingPeriodMonths + 1 }, (_, i) => {
    const month = i;
    // Warranty coverage increases with month, capped by hardware warranty or extended service period
    const warrantyCoverage = Math.min(month, effectiveCoverageCapMonths);
    
    // Residual value starts at full 'realizedResidualValue' at month 0 and linearly decreases to 0 by 'leasingPeriodMonths'
    const remainingResidual = realizedResidualValue * (1 - month / leasingPeriodMonths);
    
    return {
      month,
      warrantyCoverage,
      remainingResidualValue: remainingResidual < 0 ? 0 : remainingResidual, // Ensure it doesn't go below 0
    };
  });

  const FONT_SETTINGS_AXIS = { fontFamily: 'var(--font-primary)', fontSize: 10, fill: 'var(--theme-text-tertiary)'};
  const warrantyColor = 'var(--theme-primary-blue)';
  const residualColor = 'var(--theme-accent-teal)';

  const formatMonths = (value: number) => `${value} mo`;
  const formatCurrencyForAxis = (value: number) => {
     if (value === 0 && realizedResidualValue === 0) return `${currencySymbol}0`;
     if (Math.abs(value) >= 1000000) return `${currencySymbol}${(value/1000000).toFixed(1)}M`;
     if (Math.abs(value) >= 1000) return `${currencySymbol}${(value/1000).toFixed(0)}K`;
     return `${currencySymbol}${value.toFixed(0)}`;
  };
  const formatTooltipCurrency = (value: number) => `${currencySymbol}${value.toLocaleString(undefined, {minimumFractionDigits:0, maximumFractionDigits:0})}`;

  const CustomTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-2 rounded-md shadow-lg" style={{ backgroundColor: 'var(--theme-bg-card)', border: '1px solid var(--theme-border-primary)', color: 'var(--theme-text-primary)'}}>
          <p className="font-semibold text-sm mb-1">{`Month: ${label}`}</p>
          {payload.map((pld) => (
            <p key={pld.dataKey} style={{ color: pld.stroke }} className="text-xs">
              {`${pld.name}: ${pld.dataKey === 'warrantyCoverage' ? formatMonths(pld.value as number) : formatTooltipCurrency(pld.value as number)}`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const calloutText = !optOutAirGuardCost 
    ? `Effective coverage extended to ${leasingPeriodMonths} months with AirGuard service.`
    : `Standard hardware warranty: ${Math.min(standardHardwareWarrantyMonths, leasingPeriodMonths)} months.`;

  // Dynamic Y-axis domains
  const maxYWarranty = Math.max(standardHardwareWarrantyMonths, leasingPeriodMonths) * 1.1;
  const maxYResidual = realizedResidualValue > 0 ? realizedResidualValue * 1.1 : 100; // Avoid 0 domain if value is 0

  return (
    <Card title="Warranty & Residual Value Over Lease Term">
      <ResponsiveContainer width="100%" height={350}>
        <LineChart data={chartData} margin={{ top: 5, right: 20, left: 25, bottom: 45 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" />
          <XAxis dataKey="month" type="number" domain={[0, leasingPeriodMonths]} style={FONT_SETTINGS_AXIS} tickFormatter={(tick) => tick.toString()}>
             <Label value="Lease Month" offset={-15} position="insideBottom" fill={FONT_SETTINGS_AXIS.fill} fontSize={11} />
          </XAxis>
          <YAxis yAxisId="left" orientation="left" style={FONT_SETTINGS_AXIS} tickFormatter={formatMonths} domain={[0, maxYWarranty]}>
            <Label value="Warranty/Service Coverage (Months)" angle={-90} position="insideLeft" style={{ textAnchor: 'middle', fill: FONT_SETTINGS_AXIS.fill, fontSize: 11 }} offset={-20} />
          </YAxis>
          <YAxis yAxisId="right" orientation="right" style={FONT_SETTINGS_AXIS} tickFormatter={formatCurrencyForAxis} domain={[0, maxYResidual]}>
             <Label value={`Remaining Residual (${currencySymbol})`} angle={90} position="insideRight" style={{ textAnchor: 'middle', fill: FONT_SETTINGS_AXIS.fill, fontSize: 11 }} offset={-15} />
          </YAxis>
          <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'var(--theme-secondary-blue)', strokeWidth: 1, strokeDasharray: '3 3' }} />
          <Legend wrapperStyle={{ ...FONT_SETTINGS_AXIS, bottom: 5, fontSize:11 }} formatter={(value, entry) => <span style={{color:entry.color}}>{value}</span>}/>
          <Line yAxisId="left" type="monotone" dataKey="warrantyCoverage" name="Warranty/Service Coverage" stroke={warrantyColor} strokeWidth={2} dot={false} activeDot={{ r: 4, fill: warrantyColor, stroke: 'var(--theme-bg-card)' }} />
          <Line yAxisId="right" type="monotone" dataKey="remainingResidualValue" name="Remaining Residual Value" stroke={residualColor} strokeWidth={2} dot={false} activeDot={{ r: 4, fill: residualColor, stroke: 'var(--theme-bg-card)' }} />
        
          {/* Callout text below chart */}
         <Label
            value={calloutText}
            position="bottom"
            offset={25} // Adjust offset to position it nicely below X-axis labels
            style={{ textAnchor: 'middle', fill: FONT_SETTINGS_AXIS.fill, fontSize: 9, fontFamily: 'var(--font-primary)' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
};
