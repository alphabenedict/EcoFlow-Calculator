
import * as React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Label, ReferenceArea, TooltipProps } from 'recharts';
import { Currency } from '../../types';
import { CURRENCY_OPTIONS } from '../../constants';
import { ValueType, NameType } from 'recharts/types/component/DefaultTooltipContent';

interface LeaseWarrantyResidualCurveChartProps {
  leasingPeriodMonths: number;
  realizedResidualValue: number;
  optOutAirGuardCost: boolean;
  currency: Currency;
}

const formatMonths = (value: number) => `${value} mo`;
const formatTooltipCurrency = (value: number, currencySymbol: string) => `${currencySymbol}${value.toLocaleString(undefined, {minimumFractionDigits:0, maximumFractionDigits:0})}`;

const CustomTooltip = (props: any) => {
  const { active, payload, label, currencySymbol } = props;
  if (active && payload && payload.length) {
    return (
      <div className="p-2 rounded-md shadow-lg bg-white border border-gray-200 text-gray-800">
        <p className="font-semibold text-sm mb-1">{`Month: ${label}`}</p>
        {payload.map((pld: any) => (
          <p key={pld.dataKey} style={{ color: pld.color }} className="text-xs">
            {`${pld.name}: ${pld.dataKey === 'warrantyCoverage' ? formatMonths(pld.value as number) : formatTooltipCurrency(pld.value as number, currencySymbol)}`}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export const LeaseWarrantyResidualCurveChart: React.FC<LeaseWarrantyResidualCurveChartProps> = ({
  leasingPeriodMonths,
  realizedResidualValue,
  optOutAirGuardCost,
  currency,
}) => {
  if (leasingPeriodMonths <= 0) {
    return (
      <div>
        <h4 className="text-lg font-semibold mb-2">Warranty vs. Residual Value</h4>
        <div className="flex items-center justify-center h-[350px] bg-[color:var(--theme-bg-card-secondary)] rounded-lg">
            <p className="text-[color:var(--theme-text-tertiary)]">Lease period must be greater than 0.</p>
        </div>
      </div>
    );
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'ر.ق' : '$')) : '$';
  
  const standardHardwareWarrantyMonths = 12;
  const effectiveCoverageCapMonths = optOutAirGuardCost ? standardHardwareWarrantyMonths : leasingPeriodMonths;

  const chartData = Array.from({ length: leasingPeriodMonths + 1 }, (_, i) => {
    const month = i;
    const warrantyCoverage = Math.min(month, effectiveCoverageCapMonths);
    const remainingResidual = realizedResidualValue * (1 - month / leasingPeriodMonths);
    
    return {
      month,
      warrantyCoverage,
      remainingResidualValue: remainingResidual < 0 ? 0 : remainingResidual,
    };
  });

  const FONT_SETTINGS_AXIS = { fontFamily: 'var(--font-primary)', fontSize: 10, fill: 'var(--theme-text-tertiary)'};
  const warrantyColor = 'var(--theme-primary-blue)';
  const residualColor = 'var(--theme-success)';

  const formatCurrencyForAxis = (value: number) => {
     if (value === 0 && realizedResidualValue === 0) return `${currencySymbol}0`;
     if (Math.abs(value) >= 1000000) return `${currencySymbol}${(value/1000000).toFixed(1)}M`;
     if (Math.abs(value) >= 1000) return `${currencySymbol}${(value/1000).toFixed(0)}K`;
     return `${currencySymbol}${value.toFixed(0)}`;
  };
  
  const calloutText = !optOutAirGuardCost 
    ? `Effective coverage extended to ${leasingPeriodMonths} months with AirGuard service.`
    : `Standard hardware warranty: ${Math.min(standardHardwareWarrantyMonths, leasingPeriodMonths)} months.`;

  const maxYWarranty = Math.max(standardHardwareWarrantyMonths, leasingPeriodMonths) * 1.1;
  const maxYResidual = realizedResidualValue > 0 ? realizedResidualValue * 1.1 : 100;

  return (
    <div>
      <h4 className="text-lg font-semibold mb-2">Warranty & Residual Value Over Lease Term</h4>
      <div className="h-[350px]">
        <ResponsiveContainer width="100%" height="100%">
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
            <Tooltip content={<CustomTooltip currencySymbol={currencySymbol} />} cursor={{ stroke: 'var(--theme-secondary-blue)', strokeWidth: 1, strokeDasharray: '3 3' }} />
            <Legend wrapperStyle={{ ...FONT_SETTINGS_AXIS, bottom: 5, fontSize:11 }} formatter={(value, entry) => <span style={{color:entry.color}}>{value}</span>}/>
            <Line yAxisId="left" type="monotone" dataKey="warrantyCoverage" name="Warranty/Service Coverage" stroke={warrantyColor} strokeWidth={2} dot={false} activeDot={{ r: 4, fill: warrantyColor, stroke: 'var(--theme-bg-card)' }} />
            <Line yAxisId="right" type="monotone" dataKey="remainingResidualValue" name="Remaining Residual Value" stroke={residualColor} strokeWidth={2} dot={false} activeDot={{ r: 4, fill: residualColor, stroke: 'var(--theme-bg-card)' }} />
            
            <Label
                value={calloutText}
                position="bottom"
                offset={25}
                style={{ textAnchor: 'middle', fill: FONT_SETTINGS_AXIS.fill, fontSize: 9 }}
            />
            </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
