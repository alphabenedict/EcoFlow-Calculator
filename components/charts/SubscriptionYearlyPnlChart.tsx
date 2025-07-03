import * as React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, LabelList, TooltipProps, Label } from 'recharts';
import { CalculatedCosts, Currency, YearlySubscriptionBreakdownItem } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';
import { ValueType, NameType } from 'recharts/types/component/DefaultTooltipContent';

interface SubscriptionYearlyPnlChartProps {
  costs: CalculatedCosts | null;
  currency: Currency;
}

const COST_COLOR_HW = 'var(--theme-waterfall-base)';       // Amortized Hardware
const COST_COLOR_AIRGUARD = 'var(--theme-secondary-blue)'; // AirGuard
const COST_COLOR_UNINSTALL = 'var(--theme-accent-light-blue)'; // Uninstall
const PROFIT_COLOR = 'var(--theme-accent-teal)';        // Profit

const formatTooltipValue = (value: number, currencySymbol: string) => `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

const CustomTooltip = (props: any) => {
  const { active, payload, label, currencySymbol } = props;
  if (active && payload && payload.length) {
      const yearData = payload[0].payload as YearlySubscriptionBreakdownItem & {year: string, totalRevenue: number, negativeProfit: number}; // Cast for type safety
    return (
      <div className="p-2 rounded-md shadow-lg" style={{ backgroundColor: 'var(--theme-bg-card)', border: '1px solid var(--theme-border-primary)', color: 'var(--theme-text-primary)'}}>
        <p className="font-semibold text-sm mb-1">{label}</p>
        <p className="text-xs" style={{color: 'var(--theme-text-secondary)'}}>Total Annual Revenue: {formatTooltipValue(yearData.totalRevenue, currencySymbol)}</p>
        <hr className="my-1 border-[color:var(--theme-border-secondary)]"/>
        {payload.map((pld: any) => {
          if (pld.dataKey === 'negativeProfit' && (pld.value as number) === 0) return null; // Don't show negativeProfit if it's zero
          const name = pld.dataKey === 'negativeProfit' ? 'Loss' : pld.name;
          const value = pld.value as number;
          return (
              <p key={pld.dataKey} style={{ color: pld.fill }} className="text-xs">
              {`${name}: ${formatTooltipValue(value, currencySymbol)}`}
              </p>
          );
        })}
      </div>
    );
  }
  return null;
};

export const SubscriptionYearlyPnlChart: React.FC<SubscriptionYearlyPnlChartProps> = ({ costs, currency }) => {
  if (!costs || !costs.yearlySubscriptionBreakdown || costs.yearlySubscriptionBreakdown.length === 0) {
    return (
      <Card title="Yearly P&L Breakdown (Subscription)">
        <p style={{ color: 'var(--theme-text-tertiary)' }}>Yearly P&L data unavailable.</p>
      </Card>
    );
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'р.ق' : '$')) : '$';
  
  const chartData = costs.yearlySubscriptionBreakdown.map(item => ({
    year: `Year ${item.year}`,
    hwAmortization: item.annualHardwareAmortization,
    airGuardCost: item.annualAirGuardCost,
    uninstallCost: item.annualUninstallationCostIncurred, // Corrected key
    profit: item.annualProfit >= 0 ? item.annualProfit : 0, // Ensure profit is not negative for stacking logic
    negativeProfit: item.annualProfit < 0 ? Math.abs(item.annualProfit) : 0, // Separate negative profit
    totalRevenue: item.annualRevenue, // For tooltip context
  }));

  const formatCurrencyForAxis = (value: number) => {
     if (Math.abs(value) >= 1000000) return `${currencySymbol}${(value/1000000).toFixed(1)}M`;
     if (Math.abs(value) >= 1000) return `${currencySymbol}${(value/1000).toFixed(0)}K`;
     return `${currencySymbol}${value.toFixed(0)}`;
  };
  
  const FONT_SETTINGS_AXIS = { fontFamily: 'var(--font-primary)', fontSize: 10, fill: 'var(--theme-text-tertiary)'};

  // Determine dynamic domain for Y-axis
  let minY = 0;
  let maxY = 0;
  chartData.forEach(d => {
    const totalPositiveStack = d.hwAmortization + d.airGuardCost + d.uninstallCost + d.profit;
    const totalNegativeStack = d.negativeProfit;
    maxY = Math.max(maxY, totalPositiveStack);
    minY = Math.min(minY, -totalNegativeStack);
  });
  
  const buffer = Math.max(Math.abs(maxY), Math.abs(minY)) * 0.1; // 10% buffer
  maxY = maxY + buffer;
  minY = minY - buffer;


  return (
    <Card title="Yearly P&L Breakdown (Subscription)">
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData} margin={{ top: 5, right: 0, left: 15, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" />
          <XAxis dataKey="year" style={FONT_SETTINGS_AXIS}>
             <Label value="Subscription Year" offset={-10} position="insideBottom" fill={FONT_SETTINGS_AXIS.fill} fontSize={11}/>
          </XAxis>
          <YAxis style={FONT_SETTINGS_AXIS} tickFormatter={formatCurrencyForAxis} domain={[minY, maxY]}>
             <Label value={`Value (${currencySymbol})`} angle={-90} position="insideLeft" style={{ textAnchor: 'middle', fill: FONT_SETTINGS_AXIS.fill, fontSize: 11 }} offset={-5}/>
          </YAxis>
          <Tooltip content={<CustomTooltip currencySymbol={currencySymbol} />} cursor={{fill: 'rgba(0,0,0,0.03)'}} />
          <Legend wrapperStyle={{ ...FONT_SETTINGS_AXIS, bottom: -5, fontSize:10 }} formatter={(value, entry) => <span style={{color:entry.color}}>{value}</span>} />
          <Bar dataKey="hwAmortization" stackId="positive" name="HW Amortization" fill={COST_COLOR_HW} />
          <Bar dataKey="airGuardCost" stackId="positive" name="AirGuard Cost" fill={COST_COLOR_AIRGUARD} />
          <Bar dataKey="uninstallCost" stackId="positive" name="Uninstall Cost" fill={COST_COLOR_UNINSTALL} />
          <Bar dataKey="profit" stackId="positive" name="Profit" fill={PROFIT_COLOR} />
          <Bar dataKey="negativeProfit" stackId="negative" name="Loss" fill={'var(--theme-danger)'} />
        </BarChart>
      </ResponsiveContainer>
       <p className="text-xs text-center mt-2" style={{color: 'var(--theme-text-tertiary)'}}>
        Each bar represents annual values. Profit/Loss is calculated after all listed costs and referral fees.
      </p>
    </Card>
  );
};