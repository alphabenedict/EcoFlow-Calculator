import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList, TooltipProps } from 'recharts';
import { Card } from '../common/Card';

const chartDataStatic = [
  { name: 'MERV 8', upfrontCost: 2062, annualCost: 5584 },
  { name: 'MERV 11', upfrontCost: 2314, annualCost: 5626 },
  { name: 'MERV 13', upfrontCost: 2525, annualCost: 4926 },
  { name: 'MERV 15', upfrontCost: 2609, annualCost: 4387 },
  { name: 'HEPA', upfrontCost: 4208, annualCost: 3384 },
  { name: 'EcoFlow + AirGuard', upfrontCost: 7711, annualCost: 1200 },
];

const UPFRONT_COST_COLOR = 'var(--theme-text-tertiary)'; // Cool-grey
const ANNUAL_COST_COLOR = 'var(--theme-accent-teal)';   // Teal

const formatCurrency = (value: number) => {
  return `$${value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
};

interface CustomLabelProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  value?: number;
  fill?: string;
}

const BarCustomLabel: React.FC<CustomLabelProps> = (props) => {
  const { x, y, width, height, value } = props;
  if (value === undefined || x === undefined || y === undefined || width === undefined || height === undefined ) return null;

  const labelY = y - 5; // Position above the bar

  return (
    <text x={x + width / 2} y={labelY} fill={'var(--theme-text-secondary)'} textAnchor="middle" fontSize={10} fontFamily="var(--font-primary)">
      {formatCurrency(value)}
    </text>
  );
};

const CustomTooltip: React.FC<TooltipProps<number, string>> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="p-2 rounded-md shadow-lg" style={{ backgroundColor: 'var(--theme-bg-card)', border: '1px solid var(--theme-border-primary)', color: 'var(--theme-text-primary)', fontFamily: 'var(--font-primary)'}}>
        <p className="font-semibold text-sm mb-1">{label}</p>
        {payload.map((pld) => (
          <p key={pld.dataKey} style={{ color: pld.fill }} className="text-xs">
            {`${pld.name}: ${formatCurrency(pld.value as number)}`}
          </p>
        ))}
      </div>
    );
  }
  return null;
};


export const FilterCostComparisonChart: React.FC = () => {
  const FONT_SETTINGS_AXIS = { fontFamily: 'var(--font-primary)', fontSize: 10, fill: 'var(--theme-text-tertiary)'};
  
  // Calculate domain for Y-axis to ensure labels are visible
  const maxValue = Math.max(...chartDataStatic.flatMap(d => [d.upfrontCost, d.annualCost]));
  const yAxisDomain = [0, Math.ceil(maxValue / 1000) * 1000 + 1000]; // Add some padding

  return (
    <Card title="Filter & EcoFlow Cost Comparison">
      <ResponsiveContainer width="100%" height={350}>
        <BarChart data={chartDataStatic} margin={{ top: 20, right: 5, left: 15, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" vertical={false} />
          <XAxis dataKey="name" style={FONT_SETTINGS_AXIS} tick={{ fontSize: 10 }} />
          <YAxis 
            style={FONT_SETTINGS_AXIS} 
            tickFormatter={formatCurrency} 
            domain={yAxisDomain}
            label={{ value: 'Cost (USD)', angle: -90, position: 'insideLeft', offset:-5, style: {...FONT_SETTINGS_AXIS, fontSize:11} }}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.03)' }} />
          <Legend wrapperStyle={{ ...FONT_SETTINGS_AXIS, fontSize: 11, paddingTop: '10px' }} />
          <Bar dataKey="upfrontCost" name="Upfront Cost" fill={UPFRONT_COST_COLOR} barSize={25} radius={[3, 3, 0, 0]}>
            <LabelList dataKey="upfrontCost" content={<BarCustomLabel />} />
          </Bar>
          <Bar dataKey="annualCost" name="Annual Cost" fill={ANNUAL_COST_COLOR} barSize={25} radius={[3, 3, 0, 0]}>
            <LabelList dataKey="annualCost" content={<BarCustomLabel />} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="text-xs text-center mt-3" style={{ color: 'var(--theme-text-secondary)', fontFamily: 'var(--font-primary)' }}>
        Footer Callout: Annual Savings vs. MERV-15: ${formatCurrency(4387 - 1200)} (MERV-15 Annual Cost: {formatCurrency(4387)} - EcoFlow Annual Cost: {formatCurrency(1200)})
      </p>
    </Card>
  );
};
