
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Card } from '../common/Card';

interface ImpactComparisonBarChartProps {
  title: string;
  dataKey: string;
  existingValue: number;
  ecoflowValue: number; 
  unit: string;
}

const MCKINSEY_IMPACT_COLORS = ['#6C757D', '#005F9E']; // Medium Gray (existing), Primary Blue (Ecoflow/Nafas)

export const ImpactComparisonBarChart: React.FC<ImpactComparisonBarChartProps> = ({
  title,
  dataKey,
  existingValue,
  ecoflowValue,
  unit,
}) => {
  const data = [
    { name: 'Existing Filter', value: existingValue >= 0 ? existingValue : 0 },
    { name: 'PureLiving Solution (Nafas)', value: ecoflowValue >= 0 ? ecoflowValue : 0 }, // Updated label
  ];

  if (existingValue < 0 && ecoflowValue < 0 ) {
     return (
        <Card title={title}>
            <p style={{ color: 'var(--theme-text-tertiary)' }}>Data not available or values are negative.</p>
        </Card>
    );
  }

  return (
    <Card title={title}>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" />
          <XAxis 
            type="number" 
            stroke="var(--theme-text-tertiary)" 
            tick={{ fill: 'var(--theme-text-tertiary)', fontSize: 10, fontFamily: 'var(--font-primary)' }}
            tickFormatter={(value) => `${value.toLocaleString()} ${unit}`} 
          />
          <YAxis 
            type="category" dataKey="name" 
            stroke="var(--theme-text-tertiary)" 
            width={120} // Adjusted width for longer label
            tick={{ fill: 'var(--theme-text-tertiary)', fontSize: 10, fontFamily: 'var(--font-primary)' }}
          />
          <Tooltip
            formatter={(value: number) => `${value.toLocaleString(undefined, {maximumFractionDigits:0})} ${unit}`}
            contentStyle={{ 
              backgroundColor: 'var(--theme-bg-card)', 
              border: '1px solid var(--theme-border-secondary)', 
              borderRadius: '4px', 
              color: 'var(--theme-text-primary)',
              fontFamily: 'var(--font-primary)',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}
            itemStyle={{ color: 'var(--theme-text-primary)' }}
            cursor={{ fill: 'rgba(0,0,0,0.05)' }}
          />
          <Bar dataKey="value" name="Value" barSize={35}>
            {data.map((entry, index) => (
              <Cell key={`cell-${dataKey}-${index}`} fill={MCKINSEY_IMPACT_COLORS[index % MCKINSEY_IMPACT_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
};