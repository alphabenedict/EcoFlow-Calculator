import * as React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface ImpactComparisonBarChartProps {
  title: string;
  dataKey: string;
  existingValue: number;
  ecoflowValue: number; 
  unit: string;
}

const CHART_COLORS = ['var(--theme-text-tertiary)', 'var(--theme-primary-blue)'];

export const ImpactComparisonBarChart: React.FC<ImpactComparisonBarChartProps> = ({
  title,
  dataKey,
  existingValue,
  ecoflowValue,
  unit,
}) => {
  const data = [
    { name: 'Existing Filter', value: existingValue >= 0 ? existingValue : 0 },
    { name: 'Nafas Solutions', value: ecoflowValue >= 0 ? ecoflowValue : 0 },
  ];

  if (existingValue < 0 && ecoflowValue < 0 ) {
     return (
        <div>
            <h4 className="text-lg font-semibold mb-2">{title}</h4>
            <div className="flex items-center justify-center h-[300px] bg-[color:var(--theme-bg-card-secondary)] rounded-lg">
                <p className="text-[color:var(--theme-text-tertiary)]">Data not available or values are negative.</p>
            </div>
        </div>
    );
  }

  return (
    <div>
        <h4 className="text-lg font-semibold mb-2">{title}</h4>
        <div className="h-[300px] bg-[color:var(--theme-bg-card-secondary)] p-4 rounded-lg">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-primary)" />
                <XAxis 
                    type="number" 
                    stroke="var(--theme-text-tertiary)" 
                    tick={{ fill: 'var(--theme-text-tertiary)', fontSize: 10 }}
                    tickFormatter={(value) => `${value.toLocaleString()} ${unit}`} 
                />
                <YAxis 
                    type="category" dataKey="name" 
                    stroke="var(--theme-text-tertiary)" 
                    width={100}
                    tick={{ fill: 'var(--theme-text-primary)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                />
                <Tooltip
                    formatter={(value: number) => `${value.toLocaleString(undefined, {maximumFractionDigits:0})} ${unit}`}
                    contentStyle={{ 
                        backgroundColor: 'var(--theme-bg-card)', 
                        border: '1px solid var(--theme-border-primary)', 
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                    }}
                    cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                />
                <Bar dataKey="value" name="Value" barSize={35}>
                    {data.map((entry, index) => (
                    <Cell key={`cell-${dataKey}-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    </div>
  );
};