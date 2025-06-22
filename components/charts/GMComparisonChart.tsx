
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, Cell, LabelProps } from 'recharts';
import { Card } from '../common/Card';

interface GMComparisonChartProps {
  actualGM: number | undefined;
  targetGM: number | undefined;
}

const formatPercent = (value: number | undefined): string => {
  if (value === undefined || isNaN(value)) return 'N/A';
  return `${value.toFixed(1)}%`;
};

// Custom Label for GMComparisonChart
const SimpleGMLabel = (props: LabelProps) => {
  const { x, y, width, value, height } = props;
  if (value === undefined) return null; 

  const numericValue = Number(value);

  const textX = Number(x || 0) + Number(width || 0) + 5; // Position to the right of the bar
  const textY = Number(y || 0) + (Number(height || 0) / 2);

  return (
    <text x={textX} y={textY} fill={'var(--theme-text-primary)'} fontSize={11} fontFamily={'var(--font-primary)'} dominantBaseline="middle" textAnchor="start">
      {formatPercent(numericValue)}
    </text>
  );
};


export const GMComparisonChart: React.FC<GMComparisonChartProps> = ({ actualGM, targetGM }) => {
  if (actualGM === undefined || targetGM === undefined) {
    return (
      <Card title="GM Comparison" className="h-full">
        <p style={{ color: 'var(--theme-text-tertiary)' }}>Data unavailable for GM comparison.</p>
      </Card>
    );
  }

  const data = [
    { name: 'Target GM', value: targetGM, fill: 'var(--theme-waterfall-target)' }, // Muted color
    { name: 'Actual GM', value: actualGM, fill: 'var(--theme-waterfall-base)' }, // Primary blue
  ];

  const FONT_SETTINGS_AXIS = { fontFamily: 'var(--font-primary)', fontSize: 10, fill: 'var(--theme-text-tertiary)'};

  return (
    <Card title="GM Comparison" className="h-full">
      <ResponsiveContainer width="100%" height={120}> {/* Smaller height */}
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 35, left: 5, bottom: 5 }} barSize={25}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" horizontal={false} />
          <XAxis type="number" tickFormatter={formatPercent} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax / 5) * 5 + 5)]} style={FONT_SETTINGS_AXIS} />
          <YAxis type="category" dataKey="name" width={70} style={FONT_SETTINGS_AXIS} />
          <Tooltip
            formatter={(value: number) => formatPercent(value)}
            cursor={{fill: 'rgba(0,0,0,0.03)'}}
            contentStyle={{
                backgroundColor: 'var(--theme-bg-card)',
                border: '1px solid var(--theme-border-primary)',
                color: 'var(--theme-text-primary)',
                borderRadius: '4px',
                padding: '5px 10px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                ...FONT_SETTINGS_AXIS,
                fontSize: 11,
            }}
          />
          <Bar dataKey="value" radius={[0, 3, 3, 0]} label={SimpleGMLabel} />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
};