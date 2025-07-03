import * as React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, Cell, LabelProps } from 'recharts';

interface GMComparisonChartProps {
  actualGM: number | undefined;
  targetGM: number | undefined;
}

const formatPercent = (value: number | undefined): string => {
  if (value === undefined || isNaN(value)) return 'N/A';
  return `${value.toFixed(1)}%`;
};

const SimpleGMLabel = (props: LabelProps) => {
  const { x, y, width, value, height } = props;
  if (value === undefined) return null; 

  const numericValue = Number(value);

  const textX = Number(x || 0) + Number(width || 0) + 5;
  const textY = Number(y || 0) + (Number(height || 0) / 2);

  return (
    <text x={textX} y={textY} fill={'var(--theme-text-primary)'} fontSize={11} fontFamily={'var(--font-body)'} dominantBaseline="middle" textAnchor="start">
      {formatPercent(numericValue)}
    </text>
  );
};

export const GMComparisonChart: React.FC<GMComparisonChartProps> = ({ actualGM, targetGM }) => {
  if (actualGM === undefined || targetGM === undefined) {
    return (
      <div>
        <h4 className="text-lg font-bold mb-2" style={{ fontFamily: 'var(--font-headline)'}}>GM Comparison</h4>
        <div className="flex items-center justify-center h-[120px] border border-dashed border-[color:var(--theme-border-primary)]">
            <p className="text-[color:var(--theme-text-tertiary)] italic">Data unavailable.</p>
        </div>
      </div>
    );
  }

  const gmData = [
    { name: 'Target GM', value: targetGM, fill: 'var(--theme-waterfall-target)' },
    { name: 'Actual GM', value: actualGM, fill: 'var(--theme-waterfall-base)' },
  ];

  const FONT_SETTINGS_AXIS = { fontFamily: 'var(--font-body)', fontSize: 10, fill: 'var(--theme-text-tertiary)'};

  return (
    <div>
        <h4 className="text-lg font-bold mb-2" style={{fontFamily: 'var(--font-headline)'}}>GM Comparison</h4>
        <div className="h-[120px]">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gmData} layout="vertical" margin={{ top: 5, right: 35, left: 5, bottom: 5 }} barSize={25}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" horizontal={false} />
                <XAxis type="number" tickFormatter={formatPercent} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax / 5) * 5 + 5)]} style={FONT_SETTINGS_AXIS} />
                <YAxis type="category" dataKey="name" width={70} style={FONT_SETTINGS_AXIS} axisLine={false} tickLine={false} />
                <Tooltip
                    formatter={(value: number) => formatPercent(value)}
                    cursor={{fill: 'rgba(0,0,0,0.03)'}}
                    contentStyle={{
                        backgroundColor: 'var(--theme-bg-card)',
                        border: '1px solid var(--theme-border-primary)',
                        color: 'var(--theme-text-primary)',
                        borderRadius: '0px',
                        padding: '5px 10px',
                        fontFamily: 'var(--font-body)',
                        fontSize: 11,
                    }}
                />
                <Bar dataKey="value">
                    <LabelList dataKey="value" content={SimpleGMLabel} />
                    {gmData.map((entry, index) => (
                    <Cell key={`cell-gm-${index}`} fill={entry.fill} />
                    ))}
                </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    </div>
  );
};